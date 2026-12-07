import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import IntroTip from "./IntroTip";
import { INTRO_TIPS } from "./introTips";

describe("IntroTip", () => {
  it("has a tip for each of the five intro rounds", () => {
    expect(INTRO_TIPS).toHaveLength(5);
  });

  it("shows the round's tip until Got it is pressed", async () => {
    const user = userEvent.setup();
    render(<IntroTip round={1} />);
    expect(screen.getByRole("note")).toHaveTextContent(INTRO_TIPS[1]);

    await user.click(screen.getByRole("button", { name: "Got it" }));

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("shows nothing for a round without a tip", () => {
    render(<IntroTip round={5} />);

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});
