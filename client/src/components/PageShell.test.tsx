import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PageShell from "./PageShell";

describe("PageShell", () => {
  it("has the Settings button in the site header", () => {
    render(<PageShell>Content</PageShell>);

    expect(within(screen.getByRole("banner")).getByRole("button", { name: "Settings" })).toBeInTheDocument();
  });
});
