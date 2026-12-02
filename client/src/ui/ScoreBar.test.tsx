import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScoreBar } from "./ScoreBar";

function fill(container: HTMLElement): string {
  return container.querySelector<HTMLElement>(".gg-score-bar__fill")!.style.getPropertyValue("--gg-score-fill");
}

describe("ScoreBar", () => {
  it.each([
    [20, "100%", "20 of 20 points"],
    [15, "75%", "15 of 20 points"],
    [0, "0%", "0 of 20 points"],
  ])("fills %i points to %s", (points, width, label) => {
    const { container } = render(<ScoreBar points={points} />);

    expect(fill(container)).toBe(width);
    expect(screen.getByRole("img", { name: label })).toBeInTheDocument();
  });

  it("marks only a full round", () => {
    const { rerender } = render(<ScoreBar points={20} />);
    expect(screen.getByRole("img")).toHaveAttribute("data-full", "true");

    rerender(<ScoreBar points={19} />);
    expect(screen.getByRole("img")).not.toHaveAttribute("data-full");
  });

  it("keeps an impossible count inside the track", () => {
    const { container } = render(<ScoreBar points={25} />);

    expect(fill(container)).toBe("100%");
  });

  it("flags the bar to animate only when asked", () => {
    const { rerender } = render(<ScoreBar points={10} />);
    expect(screen.getByRole("img")).not.toHaveAttribute("data-animate");

    rerender(<ScoreBar points={10} animate />);
    expect(screen.getByRole("img")).toHaveAttribute("data-animate", "true");
  });
});
