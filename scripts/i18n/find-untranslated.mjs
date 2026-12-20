// Lists English text written directly in JSX or as a visible fallback that does
// not go through the translation helpers (tx, RichText, copy objects).
// Usage: node scripts/i18n/find-untranslated.mjs [--json]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = process.cwd();
const require = createRequire(path.join(root, "package.json"));
const ts = require("typescript");

const VISIBLE_ATTRS = new Set(["alt", "aria-label", "title", "placeholder", "label", "aria-description"]);
const words = (text) => /[A-Za-z]{3,}/.test(text) && !/^[\w./#?=&:-]+$/.test(text.trim());

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : walk(full);
    return /\.tsx$/.test(e.name) ? [full] : [];
  });
}

const findings = [];
for (const file of walk(path.join(root, "src"))) {
  const text = fs.readFileSync(file, "utf8");
  if (text.includes("i18n-exempt-file")) continue;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const add = (node, value, kind) => {
    const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
    const lineText = text.split("\n")[line - 1] ?? "";
    if (lineText.includes("i18n-exempt")) return;
    findings.push({ file: path.relative(root, file), line, kind, text: value.replace(/\s+/g, " ").trim().slice(0, 120) });
  };
  const visit = (node) => {
    if (ts.isJsxText(node) && words(node.text)) add(node, node.text, "jsx-text");
    else if (ts.isJsxAttribute(node) && node.initializer && ts.isStringLiteral(node.initializer)) {
      const name = node.name.getText(sf);
      if (VISIBLE_ATTRS.has(name) && words(node.initializer.text)) add(node, node.initializer.text, `attr:${name}`);
    } else if (ts.isJsxExpression(node) && node.expression && ts.isStringLiteral(node.expression) && words(node.expression.text)) {
      add(node, node.expression.text, "jsx-string");
    } else if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken &&
      (ts.isStringLiteral(node.right) || ts.isNoSubstitutionTemplateLiteral(node.right) || ts.isTemplateExpression(node.right)) &&
      words(node.right.getText(sf))
    ) {
      add(node.right, node.right.getText(sf), "fallback");
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(findings, null, 1));
} else {
  const byFile = new Map();
  for (const f of findings) byFile.set(f.file, [...(byFile.get(f.file) ?? []), f]);
  for (const [file, list] of [...byFile].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`${file} (${list.length})`);
    for (const f of list) console.log(`  ${f.line} ${f.kind}: ${f.text}`);
  }
  console.log(`\n${findings.length} findings in ${byFile.size} files`);
}
