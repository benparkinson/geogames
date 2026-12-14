import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetChallengeStorageForTests, saveChallengeScore } from "../../challenge/challengeStorage";
import { pageActions } from "../../components/UpdateNotice";
import { callsTo, mockFetch } from "../../test/fetchMock";
import { countryNames, riverNames, makeGameRounds, makeRound } from "../../test/fixtures";
import { AnswerState } from "./Model";
import { resetInProgressStorageForTests, startInProgress } from "./inProgressStorage";
import GameRoundPage from "./GameRoundPage";
import { takeHint } from "../../test/takeHint";

vi.mock("next/head", () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), query: {} as Record<string, string> }));
vi.mock("next/router", () => ({ useRouter: () => router }));
vi.mock("../tripoint/TripointMapWrapper", () => ({ default: () => <div data-testid="map" /> }));
vi.mock("../rivers/RiverShapesMapWrapper", () => ({ default: () => <div data-testid="map" /> }));

const TRIPOINT_PROMPT = "Which 3 countries meet at this point?";
const RIVER_PROMPT = "Which river is this?";

let client: QueryClient;

beforeEach(() => {
  // No score animation: the Next round button is enabled as soon as a round ends.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("prefers-reduced-motion"), media: query }));
  client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
});

afterEach(() => {
  router.query = {};
  router.replace.mockClear();
  vi.unstubAllGlobals();
  client.clear();
  localStorage.clear();
  resetChallengeStorageForTests();
  resetInProgressStorageForTests();
});

type Kind = "TRIPOINT" | "RIVERS_BY_SHAPE";

/** A tiny in-memory game server that keeps round states and hints and recomputes the game result. */
function fakeServer(kinds: Kind[], initialStates: AnswerState[] = kinds.map((): AnswerState => "UNANSWERED")) {
  const states = [...initialStates];
  const hints = kinds.map(() => 0);
  const saved: { text: string; correct: boolean }[][] = kinds.map(() => []);
  const taken: number[][] = kinds.map(() => []);
  const build = (i: number) =>
    makeGameRounds(
      kinds.map((kind, n) => ({ river: kind === "RIVERS_BY_SHAPE", answerState: states[n], hintsUsed: hints[n] })),
    )[i];
  return mockFetch([
    { url: /\/api\/games\/g1\/rounds\/\d+$/, body: ({ url }) => build(Number(url.split("/").pop())) },
    {
      method: "POST",
      url: /\/api\/games\/g1\/rounds\/\d+\/answers$/,
      body: ({ url, init }) => {
        const index = Number(url.match(/rounds\/(\d+)\/answers/)![1]);
        const answer = JSON.parse(init!.body as string);
        states[index] = answer.answerState;
        hints[index] = answer.hintsUsed;
        return build(index);
      },
    },
    {
      method: "POST",
      url: /\/api\/games\/g1\/rounds\/\d+\/hints$/,
      body: ({ url, init }) => {
        const index = Number(url.match(/rounds\/(\d+)\/hints/)![1]);
        taken[index].push(JSON.parse(init!.body as string).guessesBefore);
        return { hintsTakenAt: taken[index] };
      },
    },
    {
      method: "POST",
      url: /\/api\/games\/g1\/rounds\/\d+\/guesses$/,
      body: ({ url, init }) => {
        const index = Number(url.match(/rounds\/(\d+)\/guesses/)![1]);
        const body = JSON.parse(init!.body as string);
        saved[index].push({ text: body.guess, correct: body.correct });
        return { guesses: saved[index] };
      },
    },
    { url: /\/api\/countries$/, body: countryNames },
    { url: /\/api\/rivers$/, body: riverNames },
  ]);
}

function renderPage() {
  return render(
    <QueryClientProvider client={client}>
      <GameRoundPage gameId="g1" />
    </QueryClientProvider>,
  );
}

// React 19 hoists <title> into <head>.
const title = () => document.title;
const roundGets = (fetchMock: ReturnType<typeof mockFetch>, round: number) =>
  callsTo(fetchMock).filter((c) => c.method === "GET" && c.url.endsWith(`/rounds/${round}`));

async function solveTripoint(user: ReturnType<typeof userEvent.setup>) {
  const input = screen.getByLabelText("Country name…");
  for (const name of ["Belgium", "Netherlands", "Germany"]) {
    await user.type(input, name + "{Enter}");
  }
}

