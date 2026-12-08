import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callsTo, mockFetch } from "../test/fetchMock";
import { renderWithClient } from "../test/render";
import HomePage from "./HomePage";
import { MENU_OPTIONS } from "../games/registry";
import { localDateString } from "../api/daily";
import { DailyEntry, resetDailyStorageForTests, writeDaily } from "../daily/dailyStorage";
import { previousDay, resetDailyStreakForTests } from "../daily/dailyStreak";
import { resetClockForTests } from "../daily/useNowSeconds";

const router = vi.hoisted(() => ({ push: vi.fn(), query: {} }));
vi.mock("next/router", () => ({ useRouter: () => router }));

const HEALTH = "http://localhost:8080/health";

beforeEach(() => {
  router.push.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderHome() {
  return renderWithClient(<HomePage />);
}

const cards = () => within(screen.getByRole("group", { name: "Choose a game" }));
const card = (name: RegExp) => cards().getByRole("button", { name });
const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A row by its title and description, so "Merged Countries" doesn't also match "Merged Countries Trio". */
const titled = (option: { title: string; description: string }) =>
  new RegExp(`^${escaped(option.title)}\\s*${escaped(option.description)}`);
/** The game rows, before any is opened (an open row adds its start panel's buttons). */
const rows = () => cards().getAllByRole("button");
const startButton = () => screen.getByRole("button", { name: /Start game|Starting/ });

describe("HomePage on load", () => {
  it("wakes the server with a no-cors health request", () => {
    const fetchMock = mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();

    expect(fetchMock).toHaveBeenCalledWith(HEALTH, { mode: "no-cors" });
  });

  it("still renders when the health request fails", () => {
    mockFetch([{ url: HEALTH, networkError: true }]);
    renderHome();

    expect(screen.getByRole("heading", { name: "Geoggernaut", level: 1 })).toBeInTheDocument();
  });

  it("offers a new browser the intro round", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();

    expect(screen.getByRole("heading", { name: "New here?" })).toBeInTheDocument();
  });

  it("shows the site footer", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();

    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});

describe("HomePage choosing a game", () => {
  beforeEach(() => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
  });

  it("opens no game on load, and shows no start button", () => {
    renderHome();

    for (const row of rows()) {
      expect(row).toHaveAttribute("aria-expanded", "false");
      expect(row).not.toHaveAttribute("aria-controls");
    }
    expect(screen.queryByRole("button", { name: /Start game/ })).toBeNull();
  });

  it("shows the start panel with the chosen game once one is opened", async () => {
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/River Shapes/));
    const panel = screen.getByRole("complementary", { name: "Start a game" });
    expect(within(panel).getByText("River Shapes")).toBeInTheDocument();
    // The three round counts and the three difficulties.
    expect(within(panel).getAllByRole("radio")).toHaveLength(6);
    expect(within(panel).getByRole("button", { name: "Start game" })).toBeInTheDocument();

    await user.click(card(/Lake Shapes/));
    expect(
      within(screen.getByRole("complementary", { name: "Start a game" })).getByText("Lake Shapes"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Start game" })).toHaveLength(1);
  });

  it("shows the start panel directly under the opened row, which controls it", async () => {
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/River Shapes/));
    const panel = screen.getByRole("complementary", { name: "Start a game" });
    const row = card(/River Shapes/);
    expect(row.nextElementSibling).toContainElement(panel);
    expect(row.getAttribute("aria-controls")).toBe(row.nextElementSibling?.id);
  });

  it("closes the panel when the open row is pressed again", async () => {
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/River Shapes/));
    await user.click(card(/River Shapes/));

    expect(card(/River Shapes/)).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("complementary", { name: "Start a game" })).toBeNull();
  });

  it("shows the date and the heading on the daily ticket", () => {
    renderHome();

    const daily = screen.getByRole("region", { name: "Daily challenge" });
    expect(daily).toHaveTextContent("Today's five");
    expect(within(daily).getByRole("link", { name: "Play the daily" })).toBeInTheDocument();
  });

  it("keeps the start panel before the Ko-fi link in the tab order", async () => {
    renderHome();
    await userEvent.setup().click(card(/Tripoints/));

    const kofi = screen.getByRole("link", { name: /Buy me a coffee/ });
    expect(startButton().compareDocumentPosition(kofi) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("opens it safely in a new tab", () => {
    renderHome();

    const kofi = screen.getByRole("link", { name: /Buy me a coffee/ });
    expect(kofi).toHaveAttribute("href", "https://ko-fi.com/O3J02ABGOW");
    expect(kofi).toHaveAttribute("target", "_blank");
    expect(kofi.getAttribute("rel")).toContain("noopener");
  });

  it("opens one row at a time", async () => {
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/Tripoints/));
    await user.click(card(/River Shapes/));

    expect(card(/River Shapes/)).toHaveAttribute("aria-expanded", "true");
    expect(card(/Tripoints/)).toHaveAttribute("aria-expanded", "false");
  });

  it("moves the focus with the arrow keys across both sections, wrapping around, without opening a row", async () => {
    const user = userEvent.setup();
    renderHome();
    const [first, ...rest] = MENU_OPTIONS.map(titled);
    card(first).focus();

    const order = [...rest, first];
    for (const [i, name] of order.entries()) {
      await user.keyboard(i % 2 === 0 ? "{ArrowRight}" : "{ArrowDown}");
      expect(card(name)).toHaveFocus();
    }

    // Back round the end of the list, then up one.
    for (const name of rest.slice(-4).reverse()) {
      await user.keyboard("{ArrowLeft}");
      expect(card(name)).toHaveFocus();
    }

    await user.keyboard("{ArrowUp}");
    expect(card(rest[rest.length - 5])).toHaveFocus();
    expect(screen.queryByRole("complementary", { name: "Start a game" })).toBeNull();
  });

  it("opens the focused row with Enter", async () => {
    const user = userEvent.setup();
    renderHome();
    card(/Tripoints/).focus();

    await user.keyboard("{ArrowDown}{Enter}");

    expect(card(/City Map/)).toHaveAttribute("aria-expanded", "true");
  });

  it("puts the shape games in an extra difficult section", () => {
    renderHome();

    const extra = within(screen.getByRole("group", { name: "Extra difficult" }));
    expect(extra.getAllByRole("button").map((row) => row.textContent)).toEqual([
      expect.stringContaining("River Shapes"),
      expect.stringContaining("Lake Shapes"),
      expect.stringContaining("Border Shapes"),
      expect.stringContaining("Merged Countries Trio"),
    ]);
  });

  it("puts Mixed last, on its own and without a number", () => {
    renderHome();

    const rows = within(screen.getByRole("group", { name: "Choose a game" })).getAllByRole("button");
    expect(rows.at(-1)).toBe(card(/Mixed/));
    expect(card(/Mixed/).textContent).not.toMatch(/\d/);
    expect(card(/Border Shapes/).textContent).toMatch(/^11/);
    expect(within(screen.getByRole("group", { name: "Extra difficult" })).queryByText("Mixed")).toBeNull();
  });

  it("puts the extra difficult games under Free play and mentions challenging a friend", () => {
    renderHome();

    expect(screen.getByRole("heading", { level: 2, name: "Free play" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Extra difficult" })).toBeInTheDocument();
    expect(screen.getByText(/challenge a friend if you.re feeling competitive/)).toBeInTheDocument();
  });

  it("anchors the Free play section for the link after the daily", () => {
    renderHome();

    expect(document.getElementById("free-play")).toContainElement(
      screen.getByRole("heading", { level: 2, name: "Free play" }),
    );
  });

  it("can open an extra difficult game", async () => {
    renderHome();

    await userEvent.setup().click(card(/Lake Shapes/));

    expect(card(/Lake Shapes/)).toHaveAttribute("aria-expanded", "true");
    expect(card(/Tripoints/)).toHaveAttribute("aria-expanded", "false");
  });

  it("ignores other keys", async () => {
    const user = userEvent.setup();
    renderHome();
    card(/Tripoints/).focus();

    await user.keyboard("a");

    expect(card(/Tripoints/)).toHaveFocus();
    expect(screen.queryByRole("button", { name: /Start game/ })).toBeNull();
  });
});

describe("HomePage starting a game", () => {
  it("defaults to five rounds", async () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();
    await userEvent.setup().click(card(/Tripoints/));

    expect(screen.getByRole("radio", { name: "5" })).toBeChecked();
  });

  it("opens the new game on the invite only when Challenge a friend is ticked", async () => {
    mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: "http://localhost:8080/api/games", body: { id: "g1" } },
    ]);
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/Tripoints/));
    expect(screen.getByRole("checkbox", { name: "Challenge a friend" })).not.toBeChecked();
    expect(screen.queryByText("A shareable link will be created before the game")).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "Challenge a friend" }));
    expect(screen.getByText("A shareable link will be created before the game")).toBeInTheDocument();
    await user.click(startButton());

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/games/g1?invite=1"));
  });

  it("creates the chosen game with the chosen rounds and opens it", async () => {
    const fetchMock = mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: "http://localhost:8080/api/games", body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/Mixed/));
    await user.click(screen.getByRole("radio", { name: "10" }));
    await user.click(startButton());

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/games/0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d"));
    expect(callsTo(fetchMock).find((c) => c.method === "POST")!.body).toEqual({
      gameType: "RANDOM",
      numberOfRounds: 10,
      difficulty: "NORMAL",
      gameTypes: expect.any(Array),
    });
  });

  it("starts the chosen game with five rounds by default", async () => {
    const fetchMock = mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/Tripoints/));
    await user.click(startButton());

    await waitFor(() => expect(router.push).toHaveBeenCalled());
    expect(callsTo(fetchMock).find((c) => c.method === "POST")!.body).toEqual({
      gameType: "TRIPOINT",
      numberOfRounds: 5,
      difficulty: "NORMAL",
    });
  });

  it("disables the button and says it is starting while waiting", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => (url === HEALTH ? Promise.resolve({}) : new Promise(() => {}))),
    );
    renderHome();

    const user = userEvent.setup();
    await user.click(card(/Tripoints/));
    await user.click(startButton());

    expect(await screen.findByRole("button", { name: /Starting/ })).toBeDisabled();
  });

  it("explains a slow server after three seconds, and stops once the request ends", async () => {
    vi.useFakeTimers();
    let finish: (value: unknown) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => (url === HEALTH ? Promise.resolve({}) : new Promise((resolve) => (finish = resolve)))),
    );
    renderHome();
    // Testing Library only detects Jest's fake timers, so user-event would hang here: use fireEvent.
    fireEvent.click(card(/Tripoints/));
    fireEvent.click(startButton());
    const message = /Waking up the server/;

    // React Query delivers the pending state through a zero-delay timer, so flush that first.
    await act(async () => {
      vi.advanceTimersByTime(0);
    });
    expect(screen.getByRole("button", { name: /Starting/ })).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(2900);
    });
    expect(screen.queryByText(message)).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByText(message)).toBeInTheDocument();

    await act(async () => {
      finish({ ok: true, status: 200, json: async () => ({ id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" }) });
    });
    await vi.waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
  });

  it("shows an alert when the game could not be created", async () => {
    mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: /\/api\/games$/, status: 500, body: {} },
    ]);
    renderHome();

    const user = userEvent.setup();
    await user.click(card(/Tripoints/));
    await user.click(startButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't start a game. The server may be down. Try again.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("says when the server is busy or the network has started too many games", async () => {
    mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: /\/api\/games$/, status: 429, body: {} },
    ]);
    renderHome();

    const user = userEvent.setup();
    await user.click(card(/Tripoints/));
    await user.click(startButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Too many new games from your network. Wait a few minutes and try again.",
    );
  });
});

