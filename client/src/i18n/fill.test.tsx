import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fill } from "./fill";

describe("fill", () => {
  it("puts nodes at the placeholders", () => {
    const { container } = render(
      <p>{fill("Scores {points} now, {link}!", { points: <b>20</b>, link: <a href="/x">go</a> })}</p>,
    );
    expect(container.innerHTML).toBe('<p>Scores <b>20</b> now, <a href="/x">go</a>!</p>');
  });

  it("leaves a placeholder with no value", () => {
    const { container } = render(<p>{fill("A {gap} here", {})}</p>);
    expect(container.textContent).toBe("A {gap} here");
  });
});
