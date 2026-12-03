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
    <ChallengeInvite gameId="g1" gameTitle="City Map" roundCount={3} difficulty="EASY" onStart={onStart} />,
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

  it("still lets the player start when no link could be made", async () => {
    mockFetch([{ method: "POST", url: CREATE, status: 500, body: {} }]);
    const onStart = renderInvite();

    expect(await screen.findByText("Couldn't make a challenge link")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copy challenge link" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Start round 1" }));

    expect(onStart).toHaveBeenCalledOnce();
  });
});
