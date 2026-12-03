import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("is named by its label, which toggles it", async () => {
    const onChange = vi.fn();
    render(<Checkbox label="Challenge a friend" checked={false} onChange={onChange} />);

    expect(screen.getByRole("checkbox", { name: "Challenge a friend" })).not.toBeChecked();
    await userEvent.click(screen.getByText("Challenge a friend"));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("can be disabled", async () => {
    const onChange = vi.fn();
    render(<Checkbox label="Challenge a friend" checked onChange={onChange} disabled />);

    await userEvent.click(screen.getByRole("checkbox"));

    expect(onChange).not.toHaveBeenCalled();
  });
});
