import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HowItWorks from "./HowItWorks";

describe("HowItWorks", () => {
  it("gives the numbers for 3 hints and 5 lives", () => {
    render(<HowItWorks heading="How City Map works" />);

    expect(screen.getByRole("heading", { name: "How City Map works" })).toBeInTheDocument();
    expect(screen.getByText(/A correct answer scores/)).toHaveTextContent("A correct answer scores 9,");
    const rows = within(screen.getByRole("list", { name: "What earns bonus points" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual(["Each hint you don't use+2", "Each life you have left+1"]);
  });
});
