// Compares what is on disk with what this installer added, so that a skill the user
// made is never replaced or removed by accident. It only reads.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { OWN_SKILLS, skillsFolder } from "./choices.mjs";
import { installedByUs } from "./removal.mjs";

const SKILL_FOLDERS = [".agents/skills", ".claude/skills"];

/**
 * Follows a link to the real skill.
 *
 * On Windows, Git often writes a committed link as a small text file that holds the
 * target, such as "../../.agents/skills/tdd". That file is followed too.
 */
function realSkill(path) {
  const real = realpathSync(path);
  if (statSync(real).isDirectory()) return real;
  const target = join(dirname(real), readFileSync(real, "utf8").trim());
  return existsSync(target) && statSync(target).isDirectory() ? realpathSync(target) : real;
}

/** Lists every file of a skill, with its content, in a fixed order. */
function contents(folder) {
  if (!statSync(folder).isDirectory()) return [["", readFileSync(folder).toString("base64")]];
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
  const [first, second] = new Set(paths.map(realSkill));
  return second !== undefined && !isSameContent(first, second);
}

/**
 * Tells whether `.agents/skills` already holds skills from this installer.
 *
 * Installing for Claude Code alone would then leave an old version there.
 */
export function usesSharedFolder(installed, ownSource) {
  return installedByUs(installed, ownSource).some(({ path }) => basename(dirname(dirname(path))) === ".agents");
}

/**
 * Finds skills that an install would replace, although this installer did not add them.
 *
 * @param {{ agents: string[], project: boolean, others: string[], shared?: boolean }} choices
 * @param {{ root: string, installed: object[], ownSource?: string }} situation `root`
 *   is the home folder or the project. `installed` is what `skills list` gave.
 * @returns {string[]} Their paths.
 */
export function skillsToReplace(choices, { root, installed, ownSource }) {
  const ours = installedByUs(installed, ownSource).filter(
    ({ path }) => existsSync(path) && !hasOtherSkillWithSameName(path),
  );
  const isOurs = (path) =>
    ours.some((skill) => {
      if (basename(skill.path) !== basename(path)) return false;
      const [listed, found] = [realSkill(skill.path), realSkill(path)];
      return listed === found || isSameContent(listed, found);
    });

  const folders = SKILL_FOLDERS.filter(
    (folder) =>
      skillsFolder(choices).endsWith(folder) ||
      (folder === ".claude/skills" && choices.agents.includes("claude-code")),
  );
  return folders
    .flatMap((folder) => [...OWN_SKILLS, ...choices.others].map((name) => join(root, folder, name)))
    .filter((path) => existsSync(path) && !isOurs(path));
}
