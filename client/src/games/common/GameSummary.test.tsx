import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { focusManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { callsTo, mockFetch, Route } from "../../test/fetchMock";
import {
  makeChallengeCreationResponse,
  makeChallengeTableResponse,
  makeDailyScore,
  makeIntroGameResponse,
  makeGameRounds,
} from "../../test/fixtures";
import { readIntro, resetIntroStorageForTests } from "../../intro/introStorage";
import { renderWithClient } from "../../test/render";
import { GameRoundResponse } from "../../api/types";
import GameSummary from "./GameSummary";
import { resetChallengeStorageForTests } from "../../challenge/challengeStorage";
import { localDateString } from "../../api/daily";
import { resetDailyStorageForTests, writeDaily, type DailyEntry } from "../../daily/dailyStorage";

const router = vi.hoisted(() => ({ push: vi.fn(), query: {} }));
vi.mock("next/router", () => ({ useRouter: () => router }));

const roundsUrl = /\/api\/games\/g1\/rounds\/(\d+)$/;

function roundsRoute(rounds: GameRoundResponse[]): Route {
  return { url: roundsUrl, body: ({ url }) => rounds[Number(url.match(roundsUrl)![1])] };
}

// A first-guess tripoint, a revealed river and a tripoint answered with one of its three hints.
const mixed = makeGameRounds([
  { answerState: "CORRECT", firstGuess: true },
  { river: true, answerState: "GAVE_UP" },
  { answerState: "CORRECT", hintsUsed: 1 },
]);

const hard = (rounds: GameRoundResponse[]) => rounds.map((r) => ({ ...r, difficulty: "HARD" as const }));
const easy = (rounds: GameRoundResponse[]) => rounds.map((r) => ({ ...r, difficulty: "EASY" as const }));

vi.mock("../../challenge/ChallengeShare", () => ({ default: () => <div>challenge share</div> }));

afterEach(() => {
  localStorage.clear();
  resetIntroStorageForTests();
  resetChallengeStorageForTests();
  resetDailyStorageForTests();
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

function renderSummary(onOpenRound = vi.fn(), totalRoundCount = 3) {
  const view = renderWithClient(
    <GameSummary gameId="g1" totalRoundCount={totalRoundCount} onOpenRound={onOpenRound} />,
  );
  return { ...view, onOpenRound };
}

/** The big score at the top, not the same number in the total row. */
async function findScore(text: string) {
  return within(await screen.findByRole("region", { name: "Your score" })).findByText(text);
}

const isGameCreation = (c: { method: string; url: string }) => c.method === "POST" && c.url.endsWith("/api/games");

/** Makes creating a game hang, so the pending state can be seen. */
function holdGameCreation(): void {
  const original = globalThis.fetch;
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
    init?.method === "POST" ? new Promise<Response>(() => {}) : original(input, init),
  );
}

describe("GameSummary for the intro round", () => {
  const done = makeGameRounds([
    { answerState: "CORRECT", firstGuess: true },
    { river: true, answerState: "GAVE_UP" },
  ]);

  function renderIntro() {
    return renderWithClient(<GameSummary gameId="g1" totalRoundCount={2} onOpenRound={vi.fn()} intro />);
  }

  it("leads on to the daily and the other games, with no replay or challenge", async () => {
    const fetchMock = mockFetch([roundsRoute(done)]);
    renderIntro();

    expect(await screen.findByRole("heading", { level: 1, name: "Intro round" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Play today's daily" })).toHaveAttribute("href", "/daily");
    expect(screen.getByRole("link", { name: "All games" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Play another" })).not.toBeInTheDocument();
    expect(screen.queryByText("challenge share")).not.toBeInTheDocument();
    expect(callsTo(fetchMock).filter((c) => c.method === "POST")).toEqual([]);
  });

  it("starts a new intro game", async () => {
    mockFetch([
      roundsRoute(done),
      { method: "POST", url: "http://localhost:8080/api/intro-games", body: makeIntroGameResponse() },
    ]);
    renderIntro();

    await userEvent.click(await screen.findByRole("button", { name: "Play the intro again" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/intro"));
    expect(readIntro()).toEqual({ v: 1, status: "started", gameId: makeIntroGameResponse().id });
  });

  it("takes no second click while a new one is starting", async () => {
    mockFetch([roundsRoute(done)]);
    holdGameCreation();
    renderIntro();

    const again = await screen.findByRole("button", { name: "Play the intro again" });
    await userEvent.click(again);

    await waitFor(() => expect(again).toBeDisabled());
  });

  it("says when a new one can't be started", async () => {
    mockFetch([roundsRoute(done), { method: "POST", url: "http://localhost:8080/api/intro-games", status: 500 }]);
    renderIntro();

    await userEvent.click(await screen.findByRole("button", { name: "Play the intro again" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't start");
  });

  it("marks a perfect game", async () => {
    mockFetch([roundsRoute(makeGameRounds([{ answerState: "CORRECT", firstGuess: true }]))]);
    renderWithClient(<GameSummary gameId="g1" totalRoundCount={1} onOpenRound={vi.fn()} intro />);

    expect(await screen.findByText("Perfect game")).toBeInTheDocument();
  });
});

describe("GameSummary for a daily challenge", () => {
  const daily = { date: "2026-11-18" };
  const done = makeGameRounds([
    { answerState: "CORRECT", firstGuess: true },
    { river: true, answerState: "GAVE_UP" },
  ]);
  const scoresRoute: Route = {
    url: "http://localhost:8080/api/daily-scores/2026-11-18?difficulty=NORMAL",
    body: makeDailyScore(),
  };
  const finishedEntry: DailyEntry = {
    v: 1,
    date: "2026-11-18",
    number: 1,
    gameId: "g1",
    difficulty: "NORMAL",
    result: { score: 14, maxScore: 20, rounds: ["full", "missed"] },
  };

  function renderDaily() {
    return renderWithClient(<GameSummary gameId="g1" totalRoundCount={2} onOpenRound={vi.fn()} daily={daily} />);
  }

  it("is the Daily page: the date strip as its heading, Share result and a Free play link", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    expect(await screen.findByRole("heading", { level: 1, name: /^Daily challenge/ })).toBeInTheDocument();
    expect(screen.queryByText("Today's five")).not.toBeInTheDocument();
    expect(screen.getByText("Wed 18 Nov 2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share result" })).toHaveClass("gg-btn--primary");
    expect(screen.getByRole("link", { name: "Free play" })).toHaveAttribute("href", "/#free-play");
    // The button variant can't be seen through a role.
    expect(screen.getByRole("link", { name: "Free play" })).toHaveClass("gg-btn--secondary");
    expect(screen.queryByRole("button", { name: "Play another" })).not.toBeInTheDocument();
    expect(screen.queryByText("challenge share")).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("puts the daily score in the side column and its round table in its own", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    const score = await screen.findByRole("region", { name: "Your score" });
    expect(document.querySelector(".gg-results__side")).toContainElement(score);
    expect(document.querySelector(".gg-results__rounds")).toContainElement(
      screen.getByRole("heading", { name: "Round by round" }),
    );
  });

  it("has one Ko-fi link, outside the header", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    await screen.findByRole("region", { name: "Your score" });
    expect(screen.getByRole("link", { name: /Buy me a coffee/ })).toBeInTheDocument();
    expect(within(screen.getByRole("banner")).queryByRole("link", { name: /Buy me a coffee/ })).not.toBeInTheDocument();
  });

  it("labels each round of the table with its game", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    const rows = await screen.findAllByRole("button", { name: /^0\d/ });
    expect(rows[1]).toHaveTextContent("River Shapes");
  });

  it("tags the score with the player's standing", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    expect(await screen.findByText(/^Top \d+%$/)).toBeInTheDocument();
  });

  it("opens no sheet over a freshly finished daily", async () => {
    writeDaily(finishedEntry);
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    expect(await screen.findByRole("button", { name: "Share result" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  async function copiedText(rounds: GameRoundResponse[]) {
    mockFetch([roundsRoute(rounds), scoresRoute]);
    renderDaily();
    await userEvent.click(await screen.findByRole("button", { name: "Share result" }));
    return (await screen.findByRole("textbox", { name: "Copy this text" })) as HTMLTextAreaElement;
  }

  it("puts Hard mode in the copied title of a hard daily, whatever the preference says", async () => {
    expect((await copiedText(hard(done))).value).toContain("Daily 2026-11-18 · Hard mode");
  });

  it("puts Easy in the copied title of an easy daily", async () => {
    expect((await copiedText(easy(done))).value).toContain("Daily 2026-11-18 · Easy");
  });

  it("leaves the difficulty out of a normal daily's copied text, even with the preference on", async () => {
    localStorage.setItem("gg-difficulty", "hard");
    expect((await copiedText(done)).value).not.toContain("Hard mode");
  });

  it("compares an easy daily with the Easy leaderboard", async () => {
    mockFetch([
      roundsRoute(easy(done)),
      {
        url: "http://localhost:8080/api/daily-scores/2026-11-18?difficulty=EASY",
        body: makeDailyScore({ difficulty: "EASY", players: 4, averageScore: 300 }),
      },
    ]);
    renderDaily();

    expect(await screen.findByRole("img", { name: /^Scores today \(Easy players\):/ })).toBeInTheDocument();
  });

  it("adds Hard mode under the score of a hard daily", async () => {
    mockFetch([roundsRoute(hard(done)), scoresRoute]);
    renderDaily();

    expect(await screen.findByText("Hard mode")).toBeInTheDocument();
  });

  it("shows the day's chart from three players, without the average", async () => {
    mockFetch([roundsRoute(done), scoresRoute]);
    renderDaily();

    expect(await screen.findByRole("img", { name: /^Scores today:/ })).toBeInTheDocument();
    expect(screen.queryByText(/average/)).not.toBeInTheDocument();
  });

  it("makes no daily-scores request for a game that is not the daily", async () => {
    const fetchMock = mockFetch([roundsRoute(mixed), scoresRoute]);
    renderSummary();

    await screen.findByRole("heading", { level: 1 });
    expect(callsTo(fetchMock).filter((c) => c.url.includes("daily-scores"))).toEqual([]);
  });
});

describe("GameSummary", () => {
  it("shows a spinner while the rounds load", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderSummary();

    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  const dailyLink = () => screen.queryByRole("link", { name: "Play today's daily" });
  const entry = (date: string, finished: boolean): DailyEntry => ({
    v: 1,
    date,
    number: 1,
    gameId: "d1",
    difficulty: "NORMAL",
    ...(finished && { result: { score: 30, maxScore: 50, rounds: ["full"] } }),
  });

  it.each([
    ["no daily has been played", null],
    ["today's daily is unfinished", entry(localDateString(), false)],
    ["only an earlier daily was finished", entry("2020-01-01", true)],
  ])("links to the daily after the challenge button when %s", async (_name, stored) => {
    if (stored) writeDaily(stored);
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    const link = await screen.findByRole("link", { name: "Play today's daily" });
    expect(link).toHaveAttribute("href", "/daily");
    expect(screen.getByText("challenge share").compareDocumentPosition(link)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("does not link to the daily once today's is done", async () => {
    writeDaily(entry(localDateString(), true));
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    await screen.findByRole("heading", { level: 1 });
    expect(dailyLink()).not.toBeInTheDocument();
  });

  it("does not link to the daily from an unfinished game", async () => {
    mockFetch([roundsRoute(makeGameRounds([{ answerState: "CORRECT" }, { answerState: "UNANSWERED" }]))]);
    renderSummary(vi.fn(), 2);

    await screen.findByRole("heading", { level: 1 });
    expect(dailyLink()).not.toBeInTheDocument();
  });

  it("offers to challenge a friend after an ordinary finished game, but not an unfinished one", async () => {
    mockFetch([roundsRoute(mixed)]);
    const { unmount } = renderSummary();
    expect(await screen.findByText("challenge share")).toBeInTheDocument();
    unmount();

    mockFetch([roundsRoute(makeGameRounds([{ answerState: "CORRECT" }, { answerState: "UNANSWERED" }]))]);
    renderSummary(vi.fn(), 2);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByText("challenge share")).not.toBeInTheDocument();
  });

  const tableRoute = (overrides: Parameters<typeof makeChallengeTableResponse>[0] = {}): Route => ({
    url: "http://localhost:8080/api/games/g1/challenge-table",
    body: makeChallengeTableResponse(overrides),
  });

  it("shows the leaderboard once the game has made its challenge", async () => {
    mockFetch([
      roundsRoute(mixed),
      { method: "POST", url: "http://localhost:8080/api/games/g1/challenges", body: makeChallengeCreationResponse() },
      tableRoute(),
    ]);
    renderSummary();

    const table = await screen.findByRole("list", { name: "Leaderboard" });
    expect(within(table).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("textbox", { name: "Your initials for the leaderboard" })).not.toBeInTheDocument();
  });

  it("shows the table in a game from a challenge, and asks a top score for initials", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([
      roundsRoute(mixed),
      tableRoute({
        entries: [{ rank: 1, score: 320, initials: null, you: true }],
        yours: null,
        canEnterInitials: true,
      }),
    ]);
    renderSummary();

    expect(await screen.findByRole("list", { name: "Leaderboard" })).toHaveTextContent("(you) 320");
    expect(screen.getByRole("textbox", { name: "Your initials for the leaderboard" })).toHaveValue("");
  });

  it("shows saved initials in the table without the box", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([
      roundsRoute(mixed),
      tableRoute({
        entries: [{ rank: 1, score: 320, initials: "ZZ", you: true }],
        yours: null,
        canEnterInitials: false,
      }),
    ]);
    renderSummary();

    expect(await screen.findByRole("list", { name: "Leaderboard" })).toHaveTextContent("1 ZZ (you) 320");
    expect(screen.queryByRole("textbox", { name: "Your initials for the leaderboard" })).not.toBeInTheDocument();
  });

  it("takes the box away when returning to the tab shows the player was pushed out of the top", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([roundsRoute(mixed), tableRoute({ canEnterInitials: true })]);
    renderSummary();
    await screen.findByRole("textbox", { name: "Your initials for the leaderboard" });

    mockFetch([roundsRoute(mixed), tableRoute({ canEnterInitials: false })]);
    focusManager.setFocused(false);
    focusManager.setFocused(true);

    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Your initials for the leaderboard" })).not.toBeInTheDocument(),
    );
    focusManager.setFocused(undefined);
  });

  describe("the tag under the score", () => {
    const gameChallenge = () =>
      localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));

    it("says first to finish when yours is the only entry", async () => {
      gameChallenge();
      mockFetch([
        roundsRoute(mixed),
        tableRoute({ entryCount: 1, entries: [{ rank: 1, score: 19, initials: "AB", you: true }], yours: null }),
      ]);
      renderSummary();

      expect(await screen.findByText("First to finish")).toBeInTheDocument();
      expect(screen.getByText(/these rounds/)).toBeInTheDocument();
    });

    it("says your place among the players", async () => {
      gameChallenge();
      mockFetch([
        roundsRoute(mixed),
        tableRoute({ entryCount: 6, yours: { rank: 3, score: 19, initials: null, you: true } }),
      ]);
      renderSummary();

      expect(await screen.findByText("3rd of 6")).toBeInTheDocument();
      expect(screen.getByText(/on this game/)).toBeInTheDocument();
    });

    it("has no tag without a table", async () => {
      mockFetch([roundsRoute(mixed)]);
      renderSummary();
      await findScore("38");

      expect(screen.queryByText(/on this game/)).not.toBeInTheDocument();
      expect(screen.queryByText("First to finish")).not.toBeInTheDocument();
    });
  });

  it("shows the initials form instead of a one-row leaderboard to the first player", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([
      roundsRoute(mixed),
      tableRoute({
        entryCount: 1,
        entries: [{ rank: 1, score: 19, initials: null, you: true }],
        yours: null,
        canEnterInitials: true,
      }),
    ]);
    renderSummary();

    expect(await screen.findByRole("textbox", { name: "Your initials for the leaderboard" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Leaderboard" })).not.toBeInTheDocument();
  });

  it("has one filled button", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();
    await findScore("38");

    // The challenge button (mocked here) is the one filled button; the rest are text actions.
    expect(document.querySelectorAll(".gg-btn--primary")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Play another" })).toHaveClass("gg-btn--secondary");
    expect(screen.getByRole("link", { name: "Play today's daily" })).toHaveClass("gg-btn--secondary");
  });

  const playedEntries = () => JSON.parse(localStorage.getItem("gg-challenges-played") ?? "[]");
  const { challengeId } = makeChallengeTableResponse();

  it("records the challenge as played once the creator's table has loaded", async () => {
    mockFetch([
      roundsRoute(mixed),
      { method: "POST", url: "http://localhost:8080/api/games/g1/challenges", body: makeChallengeCreationResponse() },
      tableRoute({ creator: true, entries: [{ rank: 1, score: 190, initials: null, you: true }], yours: null }),
    ]);
    renderSummary();

    await waitFor(() => expect(playedEntries()).toEqual([{ challengeId, score: 190, maxScore: 500 }]));
  });

  it("records a friend's challenge with the score of the row below the top", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([roundsRoute(mixed), tableRoute()]);
    renderSummary();

    await waitFor(() => expect(playedEntries()).toEqual([{ challengeId, score: 120, maxScore: 500 }]));
  });

  it("records nothing when the table has no row of the player's", async () => {
    localStorage.setItem("gg-challenges", JSON.stringify([{ gameId: "g1", score: 320, maxScore: 500 }]));
    mockFetch([roundsRoute(mixed), tableRoute({ yours: null })]);
    renderSummary();

    await screen.findByRole("list", { name: "Leaderboard" });
    expect(localStorage.getItem("gg-challenges-played")).toBeNull();
  });

  it("records no challenge for a daily game", async () => {
    const fetchMock = mockFetch([roundsRoute(mixed), tableRoute()]);
    renderWithClient(
      <GameSummary gameId="g1" totalRoundCount={3} onOpenRound={vi.fn()} daily={{ date: "2026-11-18" }} />,
    );

    await screen.findByRole("heading", { level: 1 });
    expect(callsTo(fetchMock).some((c) => c.url.endsWith("/challenge-table"))).toBe(false);
    expect(localStorage.getItem("gg-challenges-played")).toBeNull();
  });

  it("has no Copy result button and offers Play another in an ordinary game", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    expect(await screen.findByRole("button", { name: "Play another" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy result" })).not.toBeInTheDocument();
  });

  it("has one Ko-fi link, outside the header, in an ordinary game", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    await screen.findByRole("region", { name: "Your score" });
    expect(screen.getByRole("link", { name: /Buy me a coffee/ })).toBeInTheDocument();
    expect(within(screen.getByRole("banner")).queryByRole("link", { name: /Buy me a coffee/ })).not.toBeInTheDocument();
  });

  it("shows the hint and wrong guess counts of each round, and their totals", async () => {
    const counted = makeGameRounds([
      { answerState: "CORRECT", hintsUsed: 2, wrongGuesses: ["a", "b", "c"] },
      { answerState: "CORRECT", firstGuess: true },
    ]);
    mockFetch([roundsRoute(counted)]);
    renderSummary(vi.fn(), 2);

    await findScore("33");
    const rows = screen.getAllByRole("button").filter((b) => /^\d\d/.test(b.textContent ?? ""));
    expect(rows[0].querySelector(".gg-summary__hints")).toHaveTextContent("2");
    expect(rows[0].querySelector(".gg-summary__wrong")).toHaveTextContent("3");
    expect(rows[1].querySelector(".gg-summary__hints")).toHaveTextContent("–");
    expect(rows[1].querySelector(".gg-summary__wrong")).toHaveTextContent("–");
    const total = document.querySelector(".gg-summary__row--total")!;
    expect(total.querySelector(".gg-summary__hints")).toHaveTextContent("2");
    expect(total.querySelector(".gg-summary__wrong")).toHaveTextContent("3");
    expect(rows[0].querySelector(".gg-summary__wrong")).toHaveAttribute("aria-hidden", "true");
  });

  it("puts the score and actions in the side column and the round table in its own", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();
    await findScore("38");
    const side = document.querySelector(".gg-results__side")!;
    const rounds = document.querySelector(".gg-results__rounds")!;
    expect(side).toContainElement(screen.getByRole("region", { name: "Your score" }));
    expect(side).toContainElement(screen.getByRole("button", { name: "Play another" }));
    expect(rounds).toContainElement(screen.getByRole("heading", { name: "Round by round" }));
    expect(side).not.toContainElement(rounds as HTMLElement);
  });

  it("marks the round table mixed only for a game of several types", async () => {
    mockFetch([roundsRoute(mixed)]);
    const { unmount } = renderSummary();
    await findScore("38");
    expect(document.querySelector(".gg-summary__list")).toHaveAttribute("data-mixed");
    unmount();

    mockFetch([roundsRoute(makeGameRounds([{ answerState: "CORRECT" }]))]);
    renderSummary(vi.fn(), 1);
    await screen.findByRole("region", { name: "Your score" });
    expect(document.querySelector(".gg-summary__list")).not.toHaveAttribute("data-mixed");
  });

  it("shows the score and one row per round", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    expect(await findScore("38")).toBeInTheDocument();

    const rows = screen.getAllByRole("button").filter((b) => /^\d\d/.test(b.textContent ?? ""));
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText("Tripoints")).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent("Belgium · Netherlands · Germany");
    expect(rows[0]).toHaveTextContent(/20$/);
    expect(rows[0]).not.toHaveTextContent("hint");
    expect(within(rows[1]).getByText("River Shapes")).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent("Danube");
    expect(rows[1]).toHaveTextContent(/0$/);
    expect(rows[2]).toHaveTextContent(/18$/);
    expect(rows[2]).toHaveTextContent("1 hint");
  });

  it("adds Hard mode to the meta line of a hard game, and does not mention it otherwise", async () => {
    mockFetch([roundsRoute(hard(mixed))]);
    const { unmount } = renderSummary();
    expect(await screen.findByText("Hard mode")).toBeInTheDocument();
    unmount();

    mockFetch([roundsRoute(mixed)]);
    renderSummary();
    expect(await screen.findByRole("heading", { name: "Mixed" })).toBeInTheDocument();
    expect(screen.queryByText(/Hard mode/)).not.toBeInTheDocument();
  });

  it("adds Easy to the meta line of an easy game", async () => {
    mockFetch([roundsRoute(easy(mixed))]);
    renderSummary();

    expect(await screen.findByText("Easy")).toBeInTheDocument();
  });

  it("names the game type before the difficulty when every round is one type", async () => {
    mockFetch([roundsRoute(hard(makeGameRounds([{ answerState: "CORRECT" }, { answerState: "CORRECT" }])))]);
    renderSummary(vi.fn(), 2);

    expect(await screen.findByText("Hard mode")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveTextContent("Mixed");
  });

  it("shows no Perfect rounds or Hints used stats", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();
    await screen.findByRole("heading", { level: 1 });

    expect(screen.queryByText("Perfect rounds")).not.toBeInTheDocument();
    expect(screen.queryByText("Hints used")).not.toBeInTheDocument();
    expect(screen.queryByText(/first guess/)).not.toBeInTheDocument();
  });

  it("plays an easy game again as Easy", async () => {
    const fetchMock = mockFetch([
      roundsRoute(easy(mixed)),
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    renderSummary();
    await findScore("38");

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    await waitFor(() => expect(callsTo(fetchMock).some((c) => isGameCreation(c))).toBe(true));
    expect(callsTo(fetchMock).find((c) => isGameCreation(c))!.body).toMatchObject({ difficulty: "EASY" });
  });

  it("shows a score of 0 with Hard mode for a hard game with no answered rounds", async () => {
    mockFetch([roundsRoute(hard(makeGameRounds([{ answerState: "UNANSWERED" }])))]);
    renderSummary(vi.fn(), 1);

    expect(await screen.findByText("Hard mode")).toBeInTheDocument();
    expect(await findScore("0")).toBeInTheDocument();
  });

  it("disables Play another and shows a spinner while the game is created", async () => {
    mockFetch([
      roundsRoute(mixed),
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    renderSummary();
    await findScore("38");
    holdGameCreation();
    const button = screen.getByRole("button", { name: "Play another" });
    await userEvent.setup().click(button);

    expect(button).toBeDisabled();
    expect(within(button).getByRole("status")).toBeInTheDocument();
  });

  it("plays again with the game's difficulty, not the preference", async () => {
    localStorage.setItem("gg-difficulty", "hard");
    const fetchMock = mockFetch([
      roundsRoute(mixed),
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    renderSummary();
    await findScore("38");

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    await waitFor(() => expect(callsTo(fetchMock).some((c) => isGameCreation(c))).toBe(true));
    expect(callsTo(fetchMock).find((c) => isGameCreation(c))!.body).toEqual({
      gameType: "RANDOM",
      numberOfRounds: 3,
      difficulty: "NORMAL",
      gameTypes: expect.any(Array),
    });
  });

  it("shows the site footer with the credits", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();

    await findScore("38");
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("falls back to the raw game type name, with no answers, for a type it has no module for", async () => {
    const unknown = makeGameRounds([{ answerState: "CORRECT" }]).map((round) => ({
      ...round,
      gameType: { ...round.gameType, name: "MYSTERY_GAME" },
    }));
    mockFetch([roundsRoute(unknown)]);
    renderSummary(vi.fn(), 1);

    const row = (await screen.findAllByRole("button")).find((b) => /^01/.test(b.textContent ?? ""))!;

    expect(screen.getByText("MYSTERY_GAME")).toBeInTheDocument();
    expect(row).not.toHaveTextContent("Belgium");
  });

  it("names the game type once at the top, not on each row, when every round shared it", async () => {
    const same = makeGameRounds([
      { answerState: "CORRECT", firstGuess: true },
      { answerState: "CORRECT", firstGuess: true },
    ]).map((round) => ({
      ...round,
      gameType: { ...round.gameType, name: "MYSTERY_GAME" },
    }));
    mockFetch([roundsRoute(same)]);
    renderSummary(vi.fn(), 2);

    const rows = (await screen.findAllByRole("button")).filter((b) => /^\d\d/.test(b.textContent ?? ""));

    expect(screen.getAllByText("MYSTERY_GAME")).toHaveLength(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).not.toHaveTextContent("MYSTERY_GAME");
  });

  it("counts a round that ran out of guesses as missed and says so", async () => {
    mockFetch([
      roundsRoute(
        makeGameRounds([
          { answerState: "CORRECT", firstGuess: true },
          { river: true, answerState: "OUT_OF_GUESSES" },
        ]),
      ),
    ]);
    renderSummary(vi.fn(), 2);

    expect(await findScore("20")).toBeInTheDocument();
    expect(screen.getByText("Out of lives")).toBeInTheDocument();
  });

  it("celebrates a perfect game", async () => {
    mockFetch([
      roundsRoute(
        makeGameRounds([
          { answerState: "CORRECT", firstGuess: true },
          { answerState: "CORRECT", firstGuess: true },
        ]),
      ),
    ]);
    renderSummary(vi.fn(), 2);

    expect(await screen.findByText("Perfect game")).toBeInTheDocument();
  });

  it("is not a perfect game when a wrong guess cost a point in one round", async () => {
    mockFetch([
      roundsRoute(makeGameRounds([{ answerState: "CORRECT" }, { answerState: "CORRECT", wrongGuesses: ["Spain"] }])),
    ]);
    renderSummary(vi.fn(), 2);

    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/Perfect game/)).not.toBeInTheDocument();
  });

  it("scores a mix of outcomes", async () => {
    mockFetch([
      roundsRoute(
        makeGameRounds([
          { answerState: "CORRECT", firstGuess: true },
          { answerState: "CORRECT" },
          { answerState: "CORRECT", hintsUsed: 1 },
          { answerState: "GAVE_UP", answersFound: 2 },
          { river: true, answerState: "OUT_OF_GUESSES" },
        ]),
      ),
    ]);
    renderSummary(vi.fn(), 5);

    expect(await findScore("58")).toBeInTheDocument();
  });

  it("scores a mixed result and shows its hints in the table", async () => {
    mockFetch([roundsRoute(makeGameRounds([{ answerState: "CORRECT", hintsUsed: 3 }, { answerState: "GAVE_UP" }]))]);
    renderSummary(vi.fn(), 2);

    expect(await findScore("14")).toBeInTheDocument();
    expect(screen.getByText("3 hints")).toBeInTheDocument();
  });

  it("opens the round that was clicked", async () => {
    mockFetch([roundsRoute(mixed)]);
    const { onOpenRound } = renderSummary();
    await findScore("38");

    await userEvent.setup().click(screen.getByRole("button", { name: /River Shapes/ }));

    expect(onOpenRound).toHaveBeenCalledWith(1);
  });

  it("has no All games link in the header, which would only repeat Home", async () => {
    mockFetch([roundsRoute(mixed)]);
    renderSummary();
    await findScore("38");

    expect(screen.queryByRole("link", { name: "All games" })).not.toBeInTheDocument();
  });

  it("plays again with a random mix when the game had different types", async () => {
    const fetchMock = mockFetch([
      roundsRoute(mixed),
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    renderSummary();
    await findScore("38");

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/games/0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d"));
    const post = callsTo(fetchMock).find((c) => isGameCreation(c))!;
    expect(post.body).toEqual({
      gameType: "RANDOM",
      numberOfRounds: 3,
      difficulty: "NORMAL",
      gameTypes: expect.any(Array),
    });
  });

  it("plays again with the same type when every round shared it", async () => {
    const rivers = makeGameRounds([
      { river: true, answerState: "CORRECT", firstGuess: true },
      { river: true, answerState: "CORRECT", firstGuess: true },
    ]);
    const fetchMock = mockFetch([
      roundsRoute(rivers),
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    renderSummary(vi.fn(), 2);
    await screen.findByText("Perfect game");

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    await waitFor(() => expect(callsTo(fetchMock).some((c) => isGameCreation(c))).toBe(true));
    expect(callsTo(fetchMock).find((c) => isGameCreation(c))!.body).toEqual({
      gameType: "RIVERS_BY_SHAPE",
      numberOfRounds: 2,
      difficulty: "NORMAL",
    });
  });

  it("tells the player when a new game could not be started", async () => {
    mockFetch([roundsRoute(mixed), { method: "POST", url: /\/api\/games$/, status: 500, body: {} }]);
    renderSummary();
    await findScore("38");

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't start a new game. Try again.");
  });

  it("says when too many games were started from the network", async () => {
    mockFetch([roundsRoute(mixed), { method: "POST", url: /\/api\/games$/, status: 429, body: {} }]);
    renderSummary();
    await screen.findByRole("heading", { level: 1 });

    await userEvent.setup().click(screen.getByRole("button", { name: "Play another" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many new games from your network");
  });
});

describe("GameSummary with partly correct rounds", () => {
  const partly = makeGameRounds([
    { answerState: "CORRECT", firstGuess: true },
    { answerState: "GAVE_UP", answersFound: 2 },
    { river: true, answerState: "GAVE_UP" },
  ]);

  it("scores a round revealed part way as nothing", async () => {
    mockFetch([roundsRoute(partly)]);
    renderSummary();

    expect(await findScore("20")).toBeInTheDocument();
  });

  it("shows the partly found round as missed", async () => {
    mockFetch([roundsRoute(partly)]);
    renderSummary();

    await findScore("20");
    const rows = screen.getAllByRole("button").filter((b) => /^\d\d/.test(b.textContent ?? ""));
    expect(rows[1]).toHaveAttribute("data-outcome", "missed");
  });
});

describe("GameSummary stats and table", () => {
  it("shows each round's hints and wrong guesses in the table", async () => {
    mockFetch([
      roundsRoute(
        makeGameRounds([
          { answerState: "CORRECT", firstGuess: true },
          { river: true, answerState: "GAVE_UP", wrongGuesses: ["Rhine", "Elbe"] },
          { answerState: "CORRECT", hintsUsed: 1 },
        ]),
      ),
    ]);
    renderSummary();
    await screen.findByRole("heading", { level: 1 });

    const rows = screen.getAllByRole("button").filter((b) => /^\d\d/.test(b.textContent ?? ""));
    expect(rows[1]).toHaveTextContent("Gave up");
    expect(rows[1]).not.toHaveTextContent("Rhine");
    expect(rows[2]).toHaveTextContent("1 hint");
    expect(rows[0]).not.toHaveTextContent("hint");
  });

  it("marks each answer a revealed round didn't find", async () => {
    const rounds = makeGameRounds([{ answerState: "GAVE_UP" }, { answerState: "CORRECT" }]);
    rounds[0] = { ...rounds[0], guesses: [{ text: "Holland", correct: true }] };
    mockFetch([roundsRoute(rounds)]);
    renderSummary(vi.fn(), 2);
    await screen.findByRole("heading", { level: 1 });

    const row = screen.getAllByRole("button").find((b) => /^01/.test(b.textContent ?? ""))!;
    const missed = row.querySelectorAll('[data-outcome="missed"]');
    expect([...missed].map((el) => el.textContent)).toEqual(["Belgium (not found)", "Germany (not found)"]);
  });
});
