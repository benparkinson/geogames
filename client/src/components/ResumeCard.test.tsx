import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetClockForTests } from "../daily/useNowSeconds";
import { resetInProgressStorageForTests, startInProgress } from "../games/common/inProgressStorage";
import ResumeCard from "./ResumeCard";

const NOW = new Date("2026-12-14T12:00:00Z").getTime();
const game = (gameId: string, extra = {}) => ({
  gameId,
  gameType: "TRIPOINT",
  round: 2,
  roundCount: 10,
  score: 24,
  expiresAt: NOW + 3600_000,
  ...extra,
});
const stored = () => JSON.parse(localStorage.getItem("gg-in-progress") ?? "[]");

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  localStorage.clear();
  resetInProgressStorageForTests();
});

afterEach(() => {
  resetClockForTests();
  vi.useRealTimers();
});

describe("ResumeCard", () => {
  it("renders nothing while pre-rendering, whatever is stored", () => {
    startInProgress(game("a"));

    expect(renderToString(<ResumeCard />)).toBe("");
  });

  it("renders nothing with no entries", () => {
    const { container } = render(<ResumeCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when every entry has expired", () => {
    startInProgress(game("a", { expiresAt: NOW + 1000 }));
    vi.setSystemTime(NOW + 5000);
    const { container } = render(<ResumeCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the newest game in full, and links to it", () => {
    startInProgress(game("a"));
    render(<ResumeCard />);

    expect(screen.getByRole("heading", { name: "Game in progress" })).toBeInTheDocument();
    expect(screen.getByText("Tripoints")).toBeInTheDocument();
    expect(screen.getByText("Round 3 of 10 · 24 points")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("href", "/games/a");
    expect(screen.queryByText("Also in progress")).not.toBeInTheDocument();
  });

  it("says '1 point' for a score of 1", () => {
    startInProgress(game("a", { score: 1 }));
    render(<ResumeCard />);

    expect(screen.getByText("Round 3 of 10 · 1 point")).toBeInTheDocument();
  });

  it("calls a mixed game Mixed", () => {
    startInProgress(game("a", { gameType: "RANDOM" }));
    render(<ResumeCard />);

    expect(screen.getByText("Mixed")).toBeInTheDocument();
  });

  it("lists older games as rows, and dismisses the right one", () => {
    startInProgress(game("a", { gameType: "LAKES_BY_SHAPE", round: 1, roundCount: 5 }));
    startInProgress(game("b", { gameType: "RANDOM" }));
    startInProgress(game("c"));
    render(<ResumeCard />);

    expect(screen.getByText("Also in progress")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lake Shapes · Round 2 of 5" })).toHaveAttribute("href", "/games/a");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss Lake Shapes game" }));
    expect(stored().map((e: { gameId: string }) => e.gameId)).toEqual(["b", "c"]);

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    act(() => {});
    expect(stored().map((e: { gameId: string }) => e.gameId)).toEqual(["b"]);
  });

  it("does not show a game type it has no title for", () => {
    startInProgress(game("a", { gameType: "NOT_A_GAME" }));
    const { container } = render(<ResumeCard />);

    expect(container).toBeEmptyDOMElement();
  });
});
