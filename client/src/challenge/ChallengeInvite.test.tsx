import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockFetch } from "../test/fetchMock";
import { makeChallengeCreationResponse } from "../test/fixtures";
import { renderWithClient } from "../test/render";
import ChallengeInvite from "./ChallengeInvite";

const CREATE = "http://localhost:8080/api/games/g1/challenges";

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

function renderInvite(onStart = vi.fn()) {
  renderWithClient(
    <ChallengeInvite
      gameId="g1"
      gameType="COUNTRIES_BY_CITIES"
      gameTitle="City Map"
      roundCount={3}
      difficulty="EASY"
      onStart={onStart}
    />,
  );
  return onStart;
}

describe("ChallengeInvite", () => {
  it("copies the invitation with the challenge link", async () => {
    // Set up first: userEvent.setup() would otherwise put its own clipboard over the mock.
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    mockFetch([{ method: "POST", url: CREATE, body: makeChallengeCreationResponse({ id: "abc" }) }]);
    renderInvite();

    await waitFor(() => expect(screen.getByRole("button", { name: "Copy challenge link" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Copy challenge link" }));

    expect(writeText).toHaveBeenCalledWith(
      "I've set you a Geoggernaut City Map challenge: 3 rounds on Easy. Can you beat me?\n" +
        "https://geoggernaut.com/challenge?id=abc",
    );
  });

  it("looks like a friend challenge, with one primary button and the message to be sent", async () => {
    mockFetch([{ method: "POST", url: CREATE, body: makeChallengeCreationResponse() }]);
    renderInvite();

    expect(screen.getByText("City Map · 3 rounds").closest("[data-variant]")).toHaveAttribute("data-variant", "friend");
    expect(screen.queryByText("Daily challenge")).toBeNull();
    expect(screen.getByText(/Your friend gets the same three maps\./)).toBeInTheDocument();
    expect(screen.getByText(/set you a Geoggernaut City Map challenge/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "How City Map works" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to free play" })).toHaveAttribute("href", "/#free-play");
    expect(await screen.findByRole("button", { name: "Copy challenge link" })).not.toHaveClass("gg-btn--primary");
    const primaries = screen.getAllByRole("button").filter((b) => b.classList.contains("gg-btn--primary"));
    expect(primaries).toEqual([screen.getByRole("button", { name: "Start round 1" })]);
  });

  it("still lets the player start when no link could be made", async () => {
    mockFetch([{ method: "POST", url: CREATE, status: 500, body: {} }]);
    const onStart = renderInvite();

    expect(await screen.findByText("Couldn't make a challenge link")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy challenge link" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Start round 1" }));

    expect(onStart).toHaveBeenCalledOnce();
  });
});
