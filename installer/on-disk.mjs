// Compares what is on disk with what this installer added, so that a skill the user
// made is never replaced or removed by accident. It only reads.
import { existsSync, lstatSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { isEmptyFolder, isSameContent, realFolder } from "../skills/setup-project/scripts/link.mjs";
import { OTHER_SKILLS, OWN_REPO } from "./choices.mjs";

// On Windows the names pass through a shell, so nothing else is accepted.
const SAFE_NAME = /^[a-z0-9][a-z0-9-]*$/;

function isSameSource(a, b) {
  return typeof a === "string" && a.toLowerCase() === b.toLowerCase();
}

/**
 * Picks our skills from everything that is installed.
 *
 * @param {{ name: string, source: string | null, path: string }[]} installed What
 *   `skills list --json` prints.
 * @param {string} ownSource Our repo, or its replacement in tests.
 * @returns {{ name: string, source: string, path: string }[]} Skills that came from
 *   our repo, or from the sources that our installer uses. A skill with the same
 *   name from another source, or without a source, is the user's own.
 */
export function installedByUs(installed, ownSource = OWN_REPO) {
  return installed.filter(
    ({ name, source }) =>
      SAFE_NAME.test(name) &&
      (isSameSource(source, ownSource) ||
        OTHER_SKILLS.some((skill) => skill.name === name && isSameSource(source, skill.repo))),
  );
}

/**
 * Tells whether two different skills share one name in `.agents` and `.claude`.
 *
 * The skills tool lists only one of them, but removes both. A copy counts as different when
 * .claude/skills leads to a folder outside the project, even with the same content.
 *
 * @param {string} path Where the listed skill is, such as `~/.agents/skills/tdd`.
 */
export function hasOtherSkillWithSameName(path) {
  const root = dirname(dirname(dirname(path)));
  const claude = join(root, ".claude", "skills");
  const isElsewhere =
    lstatSync(claude, { throwIfNoEntry: false })?.isSymbolicLink() === true &&
    realFolder(claude) !== realFolder(join(root, ".agents", "skills"));
  // The tool would follow the link and delete the skill in the user's other folder too.
  if (isElsewhere && existsSync(join(claude, basename(path)))) return true;
  const copies = [".agents", ".claude"].map((folder) => realFolder(join(root, folder, "skills", basename(path))));
  const [first, second] = new Set(copies.filter((copy) => copy !== null && !isEmptyFolder(copy)));
  return second !== undefined && !isSameContent(first, second);
}

/** Tells whether a listed skill is a copy that an older installer made for Claude Code. */
export function isClaudeCopy({ path }) {
  return basename(dirname(dirname(path))) === ".claude";
}

/**
 * Finds skills that an install would replace, although this installer did not add them.
 *
 * @param {string} root The home folder or the project.
 * @param {string[]} names What will be installed.
 * @param {{ name: string, path: string }[]} ours What `installedByUs` gave.
 * @returns {string[]} Their paths.
 */
export function skillsInTheWay(root, names, ours) {
  const isOurs = (name) =>
    ours.some((skill) => skill.name === name && !isClaudeCopy(skill) && !hasOtherSkillWithSameName(skill.path));
  return names
    .filter((name) => !isOurs(name))
    .map((name) => join(root, ".agents", "skills", name))
    .filter((path) => existsSync(path) && !(realFolder(path) !== null && isEmptyFolder(realFolder(path))));
}
