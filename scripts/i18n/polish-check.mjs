#!/usr/bin/env node
/**
 * Checks that a branch changes Polish wording only.
 *
 *   node scripts/i18n/polish-check.mjs [base-ref]
 *
 * base-ref defaults to origin/main. Fails (exit 1) when the branch touches a
 * file outside the Polish allow-list, or edits a Polish JSON file in any way
 * other than rewording existing texts. Run by .github/workflows/polish-translation.yml
 * on pull requests; see docs/POLISH-TRANSLATION-WORKFLOW.md.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { comparePolishJson, isPolishPath } from "./polish-rules.mjs";

const base = process.argv[2] ?? "origin/main";
if (!/^[\w./-]+$/.test(base)) {
  console.error(`Refusing an unusual base ref: ${base}`);
  process.exit(2);
}
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const changed = git("diff", "--name-only", "--no-renames", `${base}...HEAD`).split("\n").filter(Boolean);
const problems = [];
for (const file of changed) {
  if (!isPolishPath(file)) {
    problems.push(`${file}: not a Polish translation file`);
    continue;
  }
  if (!file.endsWith(".json")) continue;
  let before;
  try {
    before = JSON.parse(git("show", `${base}:${file}`));
  } catch {
    problems.push(`${file}: new or unreadable in ${base}; only existing Polish files may be edited`);
    continue;
  }
  let after;
  try {
    after = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    problems.push(`${file}: not valid JSON (${error.message})`);
    continue;
  }
  problems.push(...comparePolishJson(before, after, file));
}

if (problems.length) {
  console.error(`Polish translation check failed (${problems.length}):`);
  for (const p of problems) console.error(`- ${p}`);
  process.exit(1);
}
console.log(`Polish translation check passed: ${changed.length} file(s) changed, Polish wording only.`);
