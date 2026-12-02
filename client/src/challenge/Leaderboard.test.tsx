import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Leaderboard from "./Leaderboard";

const entries = [
  { rank: 1, score: 320, initials: "ABC", you: false },
  { rank: 2, score: 300, initials: null, you: false },
];

const rows = () => within(screen.getByRole("list", { name: "Leaderboard" })).getAllByRole("listitem");

describe("Leaderboard", () => {
  it("lists rank, initials or Anonymous, and score in order", () => {
    render(<Leaderboard entries={entries} />);

    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent("1 ABC 320");
    expect(rows()[1]).toHaveTextContent("2 Anonymous 300");
    expect(rows().some((r) => r.hasAttribute("data-you"))).toBe(false);
  });

  it("shows the player's lower row last, after a gap, and marks it", () => {
    render(<Leaderboard entries={entries} yours={{ rank: 6, score: 120, initials: null, you: true }} />);

    const last = rows()[2];
    expect(last).toHaveTextContent("6 Anonymous (you) 120");
    expect(last).toHaveAttribute("data-you");
    expect(last).toHaveAttribute("data-gap");
    expect(rows()[1]).not.toHaveAttribute("data-gap");
  });

  it("marks the player's row within the top, with no gap", () => {
    render(<Leaderboard entries={[entries[0], { ...entries[1], you: true }]} yours={null} />);

    expect(rows()[1]).toHaveAttribute("data-you");
    expect(rows()[1]).not.toHaveAttribute("data-gap");
  });

  it("counts the players, from the entry count when it is given", () => {
    const { rerender } = render(<Leaderboard entries={entries} />);
    expect(screen.getByText("2 players")).toBeInTheDocument();
    rerender(<Leaderboard entries={entries} entryCount={7} />);
    expect(screen.getByText("7 players")).toBeInTheDocument();
  });

  it("shows a missing initials as Anonymous, in its own style", () => {
    render(<Leaderboard entries={entries} />);
    expect(screen.getByText("Anonymous")).toHaveAttribute("data-anonymous");
  });

  it("labels the first row", () => {
    render(<Leaderboard entries={entries} topLabel="To beat" />);

    expect(rows()[0]).toHaveTextContent("To beat");
    expect(rows()[1]).not.toHaveTextContent("To beat");
  });
});
