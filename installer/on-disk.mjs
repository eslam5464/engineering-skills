// Compares what is on disk with what this installer added, so that a skill the user
// made is never replaced or removed by accident. It only reads.
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { OWN_SKILLS } from "./choices.mjs";
import { installedByUs } from "./removal.mjs";

const SKILL_FOLDERS = [".agents/skills", ".claude/skills"];

/** Lists every file below a folder, with its content, in a fixed order. */
function contents(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((file) => [file.slice(folder.length), readFileSync(file).toString("base64")]);
}

function isSameContent(a, b) {
  return JSON.stringify(contents(a)) === JSON.stringify(contents(b));
}

/**
 * Tells whether two different skills share one name in `.agents` and `.claude`.
 *
 * The skills tool lists only one of them, but removes both.
 *
 * @param {string} path Where the listed skill is, such as `~/.agents/skills/tdd`.
 */
export function hasOtherSkillWithSameName(path) {
  const root = dirname(dirname(dirname(path)));
  const paths = SKILL_FOLDERS.map((folder) => join(root, folder, basename(path))).filter((copy) => existsSync(copy));
  const [first, second] = new Set(paths.map((copy) => realpathSync(copy)));
  return second !== undefined && !isSameContent(first, second);
}

/**
 * Finds skills that an install would replace, although this installer did not add them.
 *
 * @param {{ agents: string[], others: string[] }} choices
 * @param {{ root: string, installed: object[], ownSource?: string }} situation `root`
 *   is the home folder or the project. `installed` is what `skills list` gave.
 * @returns {string[]} Their paths.
 */
export function skillsToReplace(choices, { root, installed, ownSource }) {
  const ours = installedByUs(installed, ownSource).filter(
    ({ path }) => existsSync(path) && !hasOtherSkillWithSameName(path),
  );
  const isOurs = (path) =>
    ours.some((skill) => basename(skill.path) === basename(path) &&
      (realpathSync(skill.path) === realpathSync(path) || isSameContent(skill.path, path)));

  const isClaudeAlone = choices.agents.length === 1 && choices.agents[0] === "claude-code";
  const folders = SKILL_FOLDERS.filter((folder) =>
    folder === ".claude/skills" ? choices.agents.includes("claude-code") : !isClaudeAlone,
  );
  return folders
    .flatMap((folder) => [...OWN_SKILLS, ...choices.others].map((name) => join(root, folder, name)))
    .filter((path) => existsSync(path) && !isOurs(path));
}
