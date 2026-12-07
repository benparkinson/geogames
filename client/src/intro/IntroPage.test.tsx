import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import IntroRoute from "../../pages/intro";
import { callsTo, mockFetch } from "../test/fetchMock";
import { makeGameRounds, makeIntroGameResponse } from "../test/fixtures";
import { renderWithClient } from "../test/render";
import IntroPage from "./IntroPage";
import { resetIntroStorageForTests, writeIntro } from "./introStorage";

vi.mock("next/router", () => ({ useRouter: () => ({ push: vi.fn(), query: {} }) }));
vi.mock("../games/common/GameRoundPage", () => ({
  default: ({ gameId, intro }: { gameId: string; intro: boolean }) => (
    <div>
      game {gameId} {intro ? "(intro)" : ""}
    </div>
  ),
}));

const API = "http://localhost:8080";
const HEALTH = { url: API + "/health", body: "ok" };
const round0 = (id: string) => API + `/api/games/${id}/rounds/0`;

beforeEach(resetIntroStorageForTests);

describe("IntroPage", () => {
  it.each([
    ["no entry", null],
    ["a dismissed intro", { v: 1, status: "dismissed" } as const],
  ])("shows the start screen with %s, and makes no game on load", (_name, entry) => {
    if (entry) writeIntro(entry);
    const fetchMock = mockFetch([HEALTH]);
    renderWithClient(<IntroRoute />);

    expect(screen.getByRole("heading", { level: 1, name: "Intro round" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
    expect(callsTo(fetchMock).filter((c) => c.method === "POST")).toEqual([]);
  });

  it("starts a game and shows it", async () => {
    const { id } = makeIntroGameResponse();
    mockFetch([
      HEALTH,
      { method: "POST", url: API + "/api/intro-games", body: { id } },
      { url: round0(id), body: makeGameRounds([{ answerState: "UNANSWERED" }])[0] },
    ]);
    renderWithClient(<IntroPage />);

    await userEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(await screen.findByText(`game ${id} (intro)`)).toBeInTheDocument();
  });

  it("says when the game can't be started", async () => {
    mockFetch([HEALTH, { method: "POST", url: API + "/api/intro-games", status: 500 }]);
    renderWithClient(<IntroPage />);

    await userEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(await screen.findByText(/Couldn't start/)).toBeInTheDocument();
  });

  it("shows that the game is starting", async () => {
    // The request never answers.
    vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
    renderWithClient(<IntroPage />);

    await userEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(await screen.findByRole("button", { name: /Starting/ })).toBeDisabled();
  });

  it("resumes the stored game", async () => {
    writeIntro({ v: 1, status: "started", gameId: "g1" });
    mockFetch([{ url: round0("g1"), body: makeGameRounds([{ answerState: "UNANSWERED" }])[0] }]);
    renderWithClient(<IntroPage />);

    expect(await screen.findByText("game g1 (intro)")).toBeInTheDocument();
  });

  it("shows the start screen when the stored game has been deleted", async () => {
    writeIntro({ v: 1, status: "started", gameId: "g1" });
    const fetchMock = mockFetch([HEALTH, { url: round0("g1"), status: 404 }]);
    renderWithClient(<IntroPage />);

    expect(await screen.findByRole("button", { name: "Start" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/game g1/)).not.toBeInTheDocument());
    expect(callsTo(fetchMock).filter((c) => c.method === "POST")).toEqual([]);
  });

  it("renders a spinner on the server, whatever is stored", () => {
    writeIntro({ v: 1, status: "started", gameId: "g1" });

    const html = renderToString(<IntroPage />);

    expect(html).toContain("spinner");
    expect(html).not.toContain("g1");
  });
});
