import { QueryClientProvider } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsTo, mockFetch } from "../test/fetchMock";
import { makeIntroGameResponse } from "../test/fixtures";
import { newTestClient, renderWithClient } from "../test/render";
import { readIntro, resetIntroStorageForTests, writeIntro } from "./introStorage";
import WelcomeCard from "./WelcomeCard";

const router = vi.hoisted(() => ({ push: vi.fn(), query: {} }));
vi.mock("next/router", () => ({ useRouter: () => router }));

const INTRO_GAMES = "http://localhost:8080/api/intro-games";
const card = () => screen.queryByRole("heading", { name: "New here?" });

beforeEach(() => {
  resetIntroStorageForTests();
  router.push.mockClear();
});

describe("WelcomeCard", () => {
  it("is offered with no entry, and writes nothing by being shown", () => {
    const fetchMock = mockFetch([]);
    renderWithClient(<WelcomeCard />);

    expect(card()).toBeInTheDocument();
    expect(localStorage.getItem("gg-intro")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([{ v: 1, status: "dismissed" } as const, { v: 1, status: "started", gameId: "g1" } as const])(
    "is hidden once the intro was $status",
    (entry) => {
      writeIntro(entry);
      renderWithClient(<WelcomeCard />);

      expect(card()).not.toBeInTheDocument();
    },
  );

  it("goes away for good on No thanks", async () => {
    renderWithClient(<WelcomeCard />);

    await userEvent.click(screen.getByRole("button", { name: "No thanks" }));

    expect(card()).not.toBeInTheDocument();
    expect(readIntro()).toEqual({ v: 1, status: "dismissed" });
  });

  it("saves the new game before opening the intro", async () => {
    const fetchMock = mockFetch([{ method: "POST", url: INTRO_GAMES, body: makeIntroGameResponse() }]);
    let savedAtPush: unknown;
    router.push.mockImplementationOnce(() => (savedAtPush = readIntro()));
    renderWithClient(<WelcomeCard />);

    await userEvent.click(screen.getByRole("button", { name: "Try the intro" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/intro"));
    expect(savedAtPush).toEqual({ v: 1, status: "started", gameId: makeIntroGameResponse().id });
    expect(callsTo(fetchMock)).toHaveLength(1);
    expect(card()).not.toBeInTheDocument();
  });

  it("takes no other click while the game is starting", async () => {
    // The request never answers.
    vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
    renderWithClient(<WelcomeCard />);

    await userEvent.click(screen.getByRole("button", { name: "Try the intro" }));

    expect(await screen.findByRole("button", { name: /Starting/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "No thanks" })).toBeDisabled();
  });

  it("says when the intro can't be started, and stays", async () => {
    mockFetch([{ method: "POST", url: INTRO_GAMES, status: 500 }]);
    renderWithClient(<WelcomeCard />);

    await userEvent.click(screen.getByRole("button", { name: "Try the intro" }));

    expect(await screen.findByText(/Couldn't start/)).toBeInTheDocument();
    expect(card()).toBeInTheDocument();
    expect(readIntro()).toBeNull();
  });

  it("renders nothing on the server, where storage can't be read", () => {
    const html = renderToString(
      <QueryClientProvider client={newTestClient()}>
        <WelcomeCard />
      </QueryClientProvider>,
    );

    expect(html).toBe("");
  });
});
