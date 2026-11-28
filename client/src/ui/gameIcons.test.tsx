import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MENU_OPTIONS } from "../games/registry";
import { LandBordersIcon, TripointIcon } from "./gameIcons";

describe("game icons", () => {
  it("take the size, title and extra props like the other icons", () => {
    const { container } = render(<TripointIcon size={24} title="Tripoints" aria-hidden="true" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("width")).toBe("24");
    expect(svg.getAttribute("height")).toBe("24");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.querySelector("title")?.textContent).toBe("Tripoints");
  });

  it("draw in the current colour, dashed where the design is", () => {
    const { container } = render(<LandBordersIcon />);
    const [border, dot] = container.querySelectorAll("path");
    expect(border.getAttribute("stroke")).toBe("currentColor");
    expect(border.getAttribute("stroke-dasharray")).toBe("5 3.5 0.01 3.5");
    expect(dot.getAttribute("fill")).toBe("currentColor");
  });

  it("give every game its own icon", () => {
    const icons = MENU_OPTIONS.map((option) => option.Icon);
    expect(new Set(icons).size).toBe(icons.length);
  });
});
