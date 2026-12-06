import { act, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localDateString } from "../api/daily";
import { markDailyPlayed, resetDailyPlayedForTests } from "../daily/dailyPlayed";
import { resetDailyStorageForTests, writeDaily } from "../daily/dailyStorage";
import type { DailyEntry, DailyResult } from "../daily/dailyStorage";
import { callsTo, mockFetch } from "../test/fetchMock";
import { makeDailyChallenge, makeDailyScore } from "../test/fixtures";
import { renderWithClient } from "../test/render";
import DailyCard from "./DailyCard";

const URL = () => `http://localhost:8080/api/daily-challenges/${localDateString()}`;
const TEXT = "Five different geography puzzles, the same for everyone today.";
const TYPES = ["TRIPOINT", "LAKES_BY_SHAPE", "RIVERS_BY_SHAPE", "BORDERS_BY_SHAPE", "COUNTRIES_BY_CITIES"];

beforeEach(() => {
  resetDailyPlayedForTests();
  resetDailyStorageForTests();
});

afterEach(() => {
  vi.useRealTimers();
});

const previewCalls = (fetchMock: ReturnType<typeof mockFetch>) =>
  callsTo(fetchMock).filter((c) => c.url.includes("/api/daily-challenges/"));

describe("DailyCard preview", () => {
  it("sends no request and shows no list to someone who never played", async () => {
    const fetchMock = mockFetch([]);
    renderWithClient(<DailyCard />);

    expect(await screen.findByText(TEXT)).toBeInTheDocument();
    expect(previewCalls(fetchMock)).toHaveLength(0);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("lists today's games by name for a returning player", async () => {
    markDailyPlayed();
    mockFetch([{ url: URL(), body: makeDailyChallenge({ gameTypes: TYPES }) }]);
    renderWithClient(<DailyCard />);

    const list = await screen.findByRole("list", { name: "Today's games" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    expect(within(list).getAllByRole("img")).toHaveLength(5);
    expect(within(list).getAllByRole("img")[0]).toHaveAccessibleName("Tripoints");
    expect(screen.getByText(TEXT)).toBeInTheDocument();
  });

  it.each([
    ["a 404", { url: URL(), status: 404, body: {} }],
    ["a 500", { url: URL(), status: 500, body: {} }],
    ["a network error", { url: URL(), networkError: true }],
  ])("shows no list after %s", async (_name, route) => {
    markDailyPlayed();
    const fetchMock = mockFetch([route]);
    renderWithClient(<DailyCard />);

    await vi.waitFor(() => expect(previewCalls(fetchMock)).toHaveLength(1));
    await act(async () => {});
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText(TEXT)).toBeInTheDocument();
  });

  it("gives up on a request that never answers after 4 seconds", async () => {
    markDailyPlayed();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("timeout", "TimeoutError")));
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderWithClient(<DailyCard />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(4500);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText(TEXT)).toBeInTheDocument();
  });

  it("shows no list when a type is unknown", async () => {
    markDailyPlayed();
    const fetchMock = mockFetch([
      { url: URL(), body: makeDailyChallenge({ gameTypes: [...TYPES.slice(0, 4), "FUTURE_GAME"] }) },
    ]);
    renderWithClient(<DailyCard />);

    await vi.waitFor(() => expect(previewCalls(fetchMock)).toHaveLength(1));
    await act(async () => {});
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText(TEXT)).toBeInTheDocument();
  });
});

describe("DailyCard states", () => {
  const entry = (result?: DailyResult): DailyEntry => ({
    v: 1,
    date: localDateString(),
    number: 2,
    gameId: "g1",
    difficulty: "NORMAL",
    result,
  });
  const played: DailyResult = {
    score: 91,
    maxScore: 100,
    rounds: ["full", "full", "good", "full", "good"],
    points: [20, 20, 13, 20, 18],
  };
  const scoreUrl = () => `http://localhost:8080/api/daily-scores/${localDateString()}?difficulty=NORMAL`;
  const challengeRoute = () => ({ url: URL(), body: makeDailyChallenge({ gameTypes: TYPES }) });
  const scoreRoute = (players: number) => ({
    url: scoreUrl(),
    body: makeDailyScore({ date: localDateString(), players, averageScore: 50, maxScore: 100 }),
  });

  it("offers to play, with the time left, before today's is started", () => {
    mockFetch([]);
    renderWithClient(<DailyCard />);

    expect(screen.getByRole("link", { name: "Play the daily" })).toHaveAttribute("href", "/daily");
    expect(screen.getByText(/^Ends in \d+:\d\d:\d\d$/)).toBeInTheDocument();
  });

  it("offers to continue a game started today", () => {
    mockFetch([challengeRoute()]);
    writeDaily(entry());
    renderWithClient(<DailyCard />);

    expect(screen.getByRole("link", { name: "Continue the daily" })).toHaveAttribute("href", "/daily");
  });

  it("shows the score, each puzzle's points and the way to the answers once finished", async () => {
    mockFetch([challengeRoute(), scoreRoute(20)]);
    writeDaily(entry(played));
    renderWithClient(<DailyCard />);

    const score = screen.getByRole("region", { name: "Your score" });
    expect(score).toHaveTextContent("91");
    expect(score).toHaveTextContent("out of 100");
    const list = await screen.findByRole("list", { name: "Points per puzzle" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["20", "20", "13", "20", "18"]);
    expect(await screen.findByText(/^Top \d+%$/)).toBeInTheDocument();
    expect(screen.getByText(/^Next daily in/)).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("See your answers");
    expect(links[0]).toHaveAttribute("href", "/daily");
    expect(screen.queryByText(/Done:/)).toBeNull();
  });

  it("shows no standing until enough have played", async () => {
    const fetchMock = mockFetch([challengeRoute(), scoreRoute(1)]);
    writeDaily(entry(played));
    renderWithClient(<DailyCard />);

    await vi.waitFor(() => expect(callsTo(fetchMock)).toHaveLength(2));
    await act(async () => {});
    expect(screen.queryByText(/Top \d+%/)).toBeNull();
  });

  it("shows icons without numbers for a result with no points", async () => {
    mockFetch([challengeRoute(), scoreRoute(1)]);
    writeDaily(entry({ ...played, points: undefined }));
    renderWithClient(<DailyCard />);

    const list = await screen.findByRole("list", { name: "Today's games" });
    expect(within(list).getAllByRole("img")).toHaveLength(5);
    expect(list.textContent).toBe("");
  });
});
