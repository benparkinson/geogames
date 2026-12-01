import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { callsTo, mockFetch } from "../test/fetchMock";
import { makeChallengeCreationResponse, makeChallengeTableResponse, makeGameRounds } from "../test/fixtures";
import { renderWithClient } from "../test/render";
import { toRoundView } from "../api/games";
import ChallengeShare from "./ChallengeShare";
import { resetChallengeStorageForTests, saveChallengeScore } from "./challengeStorage";

const CREATE = "http://localhost:8080/api/games/g1/challenges";
const TABLE = "http://localhost:8080/api/games/g1/challenge-table";

afterEach(() => {
  resetChallengeStorageForTests();
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

function finishedRound() {
  const rounds = makeGameRounds([{ answerState: "CORRECT" }, { answerState: "GAVE_UP" }]);
  return toRoundView(rounds[0]);
}

describe("ChallengeShare", () => {
  it("makes one challenge, then copies the text with the link on the first click", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const fetchMock = mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) },
      { url: TABLE, body: makeChallengeTableResponse({ creator: true }) },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Challenge a friend" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Challenge a friend" }));

    expect(callsTo(fetchMock).filter((c) => c.url === CREATE)).toHaveLength(1);
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain("I just played a City Map game of Geoggernaut, can you beat my score?");
    expect(text).toContain("https://geoggernaut.com/challenge?id=abc");
    await waitFor(() => expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Pass it on" })).toBeNull();
  });

  it("gives a challenger a Share button that opens the two choices, both with the original link", async () => {
    // Set up first: userEvent.setup() would otherwise put its own clipboard over the mock.
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) },
      { url: TABLE, body: makeChallengeTableResponse() },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);
    await user.click(await screen.findByRole("button", { name: "Share" }));
    const sheet = screen.getByRole("dialog", { name: "Share your result" });
    await user.click(within(sheet).getByRole("button", { name: "Reply with your score" }));
    await user.click(within(sheet).getByRole("button", { name: "Pass it on" }));

    const [reply, passOn] = writeText.mock.calls.map((call) => call[0] as string);
    expect(reply).toContain("You beat me! I took your Geoggernaut City Map challenge.");
    expect(reply).toContain(", 6th of 6\n");
    expect(reply).toContain("https://geoggernaut.com/challenge?id=abc");
    expect(passOn).toContain("I'm 6th of 6 on this Geoggernaut City Map challenge with ");
    expect(passOn).toContain("can you beat me? The top score is 320 / ");
    expect(passOn).toContain("https://geoggernaut.com/challenge?id=abc");
    expect(screen.queryByRole("button", { name: "Challenge a friend" })).toBeNull();
  });

  it("says the challenger beat the score they were set, even when others have beaten it since", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    saveChallengeScore({ gameId: "g1", score: 1, maxScore: 500 });
    mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) },
      { url: TABLE, body: makeChallengeTableResponse() },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);
    await user.click(await screen.findByRole("button", { name: "Share" }));
    await user.click(screen.getByRole("button", { name: "Reply with your score" }));

    expect(writeText.mock.calls[0][0]).toContain("I beat you! I took your Geoggernaut City Map challenge.");
  });

  it("says the challenger tops the leaderboard when nobody else is on it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const yours = { rank: 1, score: 120, initials: null, you: true };
    mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) },
      { url: TABLE, body: makeChallengeTableResponse({ entries: [yours], entryCount: 1, yours }) },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);
    await user.click(await screen.findByRole("button", { name: "Share" }));
    await user.click(screen.getByRole("button", { name: "Pass it on" }));

    expect(writeText.mock.calls[0][0]).toContain("I topped the leaderboard on this Geoggernaut City Map challenge");
  });

  it("closes the sheet with its close button", async () => {
    const user = userEvent.setup();
    mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) },
      { url: TABLE, body: makeChallengeTableResponse() },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);
    await user.click(await screen.findByRole("button", { name: "Share" }));
    const sheet = screen.getByRole("dialog", { name: "Share your result" });
    await user.click(within(sheet).getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
  });

  it("keeps the single button when the table can't be loaded", async () => {
    mockFetch([
      { method: "POST", url: CREATE, body: makeChallengeCreationResponse() },
      { url: TABLE, status: 500, body: {} },
    ]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);

    await waitFor(() => expect(screen.getByRole("button", { name: "Challenge a friend" })).toBeEnabled());
  });

  it("is disabled while the challenge is being made", async () => {
    mockFetch([{ method: "POST", url: CREATE, body: () => new Promise(() => {}) }]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);

    expect(await screen.findByRole("button", { name: "Challenge a friend" })).toBeDisabled();
  });

  it("says so, with no button, when the challenge can't be made", async () => {
    mockFetch([{ method: "POST", url: CREATE, status: 500, body: {} }]);

    renderWithClient(<ChallengeShare gameId="g1" round={finishedRound()} gameTitle="City Map" />);

    expect(await screen.findByText("Couldn't make a challenge link")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
