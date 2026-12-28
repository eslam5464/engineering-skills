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
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Files that the system adds by itself. They never hold a skill. */
const SYSTEM_FILES = [".DS_Store", "Thumbs.db", "desktop.ini"];
/** No link target is longer than this. A bigger file is a normal file. */
const LONGEST_TARGET = 1024;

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
  const file = stats(path);
  if (!file?.isFile() || file.size > LONGEST_TARGET) return null;
  const text = readFileSync(path, "utf8").trim();
  if (text === "" || text.includes("\0")) return null;
  const target = resolve(dirname(path), text);
  return isFolder(target) ? realpathSync(target) : null;
}

/** Lists every file of a folder with its content, in a fixed order. */
function contents(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      const content = entry.isSymbolicLink() ? `link to ${readlinkSync(path)}` : readFileSync(path, "base64");
      return [relative(folder, path), content];
    })
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

/** Tells whether two folders hold the same files. */
export function isSameContent(a, b) {
  return JSON.stringify(contents(a)) === JSON.stringify(contents(b));
}

/** Tells whether a folder holds no files, only folders or files that the system adds. */
export function isEmptyFolder(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true }).every(
    (entry) => entry.isDirectory() || SYSTEM_FILES.includes(entry.name),
  );
}

/** Tells whether removing an entry of .claude/skills loses nothing. */
function isCovered(root, name, outdated) {
  if (SYSTEM_FILES.includes(name)) return true;
  const path = join(claudeIn(root), name);
  const [real, shared] = [realFolder(path), realFolder(join(skillsIn(root), name))];
  // A link whose target is gone leads nowhere for anyone.
  if (real === null) return stats(path).isSymbolicLink();
  // Git and other tools can leave the folders of a skill behind without its files.
  if (real !== shared && stats(path).isDirectory() && isEmptyFolder(real)) return true;
  if (shared === null) return false;
  // When .agents/skills only leads here, this is the one real copy and must stay.
  if (real === shared) return !stats(path).isDirectory();
  return outdated.includes(name) || isSameContent(real, shared);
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
  const isShared = real !== null && real === realFolder(skillsIn(root));
  // Either folder may be the link, and so may .agents or .claude. All of them work.
  if (isShared && !found.isFile()) return { isLinked: true, own: [] };
  if (!found.isDirectory()) {
    if (isShared) return { isLinked: false, own: [] };
    // A link to nowhere can go. Any other link or file is the user's.
    return { isLinked: false, own: real === null && found.isSymbolicLink() ? [] : ["."] };
  }
  return { isLinked: false, own: readdirSync(path).filter((name) => !isCovered(root, name, outdated)) };
}

/** Tells whether .agents/skills only leads to .claude/skills, which then holds the skills. */
export function isReversed(root) {
  const [claude, shared] = [realFolder(claudeIn(root)), realFolder(skillsIn(root))];
  return claude !== null && claude === shared && relative(realpathSync(root), claude).startsWith(".claude");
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
    mkdirSync(skillsIn(root), { recursive: true });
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
 * @returns {{ kind: "linked" | "folder" | "each" | "blocked" | "nothing", own: string[], skipped?: string[] }}
 *   `own` names what is not in .agents/skills. `skipped` names the ones of those that also
 *   have a different version in .agents/skills, which got no link. "blocked" means that
 *   .claude/skills is a link or file of the user's.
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
  return { kind: "each", own, skipped: own.filter((name) => isFolder(join(skillsIn(root), name))) };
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
export function describeLink({ kind, own, skipped = [] }) {
  const texts = {
    linked: "Claude Code already uses the skills in .agents/skills.",
    folder: "Linked .claude/skills to .agents/skills for Claude Code.",
    each: skipped.length > 0
      ? "Linked the other skills in .agents/skills into .claude/skills for Claude Code."
      : "Linked every skill in .agents/skills into .claude/skills for Claude Code.",
    blocked: "Nothing was linked, because .claude/skills is a link or a file of your own.",
    nothing: "Nothing to link, because there is no .agents/skills here.",
  };
  const only = own.filter((name) => !skipped.includes(name));
  const kept = only.length > 0 ? `\nThese are only in .claude/skills: ${only.join(", ")}.` : "";
  const notLinked =
    skipped.length > 0
      ? `\nNot linked: ${skipped.join(", ")}. The version in .claude/skills is different, so it stays.\nTo use the shared one, delete that folder in .claude/skills and link again.`
      : "";
  return texts[kind] + kept + notLinked;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? ".");
  // Other tools fill the folder in the home folder too, so each skill gets a link there.
  const result = linkClaude(root, { keepFolder: root === resolve(homedir()) });
  console.log(describeLink(result));
  process.exitCode = ["blocked", "nothing"].includes(result.kind) ? 1 : 0;
}
