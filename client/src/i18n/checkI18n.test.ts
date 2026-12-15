import { describe, expect, it } from "vitest";
import { textProblems } from "../../scripts/check-i18n.mjs";

const lines = (source: string) => textProblems(source, "Sample.tsx").map((p) => p.line);

describe("check-i18n", () => {
  it("flags JSX text with a letter", () => {
    expect(lines(`export const A = () => <p>Hello</p>;`)).toEqual([1]);
    expect(lines(`export const A = () => (\n  <p>\n    <b>x</b> and more\n  </p>\n);`)).toEqual([3, 3]);
  });

  it("flags literal text in aria-label, title, alt and placeholder", () => {
    const source = [
      `const a = <button aria-label="Close" />;`,
      `const b = <img alt={"A map"} />;`,
      `const c = <input placeholder="Name" title={\`Name \${x}\`} />;`,
    ].join("\n");
    expect(lines(source)).toEqual([1, 2, 3, 3]);
  });

  it("accepts messages, symbols, numbers and expressions", () => {
    const source = [
      `const a = <p>{m.hello}</p>;`,
      `const b = <p>−1 · 20 /</p>;`,
      `const c = <button aria-label={m.close} title={label} alt="" />;`,
      `const d = <p>{\`\${n}\`}</p>;`,
    ].join("\n");
    expect(lines(source)).toEqual([]);
  });
});