describe("GameRoundPage loading and errors", () => {
  it("shows a spinner and a loading title while the round loads", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderPage();

    expect(screen.getByRole("status")).toBeTruthy();
    expect(title()).toBe("Loading... | Geoggernaut");
  });

  it("shows an error when the round cannot be loaded", async () => {
    mockFetch([{ url: /\/rounds\/0$/, status: 500, body: {} }]);
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load this round. Please refresh.");
  });
});

describe("GameRoundPage game types", () => {
  it("calls a game started from a friend's challenge Challenge", async () => {
    saveChallengeScore({ gameId: "g1", score: 10, maxScore: 100 });
    fakeServer(["TRIPOINT"]);
    renderPage();

    expect(await screen.findByText("Challenge · Tripoints")).toBeInTheDocument();
    expect(screen.queryByText("Free play")).not.toBeInTheDocument();
  });

  it("calls any other game Free play", async () => {
    saveChallengeScore({ gameId: "another", score: 10, maxScore: 100 });
    fakeServer(["TRIPOINT"]);
    renderPage();

    expect(await screen.findByText("Free play")).toBeInTheDocument();
  });

  it("titles and tells a daily game by its date", async () => {
    fakeServer(["TRIPOINT"]);
    render(
      <QueryClientProvider client={client}>
        <GameRoundPage gameId="g1" daily={{ date: "2026-11-18" }} />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Daily")).toBeInTheDocument();
    expect(title()).toBe("Daily 2026-11-18 | Geoggernaut");
  });

  it("calls the intro round by its name in the title and the top bar", async () => {
    fakeServer(["TRIPOINT"]);
    render(
      <QueryClientProvider client={client}>
        <GameRoundPage gameId="g1" intro />
      </QueryClientProvider>,
    );

    expect(await screen.findByText(TRIPOINT_PROMPT)).toBeInTheDocument();
    expect(title()).toBe("Intro round | Geoggernaut");
    expect(screen.getByText("Intro round")).toBeInTheDocument();
  });

  it("renders the tripoint game and title", async () => {
    fakeServer(["TRIPOINT"]);
    renderPage();

    expect(await screen.findByText(TRIPOINT_PROMPT)).toBeInTheDocument();
    expect(title()).toBe("Tripoints | Geoggernaut");
  });

  it("renders the river game and title", async () => {
    fakeServer(["RIVERS_BY_SHAPE"]);
    renderPage();

    expect(await screen.findByText(RIVER_PROMPT)).toBeInTheDocument();
    expect(title()).toBe("River Shapes | Geoggernaut");
  });

  it("copes with a game type it does not know", async () => {
    mockFetch([
      {
        url: /\/rounds\/0$/,
        body: makeRound({ gameType: { name: "MYSTERY", answerCount: 1, hintCount: 3, guessLimit: 5 } }),
      },
    ]);
    const reload = vi.spyOn(pageActions, "reload").mockImplementation(() => {});
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Geoggernaut has been updated.");
    expect(title()).toBe("Unknown game! | Geoggernaut");
    await userEvent.setup().click(screen.getByRole("button", { name: "Refresh" }));
    expect(reload).toHaveBeenCalledOnce();
    reload.mockRestore();
  });
});

describe("GameRoundPage answer saving", () => {
  it("ignores a jump to another round while the answer is still being saved", async () => {
    const server = fakeServer(["TRIPOINT", "TRIPOINT"]);
    const working = server.getMockImplementation()!;
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        if (String(url).endsWith("/rounds/0/answers")) {
          await held;
        }
        return working(url, init);
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);

    await solveTripoint(user);

    expect(await screen.findByRole("button", { name: /Next round/ })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Round 1: current" }));
    expect(screen.getByRole("button", { name: /Next round/ })).toBeDisabled();

    release();
    await waitFor(() => expect(screen.getByRole("button", { name: /Next round/ })).toBeEnabled());
  });

  it("holds the player on the round until the answer is saved, and retries a failed save", async () => {
    let attempts = 0;
    const server = fakeServer(["TRIPOINT", "TRIPOINT"]);
    const working = server.getMockImplementation()!;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) => {
        if (String(url).endsWith("/rounds/0/answers") && attempts++ === 0) {
          return Promise.resolve(new Response("{}", { status: 500 }));
        }
        return working(url, init);
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);

    await solveTripoint(user);

    await user.click(await screen.findByRole("button", { name: "Try again" }));
    const next = await screen.findByRole("button", { name: /Next round/ });
    await waitFor(() => expect(next).toBeEnabled());
    await user.click(next);

    expect(await screen.findByRole("button", { name: "Round 2: current" })).toBeInTheDocument();
    expect(attempts).toBe(2);
  });
});

