import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsTo, mockFetch } from "../test/fetchMock";
import { makeChallengeResponse } from "../test/fixtures";
import { renderWithClient } from "../test/render";
import ChallengePage from "./ChallengePage";
import { recordChallengePlayed, resetChallengeStorageForTests } from "./challengeStorage";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), query: {} }));
vi.mock("next/router", () => ({ useRouter: () => router }));

const API = "http://localhost:8080";
const INFO = API + "/api/challenges/c1";
const PLAY = API + "/api/challenges/c1/games";
const HEALTH = API + "/health";

beforeEach(() => {
  localStorage.clear();
  resetChallengeStorageForTests();
  router.replace.mockClear();
});

const wake = { url: HEALTH, body: {} };

describe("ChallengePage", () => {
  it("shows the settings and the score to beat, and starts nothing on load", async () => {
    const fetchMock = mockFetch([{ url: INFO, body: makeChallengeResponse({ difficulty: "HARD" }) }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByText("The score to beat is 320 / 500. Can you do it?")).toBeInTheDocument();
    expect(screen.getByText("Mixed · 5 rounds · Hard mode")).toBeInTheDocument();
    expect(callsTo(fetchMock).filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("asks to match full marks, which can't be beaten", async () => {
    mockFetch([{ url: INFO, body: makeChallengeResponse({ score: 500, maxScore: 500 }) }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByText("The top score is full marks, 500 / 500. Can you match it?")).toBeInTheDocument();
  });

  it("shows the leaderboard with the score to beat labelled", async () => {
    mockFetch([{ url: INFO, body: makeChallengeResponse() }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    const table = await screen.findByRole("list", { name: "Leaderboard" });
    expect(table).toHaveTextContent("1 ABC To beat 320");
  });

  it("invites the first score when nobody has finished, and saves no score to beat", async () => {
    mockFetch([
      { url: INFO, body: makeChallengeResponse({ score: 0, entries: [], entryCount: 0 }) },
      { method: "POST", url: PLAY, body: { id: "g9" } },
      wake,
    ]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByText("Nobody has finished it yet. Be the first to set a score.")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Leaderboard" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/games/g9"));
    // Still remembered as a challenge game, just with nothing to beat.
    expect(JSON.parse(localStorage.getItem("gg-challenges")!)).toEqual([{ gameId: "g9", score: null, maxScore: 500 }]);
  });

  it("shows no table when the server sends no entries", async () => {
    mockFetch([{ url: INFO, body: makeChallengeResponse({ entries: undefined }) }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    await screen.findByRole("button", { name: "Play" });
    expect(screen.queryByRole("list", { name: "Leaderboard" })).not.toBeInTheDocument();
  });

  it("says the challenge has expired, with a way home, on a 404", async () => {
    mockFetch([{ url: INFO, status: 404, body: {} }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByRole("heading", { name: "This challenge has expired" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Home" }).every((l) => l.getAttribute("href") === "/")).toBe(true);
  });

  it("shows the result, with no Play button, for a challenge already played", async () => {
    recordChallengePlayed({ challengeId: "c1", score: 120, maxScore: 500 });
    mockFetch([{ url: INFO, body: makeChallengeResponse() }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByRole("heading", { name: "You've played this challenge" })).toBeInTheDocument();
    expect(screen.getByText("You scored 120 / 500. The top score is 320 / 500.")).toBeInTheDocument();
    expect(screen.getByText("Mixed · 5 rounds")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Leaderboard" })).toHaveTextContent("1 ABC Top 320");
    expect(screen.getAllByRole("link", { name: "Home" }).every((l) => l.getAttribute("href") === "/")).toBe(true);
    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  });

  it("says when the top score of a played challenge is full marks", async () => {
    recordChallengePlayed({ challengeId: "c1", score: 120, maxScore: 500 });
    mockFetch([{ url: INFO, body: makeChallengeResponse({ score: 500, entries: undefined }) }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(
      await screen.findByText("You scored 120 / 500. The top score is full marks, 500 / 500."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Leaderboard" })).not.toBeInTheDocument();
  });

  it("says when the player is in the lead of a played challenge", async () => {
    recordChallengePlayed({ challengeId: "c1", score: 320, maxScore: 500 });
    mockFetch([{ url: INFO, body: makeChallengeResponse() }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByText("You scored 320 / 500. You're in the lead!")).toBeInTheDocument();
  });

  it("says when the player is tied for the lead of a played challenge", async () => {
    recordChallengePlayed({ challengeId: "c1", score: 500, maxScore: 500 });
    const entries = [
      { rank: 1, score: 500, initials: "ABC" },
      { rank: 1, score: 500, initials: null },
    ];
    mockFetch([{ url: INFO, body: makeChallengeResponse({ score: 500, entries, entryCount: 2 }) }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByText("You scored 500 / 500. You're tied for the lead!")).toBeInTheDocument();
  });

  it("still offers Play when only another challenge was played", async () => {
    recordChallengePlayed({ challengeId: "c2", score: 120, maxScore: 500 });
    mockFetch([{ url: INFO, body: makeChallengeResponse() }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it("says a played challenge has expired on a 404", async () => {
    recordChallengePlayed({ challengeId: "c1", score: 120, maxScore: 500 });
    mockFetch([{ url: INFO, status: 404, body: {} }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByRole("heading", { name: "This challenge has expired" })).toBeInTheDocument();
  });

  it("Play makes a game, remembers the score to beat and replaces the route", async () => {
    mockFetch([
      { url: INFO, body: makeChallengeResponse() },
      { method: "POST", url: PLAY, body: { id: "new-game" } },
      wake,
    ]);

    renderWithClient(<ChallengePage id="c1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Play" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/games/new-game"));
    expect(JSON.parse(localStorage.getItem("gg-challenges")!)).toEqual([
      { gameId: "new-game", score: 320, maxScore: 500 },
    ]);
  });

  it("shows an error and stays when the game can't be made", async () => {
    mockFetch([
      { url: INFO, body: makeChallengeResponse() },
      { method: "POST", url: PLAY, status: 429, body: {} },
      wake,
    ]);

    renderWithClient(<ChallengePage id="c1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Play" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many new games");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("says it couldn't load the challenge when the server is down", async () => {
    mockFetch([{ url: INFO, status: 500, body: {} }, wake]);

    renderWithClient(<ChallengePage id="c1" />);

    expect(await screen.findByRole("heading", { name: "Couldn't load the challenge" })).toBeInTheDocument();
  });

  it("shows Starting while the game is made, and names a mode it doesn't know as it is", async () => {
    mockFetch([
      { url: INFO, body: makeChallengeResponse({ gameMode: "NEW_MODE", roundCount: 1 }) },
      { method: "POST", url: PLAY, body: () => new Promise(() => {}) },
      wake,
    ]);

    renderWithClient(<ChallengePage id="c1" />);
    expect(await screen.findByText(/^NEW_MODE .+ 1 round$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));

    expect(await screen.findByRole("button", { name: /Starting/ })).toBeDisabled();
  });
});