describe("HomePage difficulty", () => {
  it("has a control that chooses Easy, Normal or Hard and remembers it", async () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    const user = userEvent.setup();
    renderHome();
    await user.click(card(/Missing Country/));

    const group = screen.getByRole("group", { name: "Difficulty" });
    expect(within(group).getByRole("radio", { name: "Normal" })).toBeChecked();

    await user.click(within(group).getByRole("radio", { name: "Easy" }));
    expect(within(group).getByRole("radio", { name: "Easy" })).toBeChecked();
    expect(localStorage.getItem("gg-difficulty")).toBe("easy");
    expect(screen.getByText("The continent is shown and 3 wrong guesses cost nothing.")).toBeInTheDocument();

    await user.click(within(group).getByRole("radio", { name: "Hard" }));
    expect(localStorage.getItem("gg-difficulty")).toBe("hard");

    await user.click(within(group).getByRole("radio", { name: "Normal" }));
    expect(localStorage.getItem("gg-difficulty")).toBeNull();
  });

  it("shows the control for every game", async () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    const user = userEvent.setup();
    renderHome();
    expect(screen.queryByRole("group", { name: "Difficulty" })).toBeNull();

    for (const game of [/Tripoints/, /Mixed/, /River Shapes/, /Merged Countries Trio/]) {
      await user.click(card(game));
      expect(screen.getByRole("group", { name: "Difficulty" })).toBeInTheDocument();
    }
  });

  it("promises distance clues on Normal for Tripoints", async () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    const user = userEvent.setup();
    renderHome();

    await user.click(card(/Tripoints/));

    expect(screen.getByText("A distance and direction clue after each wrong guess.")).toBeInTheDocument();
    expect(screen.queryByText("Each wrong guess costs a point.")).not.toBeInTheDocument();
  });
});

