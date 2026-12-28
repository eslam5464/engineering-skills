// Everything that runs another program: npx and Git.
import { spawnSync } from "node:child_process";

import { INSTALLER } from "./choices.mjs";

/** Runs npx. Windows needs a shell for npx.cmd, so arguments must be constants or checked names. */
function spawnNpx(args, options) {
  // The npx that started this passes its own package on to every npx below it, which
  // would then look for the skills tool in our package.
  const { npm_config_package, npm_config_call, ...env } = process.env;
  return process.platform === "win32"
    ? spawnSync(["npx", ...args].join(" "), { ...options, env, shell: true })
    : spawnSync("npx", args, { ...options, env });
}

/** Runs npx where the user can see it. Gives whether it worked. */
export function runNpx(args) {
  return spawnNpx(args, { stdio: "inherit" }).status === 0;
}

/** Runs a command of the skills tool that prints a JSON list. Gives null without a list. */
function readList(args, { canFail = false, showsErrors = true } = {}) {
  const options = { encoding: "utf8", stdio: ["ignore", "pipe", showsErrors ? "inherit" : "ignore"] };
  const result = spawnNpx(["-y", INSTALLER, ...args, "--json"], options);
  if (result.status !== 0 && !canFail) return null;
  try {
    const list = JSON.parse(result.stdout);
    return Array.isArray(list) ? list : null;
  } catch {
    return null; // The callers say what could not be checked.
  }
}

/** Lists the installed skills, or gives null when that fails. */
export function listInstalled(isProject) {
  return readList(["list", ...(isProject ? [] : ["-g"])]);
}

/**
 * Sorts a project's skills by whether their files were edited since they were installed.
 *
 * @param {string[]} names The skills to look at.
 * @returns {{ edited: string[], unknown: string[] }} `unknown` holds every skill that the
 *   tool did not confirm as untouched, so that nobody mistakes silence for a no.
 */
export function checkEdited(names) {
  // It exits with 1 when a skill was edited, so only the list counts.
  const report = readList(["check"], { canFail: true, showsErrors: false }) ?? [];
  const find = (name) => report.find((skill) => skill.name === name);
  const edited = names.filter((name) => find(name)?.modified === true);
  // "failed" means that the source could not be reached. Edits are found on this computer,
  // so even then a skill without the mark is untouched.
  const isUntouched = (name) => ["up_to_date", "outdated", "failed"].includes(find(name)?.status);
  return { edited, unknown: names.filter((name) => !edited.includes(name) && !isUntouched(name)) };
}

function git(args, options = {}) {
  return spawnSync("git", args, { encoding: "utf8", ...options });
}

/** Gives the top folder of the Git repo here, or null outside one. */
export function repoRoot() {
  const result = git(["rev-parse", "--show-toplevel"]);
  return result.status === 0 ? result.stdout.trim() : null;
}

/** Tells whether Git tracks anything below these paths. */
export function isTracked(...paths) {
  return (git(["ls-files", "--", ...paths]).stdout ?? "").trim() !== "";
}

/** Names what Git tracks directly below a folder. */
export function trackedEntries(folder) {
  const paths = (git(["ls-files", "-z", "--", folder]).stdout ?? "").split("\0").filter(Boolean);
  // A folder that is itself a link has no entries, only its own path.
  return [...new Set(paths.map((path) => path.slice(folder.length + 1).split("/")[0]))];
}

export function isIgnored(path) {
  return git(["check-ignore", "-q", path]).status === 0;
}

/** Stops tracking these paths. The files stay on disk. */
export function untrack(paths) {
  return git(["rm", "-r", "-q", "--cached", "--", ...paths]).status === 0;
}

export function hasMachineSetting(section) {
  return git(["config", "--global", "--get-regexp", `^${section.replace(".", "\\.")}\\.`]).status === 0;
}

export function removeMachineSetting(section) {
  return git(["config", "--global", "--remove-section", section]).status === 0;
}