describe("GameRoundPage playing", () => {
  it("posts the answer and patches the round instead of reloading it", async () => {
    const fetchMock = fakeServer(["TRIPOINT", "TRIPOINT"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);
    expect(roundGets(fetchMock, 0)).toHaveLength(1);

    await solveTripoint(user);

    await waitFor(() => {
      const posts = callsTo(fetchMock).filter((c) => c.method === "POST" && c.url.endsWith("/answers"));
      expect(posts).toHaveLength(1);
      expect(posts[0].url).toBe("http://localhost:8080/api/games/g1/rounds/0/answers");
      expect(posts[0].body).toEqual({ answerState: "CORRECT", hintsUsed: 0, wrongGuesses: 0, answersFound: 3 });
    });
    // The next round is prefetched once the answer is patched in; the answered round is not fetched again.
    await waitFor(() => expect(roundGets(fetchMock, 1)).toHaveLength(1));
    expect(roundGets(fetchMock, 0)).toHaveLength(1);
  });

  it("saves a hint as it is taken", async () => {
    const fetchMock = fakeServer(["TRIPOINT"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);

    await takeHint(user);

    await waitFor(() => {
      const posts = callsTo(fetchMock).filter((c) => c.method === "POST");
      expect(posts).toHaveLength(1);
      expect(posts[0].url).toBe("http://localhost:8080/api/games/g1/rounds/0/hints");
      expect(posts[0].body).toEqual({ hint: 0, guessesBefore: 0 });
    });
  });

  it("moves to the next round", async () => {
    const fetchMock = fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);

    await solveTripoint(user);
    await user.click(await screen.findByRole("button", { name: /Next round/ }));

    expect(await screen.findByText(RIVER_PROMPT)).toBeInTheDocument();
    expect(roundGets(fetchMock, 1).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: "Round 2: current" })).toBeInTheDocument();
  });

  it("names the round after its type when a mixed game moves to a round of another type", async () => {
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);
    expect(screen.getAllByText("Tripoints").length).toBeGreaterThan(0);

    await solveTripoint(user);
    await user.click(await screen.findByRole("button", { name: /Next round/ }));

    await screen.findByText(RIVER_PROMPT);
    expect(screen.getAllByText("River Shapes").length).toBeGreaterThan(0);
    expect(screen.queryAllByText("Tripoints")).toHaveLength(0);
  });

  it("prefetches the next round after the answer, so Next round needs no further fetch", async () => {
    const fetchMock = fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);
    expect(roundGets(fetchMock, 1)).toHaveLength(0);

    await solveTripoint(user);
    const next = await screen.findByRole("button", { name: /Next round/ });
    await waitFor(() => expect(roundGets(fetchMock, 1)).toHaveLength(1));
    await user.click(next);

    expect(await screen.findByText(RIVER_PROMPT)).toBeInTheDocument();
    expect(roundGets(fetchMock, 1)).toHaveLength(1);
  });

  it("prefetches the next round of a round that was already answered", async () => {
    const fetchMock = fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE", "TRIPOINT"], ["CORRECT", "UNANSWERED", "UNANSWERED"]);
    renderPage();
    await screen.findByText(RIVER_PROMPT);

    await waitFor(() => expect(roundGets(fetchMock, 1)).toHaveLength(1));
  });

  it("resumes at the first unanswered round after a reload", async () => {
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE", "TRIPOINT"], ["CORRECT", "UNANSWERED", "UNANSWERED"]);
    renderPage();
    expect(await screen.findByText(RIVER_PROMPT)).toBeInTheDocument();
  });

  it("opens a finished game on its results after a reload", async () => {
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"], ["CORRECT", "GAVE_UP"]);
    renderPage();

    expect(await screen.findByRole("heading", { level: 1, name: "Mixed" })).toBeInTheDocument();
    expect(screen.queryByText(TRIPOINT_PROMPT)).not.toBeInTheDocument();
  });

  it("jumps to a round with the progress dots", async () => {
    const fetchMock = fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE", "TRIPOINT"], ["CORRECT", "GAVE_UP", "UNANSWERED"]);
    renderPage();
    await screen.findByText(TRIPOINT_PROMPT);

    await userEvent.setup().click(screen.getByRole("button", { name: "Round 2: gave up, 0 points" }));

    expect(await screen.findByText(RIVER_PROMPT)).toBeInTheDocument();
    expect(roundGets(fetchMock, 1).length).toBeGreaterThanOrEqual(1);
  });
});

