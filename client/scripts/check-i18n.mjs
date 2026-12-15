// Stops new hard-coded text. Fails, naming file and line, when a .tsx file under src/ or pages/ has
//  - JSX text containing a letter, or
//  - a string literal (or a template without placeholders-only) in `aria-label`, `title`, `alt` or `placeholder`.
// Text belongs in src/i18n/messages/en.ts. Tests and src/i18n/ are skipped, and so are the files in ALLOWED_FILES.
//
// Run from client/: node scripts/check-i18n.mjs (also the end of `npm run lint`).
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// The privacy page's body stays English in every language.
const ALLOWED_FILES = ["src/components/PrivacyPage.tsx"];
const ATTRIBUTES = new Set(["aria-label", "title", "alt", "placeholder"]);
const LETTER = /\p{L}/u;

/** The hard-coded text in a .tsx file's source, as `{ line, problem }`. */
export function textProblems(text, fileName = "file.tsx") {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const problems = [];
  const report = (node, problem) => {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    problems.push({ line, problem });
  };
  const visit = (node) => {
    if (ts.isJsxText(node)) {
      const value = node.text.replace(/\s+/g, " ").trim();
      if (LETTER.test(value)) report(node, `JSX text "${value}": use useMessages()`);
    } else if (ts.isJsxAttribute(node) && ATTRIBUTES.has(node.name.getText(source)) && node.initializer) {
      const init = node.initializer;
      const literal = ts.isStringLiteral(init)
        ? init
        : ts.isJsxExpression(init) && init.expression && ts.isStringLiteralLike(init.expression)
          ? init.expression
          : null;
      if (literal && LETTER.test(literal.text)) {
        report(node, `${node.name.getText(source)}="${literal.text}": use useMessages()`);
      } else if (
        ts.isJsxExpression(init) &&
        init.expression &&
        ts.isTemplateExpression(init.expression) &&
        [init.expression.head, ...init.expression.templateSpans.map((span) => span.literal)].some((part) =>
          LETTER.test(part.text),
        )
      ) {
        report(node, `${node.name.getText(source)} template with text: use useMessages()`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return problems;
}

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return files(path);
    return entry.name.endsWith(".tsx") && !/\.test\.tsx$/.test(entry.name) ? [path] : [];
  });
}

function main() {
  const root = join(fileURLToPath(import.meta.url), "..", "..");
  const failures = [];
  for (const folder of ["src", "pages"]) {
    for (const path of files(join(root, folder))) {
      const name = relative(root, path).split(sep).join("/");
      if (name.startsWith("src/i18n/") || name.startsWith("src/test/") || ALLOWED_FILES.includes(name)) continue;
      for (const { line, problem } of textProblems(readFileSync(path, "utf8"), name)) {
        failures.push(`${name}:${line}: ${problem}`);
      }
    }
  }
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    console.error(`\n${failures.length} hard-coded text(s). Move them into src/i18n/messages/en.ts.`);
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