describe("HomePage difficulty when starting", () => {
  async function startWith(stored: string | null, game: RegExp) {
    if (stored !== null) localStorage.setItem("gg-difficulty", stored);
    const fetchMock = mockFetch([
      { url: HEALTH, body: "ok" },
      { method: "POST", url: /\/api\/games$/, body: { id: "0b7c2a8e-4f1d-4c3a-9e5b-1d2f3a4b5c6d" } },
    ]);
    const user = userEvent.setup();
    renderHome();
    await user.click(card(game));
    await user.click(startButton());
    await waitFor(() => expect(router.push).toHaveBeenCalled());
    return callsTo(fetchMock).find((c) => c.method === "POST")!.body as { difficulty: string };
  }

  it("sends Hard for a game with clues", async () => {
    expect((await startWith("hard", /Missing Country/)).difficulty).toBe("HARD");
  });

  it("sends Hard for a Mixed game", async () => {
    expect((await startWith("hard", /Mixed/)).difficulty).toBe("HARD");
  });

  it("sends Hard for Tripoints", async () => {
    expect((await startWith("hard", /Tripoints/)).difficulty).toBe("HARD");
  });

  it("sends Easy for Tripoints", async () => {
    expect((await startWith("easy", /Tripoints/)).difficulty).toBe("EASY");
  });

  it("sends Easy for a game with clues", async () => {
    expect((await startWith("easy", /Missing Country/)).difficulty).toBe("EASY");
  });
});

