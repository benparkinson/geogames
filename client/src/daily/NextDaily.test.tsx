import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import NextDaily from "./NextDaily";
import { resetClockForTests } from "./useNowSeconds";

describe("NextDaily", () => {
  beforeEach(() => {
    resetClockForTests();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 5, 10, 23, 59, 58));
  });
  afterEach(() => {
    resetClockForTests();
    vi.useRealTimers();
  });

  it("counts down to midnight, then links to the new day", () => {
    render(<NextDaily date="2026-06-10" />);

    expect(document.querySelector("[data-countdown]")).toHaveTextContent("Next daily in 0:00:02");
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText(/Today's challenge is ready/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Play it" })).toHaveAttribute("href", "/daily");
  });
});
