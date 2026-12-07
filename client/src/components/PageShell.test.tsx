import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PageShell from "./PageShell";

describe("PageShell", () => {
  it("has the Settings button in the site header", () => {
    render(<PageShell>Content</PageShell>);

    expect(within(screen.getByRole("banner")).getByRole("button", { name: "Settings" })).toBeInTheDocument();
  });

  it("puts the Ko-fi link below the card, not in the header, with `kofi`", () => {
    render(<PageShell kofi>Content</PageShell>);

    const link = screen.getByRole("link", { name: /Buy me a coffee/ });
    expect(link).toHaveAttribute("href", "https://ko-fi.com/O3J02ABGOW");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("Content").compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(screen.getByRole("banner")).queryByRole("link", { name: /Buy me a coffee/ })).not.toBeInTheDocument();
  });

  it("has no Ko-fi link without `kofi`", () => {
    render(<PageShell>Content</PageShell>);

    expect(screen.queryByRole("link", { name: /Buy me a coffee/ })).not.toBeInTheDocument();
  });
});