describe("HomePage daily challenge card", () => {
  const entry = { v: 1 as const, date: localDateString(), number: 2, gameId: "g1", difficulty: "NORMAL" as const };

  beforeEach(() => {
    resetDailyStorageForTests();
    resetDailyStreakForTests();
  });

  const dailyCard = () => screen.getByRole("region", { name: "Daily challenge" });

  it("links to /daily, outside the game cards, without creating a game", () => {
    const fetchMock = mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();

    const link = within(dailyCard()).getByRole("link", { name: "Play the daily" });
    expect(link).toHaveAttribute("href", "/daily");
    expect(cards().queryByRole("link", { name: "Play the daily" })).toBeNull();
    expect(callsTo(fetchMock).filter((c) => c.method === "POST")).toEqual([]);
  });

  it("says Continue for a game started today", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    writeDaily(entry);
    renderHome();

    expect(within(dailyCard()).getByRole("link", { name: "Continue the daily" })).toBeInTheDocument();
  });

  it("shows the score once today's game is finished", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    writeDaily({
      ...entry,
      result: {
        score: 50,
        maxScore: 50,
        rounds: ["full", "full", "full", "full", "full"],
      },
    });
    renderHome();

    expect(within(dailyCard()).getByRole("region", { name: "Your score" })).toHaveTextContent("50out of 50");
  });

  it.each([
    ["today", 0],
    ["yesterday", 1],
  ])("shows a streak ending %s", (_, daysAgo) => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    const lastDate = daysAgo === 0 ? localDateString() : previousDay(localDateString());
    localStorage.setItem("gg-daily-streak", JSON.stringify({ v: 1, lastDate, count: 4 }));
    renderHome();

    const block = screen.getByRole("banner").querySelector("[data-streak]");
    expect(block).toHaveAttribute("data-streak", "4");
    expect(block).toHaveTextContent("4-day streak");
  });

  it("ends the header with the Settings cog, after the streak", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    localStorage.setItem("gg-daily-streak", JSON.stringify({ v: 1, lastDate: localDateString(), count: 4 }));
    renderHome();

    const banner = screen.getByRole("banner");
    const streak = banner.querySelector("[data-streak]")!;
    const cog = within(banner).getByRole("button", { name: "Settings" });
    expect(streak.compareDocumentPosition(cog) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows no streak that ended two days ago", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    const lastDate = previousDay(previousDay(localDateString()));
    localStorage.setItem("gg-daily-streak", JSON.stringify({ v: 1, lastDate, count: 4 }));
    renderHome();

    expect(screen.getByRole("banner").querySelector("[data-streak]")).toBeNull();
  });

  it("shows no streak when none is stored", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    renderHome();

    expect(screen.getByRole("banner").querySelector("[data-streak]")).toBeNull();
  });

  it("ignores a game from another day", () => {
    mockFetch([{ url: HEALTH, body: "ok" }]);
    writeDaily({ ...entry, date: "2020-01-01" });
    renderHome();

    expect(within(dailyCard()).getByRole("link", { name: "Play the daily" })).toBeInTheDocument();
  });
});

