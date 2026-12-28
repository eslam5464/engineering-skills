#!/usr/bin/env node
// Keeps the shared rules in one marked section of a project's AGENTS.md, and makes
// CLAUDE.md point to that file.
//
// Usage: node rules.mjs show|write [project folder]
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const START = /^<!-- engineering-skills:start ([0-9a-f]{8})\b.*-->$/m;
const END = "<!-- engineering-skills:end -->";
export const IMPORT_LINE = "@AGENTS.md";

const withoutReturns = (text) => text.replaceAll("\r\n", "\n");

function hash(text) {
  return createHash("sha256").update(withoutReturns(text).trim()).digest("hex").slice(0, 8);
}

/**
 * Writes the shared rules for the skills that a project uses.
 *
 * @param {{ skills: string[], isProject: boolean }} setup `skills` names the installed
 *   skills. `isProject` tells whether they live in the project.
 */
export function sharedRules({ skills, isProject }) {
  const has = (name) => skills.includes(name);
  const rules = [
    `Use the \`plan-task\` skill before building or changing a feature, and the
  \`review-task\` skill before a commit or pull request.`,
    has("caveman") &&
      `At the start of every session, load the \`caveman\` skill at level \`full\`. Use it
  for chat only. Questions, plans, reports, code, docs, commits and warnings stay in
  normal English.`,
    `When you need decisions, ask at most 3 related questions per round, each with a
  recommended answer. Never list every question at once.${has("grilling") ? " This also applies while\n  following the `grilling` skill." : ""}`,
    `Before creating a branch or worktree, or committing, follow \`references/git.md\` in the
  \`engineering-standards\` skill. Name branches like \`feat/held-carts\`. Never credit an
  AI tool in a commit, pull request or branch name.`,
    isProject &&
      `Skills live only in \`.agents/skills\`. \`.claude/skills\` is a link that each computer
  makes for Claude Code: \`node .agents/skills/setup-project/scripts/link.mjs\`. Never
  commit it, and never add a skill anywhere else.`,
    "Never install a skill without asking first.",
  ];
  return `## How agents work here\n\n${rules.filter(Boolean).map((rule) => `- ${rule}`).join("\n")}`;
}

/**
 * Finds the marked section.
 *
 * @returns {{ body: string, offered: string, isEdited: boolean, start: number, end: number } | null}
 *   `offered` is the hash of the shared rules that the user last saw. `isEdited` tells
 *   whether the text differs from them. Null when there is no section.
 * @throws {Error} The section has no end, so its text cannot be told from the rest.
 */
export function findSection(text) {
  const match = START.exec(withoutReturns(text));
  if (match === null) return null;
  const clean = withoutReturns(text);
  const bodyStart = match.index + match[0].length;
  const bodyEnd = clean.indexOf(END, bodyStart);
  if (bodyEnd === -1) throw new Error(`AGENTS.md has "engineering-skills:start" but not "${END}". Add that line after the shared rules.`);
  const body = clean.slice(bodyStart, bodyEnd).trim();
  return { body, offered: match[1], isEdited: hash(body) !== match[1], start: match.index, end: bodyEnd + END.length };
}

/** Tells whether the user has not seen these rules yet. */
export function areNew(section, rules) {
  return section === null || section.offered !== hash(rules);
}

/**
 * Puts the section into the text: in its old place, or at the end. Keeps line endings.
 *
 * @param {string} text All of AGENTS.md.
 * @param {string} body What the section will say.
 * @param {string} rules The shared rules that the user just saw. They differ from `body`
 *   when the user kept an edited version, and are then not offered again.
 */
export function withSection(text, body, rules = body) {
  const section = `<!-- engineering-skills:start ${hash(rules)} You may edit this. An update asks before it changes it. -->\n${body}\n${END}`;
  const clean = withoutReturns(text);
  const found = findSection(clean);
  const result =
    found === null
      ? `${clean.trimEnd()}${clean.trim() === "" ? "" : "\n\n"}${section}\n`
      : clean.slice(0, found.start) + section + clean.slice(found.end);
  return text.includes("\r\n") ? result.replaceAll("\n", "\r\n") : result;
}

/**
 * Tells what CLAUDE.md does in this project.
 *
 * @returns {"missing" | "imports" | "separate"} "separate" when it has text but does not
 *   load AGENTS.md. Claude Code then never sees the rules there.
 */
export function claudeFile(root) {
  const [claude, agents] = [join(root, "CLAUDE.md"), join(root, "AGENTS.md")];
  if (!existsSync(claude)) return "missing";
  if (existsSync(agents) && realpathSync(claude) === realpathSync(agents)) return "imports";
  const text = readFileSync(claude, "utf8").trim();
  // Git on Windows writes a committed link as a text file that holds only the target.
  if (text === "" || text === "AGENTS.md") return "missing";
  return /^@(\.\/)?AGENTS\.md\s*$/m.test(text) ? "imports" : "separate";
}

/** Reads AGENTS.md, or gives an empty text when there is none. */
export function readAgents(root) {
  const path = join(root, "AGENTS.md");
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/**
 * Writes the shared rules, and makes CLAUDE.md load them. Every other line stays.
 *
 * @param {string} root The project.
 * @param {string} body What the section will say.
 * @param {{ rules?: string, usesClaude?: boolean, addImport?: boolean }} options `rules` is
 *   as in `withSection`. Without `usesClaude`, CLAUDE.md is left alone. `addImport` also
 *   puts the import line on top of a CLAUDE.md that has its own text.
 */
export function writeRules(root, body, { rules = body, usesClaude = true, addImport = false } = {}) {
  const agents = readAgents(root);
  const heading = agents.trim() === "" ? "# Project rules\n" : agents;
  writeFileSync(join(root, "AGENTS.md"), withSection(heading, body, rules));

  if (!usesClaude) return;
  const claude = join(root, "CLAUDE.md");
  const kind = claudeFile(root);
  if (kind === "missing") writeFileSync(claude, `${IMPORT_LINE}\n`);
  if (kind === "separate" && addImport) {
    const text = readFileSync(claude, "utf8");
    const newline = text.includes("\r\n") ? "\r\n" : "\n";
    writeFileSync(claude, `${IMPORT_LINE}${newline}${newline}${text}`);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [action, folder = "."] = process.argv.slice(2);
  const root = resolve(folder);
  const isIn = (place, name) => existsSync(join(place, ".agents", "skills", name));
  const skills = ["caveman", "grilling"].filter((name) => isIn(root, name) || isIn(homedir(), name));
  const body = sharedRules({ skills, isProject: isIn(root, "setup-project") });
  if (action === "write") {
    if (findSection(readAgents(root))?.isEdited) {
      console.error("The shared rules in AGENTS.md were edited. Nothing was written. Merge them by hand.");
      process.exitCode = 1;
    } else {
      writeRules(root, body);
      console.log("Wrote the shared rules to AGENTS.md.");
      if (claudeFile(root) === "separate") console.log(`CLAUDE.md does not load them. It needs the line ${IMPORT_LINE}.`);
    }
  } else if (action === "show") console.log(body);
  else {
    console.error("Usage: node rules.mjs show|write [project folder]");
    process.exitCode = 1;
  }
}
