import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Ticket, { ticketDate } from "./Ticket";

describe("ticketDate", () => {
  it.each([
    [new Date(2026, 10, 22), "Sun 22 Nov 2026"],
    [new Date(2027, 0, 1), "Fri 1 Jan 2027"],
    [new Date(2026, 11, 31, 23, 59), "Thu 31 Dec 2026"],
  ])("formats %s as %s", (date, expected) => {
    expect(ticketDate(date)).toBe(expected);
  });
});

describe("Ticket", () => {
  it("shows the date in the strip", () => {
    render(<Ticket meta="Sun 22 Nov 2026">Body</Ticket>);

    expect(screen.getByText("Sun 22 Nov 2026")).toBeInTheDocument();
  });

  it("is only the strip and the body, with no footer bar and no date while it is unknown", () => {
    const { container } = render(<Ticket>Body</Ticket>);

    expect(container).toHaveTextContent(/^Daily challengeBody$/);
    expect(container.firstElementChild!.children).toHaveLength(2);
  });

  it.each([
    ["daily", "Daily challenge"],
    ["friend", "Friend challenge"],
  ] as const)("titles the %s variant %s", (variant, title) => {
    const { container } = render(<Ticket variant={variant}>Body</Ticket>);

    expect(container.firstElementChild).toHaveAttribute("data-variant", variant);
    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it("makes the strip the page's heading when asked", () => {
    render(<Ticket stripTag="h1">Body</Ticket>);

    expect(screen.getByRole("heading", { level: 1, name: "Daily challenge" })).toBeInTheDocument();
  });
});