describe("HomePage daily countdown", () => {
  const finished: DailyEntry = {
    v: 1,
    date: localDateString(new Date(2026, 5, 10)),
    number: 2,
    gameId: "g1",
    difficulty: "NORMAL",
    result: {
      score: 50,
      maxScore: 50,
      rounds: ["full", "full", "full", "full", "full"],
    },
  };
  const dailyCard = () => screen.getByRole("region", { name: "Daily challenge" });
  const countdown = () => dailyCard().querySelector("[data-countdown]");

  beforeEach(() => {
    resetDailyStorageForTests();
    resetDailyStreakForTests();
    resetClockForTests();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 5, 10, 23, 0, 0));
    mockFetch([{ url: HEALTH, body: "ok" }]);
  });

  afterEach(() => {
    resetClockForTests();
  });

  it("counts down to the next daily once today's is finished", () => {
    writeDaily(finished);
    renderHome();

    expect(countdown()).toHaveTextContent("Next daily in 1:00:00");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(countdown()).toHaveTextContent("Next daily in 0:59:59");
  });

  it.each([
    ["there is no daily", undefined],
    ["the daily is unfinished", { ...finished, result: undefined }],
  ])("counts down to the end of the day when %s", (_, stored) => {
    if (stored) writeDaily(stored);
    renderHome();
    expect(countdown()).toHaveTextContent("Ends in 1:00:00");
  });

  it("rolls over at midnight to the new day's challenge", () => {
    writeDaily(finished);
    renderHome();
    expect(dailyCard()).toHaveTextContent("out of 50");

    act(() => {
      vi.advanceTimersByTime(3600 * 1000);
    });

    expect(dailyCard()).toHaveTextContent("How will you score?");
    expect(countdown()).toHaveTextContent("Ends in 24:00:00");
  });

  it("shows the streak in the header beside the countdown", () => {
    writeDaily(finished);
    localStorage.setItem("gg-daily-streak", JSON.stringify({ v: 1, lastDate: finished.date, count: 4 }));
    renderHome();

    expect(screen.getByRole("banner").querySelector("[data-streak]")).toHaveAttribute("data-streak", "4");
    expect(countdown()).toHaveTextContent("Next daily in 1:00:00");
  });
});