describe("GameRoundPage results", () => {
  it("shows the summary after the last round and can return to a round from it", async () => {
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"], ["CORRECT", "GAVE_UP"]);
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "Mixed" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Belgium/ }));

    expect(await screen.findByText(TRIPOINT_PROMPT)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: "Mixed" })).not.toBeInTheDocument();
  });

  it("returns to the results from a round with See results", async () => {
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"], ["CORRECT", "GAVE_UP"]);
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("heading", { level: 1, name: "Mixed" });

    await user.click(screen.getByRole("button", { name: /Belgium/ }));
    await screen.findByText(TRIPOINT_PROMPT);
    await user.click(screen.getByRole("button", { name: "Round 2: gave up, 0 points" }));
    await screen.findByText(RIVER_PROMPT);
    await user.click(screen.getByRole("button", { name: "See results" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Mixed" })).toBeInTheDocument();
  });
});

describe("GameRoundPage invite", () => {
  it("shows the invite instead of round 1, and Start drops the query", async () => {
    router.query = { invite: "1" };
    fakeServer(["TRIPOINT", "TRIPOINT"]);
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole("heading", { name: "Challenge a friend" })).toBeInTheDocument();
    expect(screen.getByText(/Geoggernaut Tripoints challenge: 2 rounds/)).toBeInTheDocument();
    expect(screen.queryByText(TRIPOINT_PROMPT)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Start round 1" }));

    expect(router.replace).toHaveBeenCalledWith("/games/g1");
  });

  it("names no game type for a mixed game", async () => {
    router.query = { invite: "1" };
    fakeServer(["TRIPOINT", "RIVERS_BY_SHAPE"]);
    renderPage();

    expect(await screen.findByText(/set you a Geoggernaut challenge: 2 rounds/)).toBeInTheDocument();
  });

  it("is ignored once round 1 is answered", async () => {
    router.query = { invite: "1" };
    fakeServer(["TRIPOINT", "TRIPOINT"], ["CORRECT", "UNANSWERED"]);
    renderPage();

    // The page resumes at round 2.
    expect(await screen.findByText(TRIPOINT_PROMPT)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Challenge a friend" })).toBeNull();
  });
});

describe("GameRoundPage resume card entry", () => {
  const entry = { gameId: "g1", gameType: "TRIPOINT", roundCount: 2, round: 0, score: 0, expiresAt: Date.now() + 1e7 };
  const stored = () => JSON.parse(localStorage.getItem("gg-in-progress") ?? "[]");

  it("moves the entry on to the first unanswered round and the score", async () => {
    startInProgress(entry);
    fakeServer(["TRIPOINT", "TRIPOINT"], ["CORRECT", "UNANSWERED"]);
    renderPage();

    await waitFor(() => expect(stored()[0].round).toBe(1));
    expect(stored()[0].score).toBeGreaterThan(0);
  });

  it("removes the entry of a finished game", async () => {
    startInProgress({ ...entry, roundCount: 1 });
    fakeServer(["TRIPOINT"], ["CORRECT"]);
    renderPage();

    await waitFor(() => expect(stored()).toEqual([]));
  });

  it("removes the entry of a game the server no longer has", async () => {
    startInProgress(entry);
    mockFetch([{ url: /\/rounds\/0$/, status: 404, body: {} }]);
    renderPage();

    await waitFor(() => expect(stored()).toEqual([]));
  });

  it("never adds an entry", async () => {
    fakeServer(["TRIPOINT", "TRIPOINT"], ["CORRECT", "UNANSWERED"]);
    renderPage();

    await screen.findByText("Free play");
    expect(localStorage.getItem("gg-in-progress")).toBeNull();
  });

  it.each(["daily", "intro"])("leaves the entry of a %s game alone", async (kind) => {
    startInProgress(entry);
    const fetchMock = fakeServer(["TRIPOINT", "TRIPOINT"], ["CORRECT", "UNANSWERED"]);
    render(
      <QueryClientProvider client={client}>
        <GameRoundPage
          gameId="g1"
          {...(kind === "daily" ? { daily: { date: "2026-12-14" } as never } : { intro: true })}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(callsTo(fetchMock).length).toBeGreaterThan(0));
    expect(stored()[0].round).toBe(0);
  });
});
