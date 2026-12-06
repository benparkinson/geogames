import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusLine } from "./StatusLine";

describe("StatusLine", () => {
  it("is plain text with a decorative icon: not focusable, no role and not announced", () => {
    const { container } = render(<StatusLine>Ends in 8:05:33</StatusLine>);

    const line = screen.getByText("Ends in 8:05:33").closest("p")!;
    expect(line).not.toHaveAttribute("tabindex");
    expect(line).not.toHaveAttribute("role");
    expect(line).not.toHaveAttribute("aria-live");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
