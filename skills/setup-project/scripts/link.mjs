#!/usr/bin/env node
// Lets Claude Code find the skills in .agents/skills, the only real copy, through
// links in .claude/skills. Links are made on each computer and stay out of Git.
//
// Usage: node link.mjs [project folder]
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const skillsIn = (root) => join(root, ".agents", "skills");
const claudeIn = (root) => join(root, ".claude", "skills");

function stats(path) {
  return lstatSync(path, { throwIfNoEntry: false });
}

function isFolder(path) {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

/**
 * Finds the folder that a path stands for.
 *
 * Git on Windows often writes a committed link as a small text file that holds the
 * target. That file is followed like a link.
 *
 * @returns {string | null} The real folder, or null when the path leads to none.
 */
export function realFolder(path) {
  if (isFolder(path)) return realpathSync(path);
  if (!stats(path)?.isFile()) return null;
  const target = resolve(dirname(path), readFileSync(path, "utf8").trim());
  return isFolder(target) ? realpathSync(target) : null;
}

/** Lists every file of a folder with its content, in a fixed order. */
function contents(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((file) => [relative(folder, file), readFileSync(file, "base64")]);
}

/** Tells whether two folders hold the same files. */
export function isSameContent(a, b) {
  return JSON.stringify(contents(a)) === JSON.stringify(contents(b));
}

/** Tells whether removing an entry of .claude/skills loses nothing. */
function isCovered(root, name, outdated) {
  const path = join(claudeIn(root), name);
  if (outdated.includes(name) && isFolder(join(skillsIn(root), name))) return true;
  const [real, shared] = [realFolder(path), realFolder(join(skillsIn(root), name))];
  // A link whose target is gone leads nowhere for anyone.
  if (real === null) return stats(path).isSymbolicLink();
  return shared !== null && (real === shared || isSameContent(real, shared));
}

/**
 * Looks at .claude/skills without changing it.
 *
 * @param {string} root The project, or the home folder.
 * @param {string[]} outdated Copies that an installer once put there. The ones in
 *   .agents/skills replace them.
 * @returns {{ isLinked: boolean, own: string[] }} `isLinked` when it already is the link.
 *   `own` names entries that exist only there, or differ from .agents/skills.
 */
export function inspectClaude(root, outdated = []) {
  const path = claudeIn(root);
  const found = stats(path);
  if (found === undefined) return { isLinked: false, own: [] };
  const real = realFolder(path);
  if (!found.isDirectory()) {
    const isOurs = real !== null && real === realFolder(skillsIn(root));
    if (isOurs) return { isLinked: found.isSymbolicLink(), own: [] };
    // A link to nowhere can go. Any other link or file is the user's.
    return { isLinked: false, own: real === null && found.isSymbolicLink() ? [] : ["."] };
  }
  return { isLinked: false, own: readdirSync(path).filter((name) => !isCovered(root, name, outdated)) };
}

/** Makes a link that needs no administrator rights on Windows. */
function makeLink(target, path) {
  // A junction needs a full path. Elsewhere a relative link survives moving the project.
  const from = process.platform === "win32" ? resolve(target) : relative(dirname(path), target);
  symlinkSync(from, path, "junction");
}

function removeEntry(path) {
  // Never remove a link recursively, because that could empty its target.
  if (stats(path).isDirectory()) rmSync(path, { recursive: true });
  else unlinkSync(path);
}

/**
 * Moves the user's own skills from .claude/skills to .agents/skills.
 *
 * @returns {string[]} Names that were moved. A name that .agents/skills already has, and
 *   anything that is not a real folder, stays where it is.
 */
export function moveOwnSkills(root, names) {
  return names.filter((name) => {
    const [from, to] = [join(claudeIn(root), name), join(skillsIn(root), name)];
    if (!stats(from)?.isDirectory() || stats(to) !== undefined) return false;
    renameSync(from, to);
    return true;
  });
}

/**
 * Connects Claude Code to .agents/skills.
 *
 * Uses one link for the whole folder when nothing would be lost. Otherwise the folder
 * stays, and each shared skill that it lacks gets a link of its own.
 *
 * @param {string} root The project, or the home folder.
 * @param {{ keepFolder?: boolean, outdated?: string[] }} options `keepFolder` always links
 *   one by one, for a folder that other tools fill too. `outdated` is as in `inspectClaude`.
 * @returns {{ kind: "linked" | "folder" | "each" | "blocked" | "nothing", own: string[] }}
 *   `own` names what is not in .agents/skills. "blocked" means that .claude/skills is a
 *   link or file of the user's.
 */
export function linkClaude(root, { keepFolder = false, outdated = [] } = {}) {
  if (!isFolder(skillsIn(root))) return { kind: "nothing", own: [] };
  const { isLinked, own } = inspectClaude(root, outdated);
  if (isLinked) return { kind: "linked", own };
  if (own.includes(".")) return { kind: "blocked", own: [] };

  const path = claudeIn(root);
  const found = stats(path);
  if (own.length === 0 && !keepFolder) {
    if (found?.isDirectory()) {
      for (const name of readdirSync(path)) removeEntry(join(path, name));
      rmdirSync(path);
    } else if (found !== undefined) unlinkSync(path);
    mkdirSync(dirname(path), { recursive: true });
    makeLink(skillsIn(root), path);
    return { kind: "folder", own };
  }

  if (found !== undefined && !found.isDirectory()) unlinkSync(path);
  mkdirSync(path, { recursive: true });
  for (const name of readdirSync(path)) {
    if (!own.includes(name)) removeEntry(join(path, name));
  }
  for (const name of readdirSync(skillsIn(root))) {
    if (isFolder(join(skillsIn(root), name)) && !own.includes(name)) makeLink(join(skillsIn(root), name), join(path, name));
  }
  return { kind: "each", own };
}

/** Removes links to skills that are gone, and the folder link when none are left. */
export function removeDeadLinks(root) {
  const path = claudeIn(root);
  const hasSkills = isFolder(skillsIn(root)) && readdirSync(skillsIn(root)).length > 0;
  if (stats(path)?.isSymbolicLink()) {
    const target = realFolder(path);
    if (target === null || (!hasSkills && target === realFolder(skillsIn(root)))) unlinkSync(path);
  } else if (stats(path)?.isDirectory()) {
    for (const name of readdirSync(path)) {
      const entry = join(path, name);
      if (stats(entry).isSymbolicLink() && !existsSync(entry)) unlinkSync(entry);
    }
  }
}

/** Says in one or two sentences what `linkClaude` did. */
export function describeLink({ kind, own }) {
  const texts = {
    linked: "Claude Code already uses .agents/skills through the link .claude/skills.",
    folder: "Linked .claude/skills to .agents/skills for Claude Code.",
    each: "Linked every skill in .agents/skills into .claude/skills for Claude Code.",
    blocked: "Nothing was linked, because .claude/skills is a link or a file of your own.",
    nothing: "Nothing to link, because there is no .agents/skills here.",
  };
  const kept = own.length > 0 ? `\nOnly in .claude/skills, so other tools do not see them: ${own.join(", ")}.` : "";
  return texts[kind] + kept;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = linkClaude(resolve(process.argv[2] ?? "."));
  console.log(describeLink(result));
  process.exitCode = ["blocked", "nothing"].includes(result.kind) ? 1 : 0;
}
