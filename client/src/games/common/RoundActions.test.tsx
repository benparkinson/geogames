import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HintConfig } from "./hints";
import RoundActions from "./RoundActions";

const hints: HintConfig = { description: "Shows a clue" };

function renderActions(overrides: Partial<React.ComponentProps<typeof RoundActions>> = {}) {
  const props: React.ComponentProps<typeof RoundActions> = {
    hints,
    hintCount: 2,
    hintsUsed: 0,
    onHint: vi.fn(),
    onGiveUp: vi.fn(),
    ...overrides,
  };
  const view = render(<RoundActions {...props} />);
  return { ...view, props };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("RoundActions reveal", () => {
  it("needs two clicks to reveal the answer", async () => {
    const user = userEvent.setup();
    const { props } = renderActions();

    await user.click(screen.getByRole("button", { name: /^Give up$/ }));
    expect(props.onGiveUp).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Tap again to give up/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Tap again to give up/ }));
    expect(props.onGiveUp).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /^Give up$/ })).toBeInTheDocument();
  });

  it("keeps both labels in the button, so asking for the second tap doesn't change its width", async () => {
    // The longer "Tap again" label used to widen the button, wrap it onto a new line of the actions row and push it out
    // of the panel's scrolled view on a narrow phone: the button seemed to vanish on the first tap.
    const user = userEvent.setup();
    renderActions();
    const reveal = screen.getByRole("button", { name: /^Give up$/ });
    const labels = () => Array.from(reveal.querySelectorAll(".round-actions__tap-label > span"));

    expect(labels().map((label) => label.textContent)).toEqual(["Give up", "Tap again to give up"]);
    expect(labels().map((label) => label.getAttribute("aria-hidden"))).toEqual([null, "true"]);

    await user.click(reveal);

    expect(screen.getByRole("button", { name: /Tap again to give up/ })).toBe(reveal);
    expect(labels().map((label) => label.getAttribute("aria-hidden"))).toEqual(["true", null]);
  });

  it("goes back to the first state after three seconds", () => {
    // Testing Library only detects Jest's fake timers, so user-event would hang here: use fireEvent.
    vi.useFakeTimers();
    const { props } = renderActions();

    fireEvent.click(screen.getByRole("button", { name: /^Give up$/ }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByRole("button", { name: /^Give up$/ })).toBeInTheDocument();
    expect(props.onGiveUp).not.toHaveBeenCalled();
  });

  it("cleans up its timer when unmounted while waiting", () => {
    vi.useFakeTimers();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = renderActions();

    fireEvent.click(screen.getByRole("button", { name: /^Give up$/ }));
    unmount();

    expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe("RoundActions hints", () => {
  it("needs two clicks to use a hint", async () => {
    const user = userEvent.setup();
    const { props } = renderActions({ hintsUsed: 0, hintCount: 2 });

    await user.click(screen.getByRole("button", { name: "Use a hint (−2)" }));
    expect(props.onHint).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Tap again to spend a hint" }));
    expect(props.onHint).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Use a hint (−2)" })).toBeInTheDocument();
  });

  it("forgets the first tap on the hint button after three seconds", () => {
    vi.useFakeTimers();
    const { props } = renderActions();

    fireEvent.click(screen.getByRole("button", { name: "Use a hint (−2)" }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Use a hint (−2)" }));

    expect(props.onHint).not.toHaveBeenCalled();
  });

  it("shows the hint button with its cost while hints are left", () => {
    renderActions({ hintsUsed: 2, hintCount: 3 });

    expect(screen.getByRole("button", { name: "Use a hint (−2)" })).toBeEnabled();
  });

  it("disables the hint button when none are left", () => {
    renderActions({ hintsUsed: 2, hintCount: 2 });

    expect(screen.getByRole("button", { name: "No hints left" })).toBeDisabled();
    expect(screen.queryByText(/−2/)).not.toBeInTheDocument();
  });

  it("puts what the next hint shows in the button's title", () => {
    const { rerender, props } = renderActions({ hintsUsed: 0, hintCount: 3 });
    expect(screen.getByTitle("Shows a clue")).toBeInTheDocument();

    rerender(<RoundActions {...props} hintsUsed={2} />);
    expect(screen.getByTitle("Shows a clue")).toBeInTheDocument();
    rerender(<RoundActions {...props} hintsUsed={3} />);
    expect(screen.getByTitle("No hints left")).toBeInTheDocument();
  });
});
