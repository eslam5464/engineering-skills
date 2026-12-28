// Removes only the skills that this repo installed.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";

import { removeDeadLinks } from "../skills/setup-project/scripts/link.mjs";
import { INSTALLER, parseNumbers } from "./choices.mjs";
import { hasOtherSkillWithSameName } from "./on-disk.mjs";
import { askTypedYes } from "./questions.mjs";
import { findPlace, projectRoot } from "./setup.mjs";
import { hasMachineSetting, removeMachineSetting, runNpx } from "./system.mjs";

/** The skill that holds the script of the machine-wide commit hook. */
const HOOK_SKILL = "engineering-standards";
const HOOK_SECTION = "hook.no-ai-credit";

/**
 * Asks which skills to remove, then asks for a typed yes.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {{ name: string, source: string }[]} skills Our skills.
 * @param {{ place: string, hasHook: boolean }} situation Whether the machine-wide hook is
 *   set up.
 * @returns {Promise<string[] | null>} Names to remove, or null after a no.
 */
export async function askWhatToRemove(ask, skills, { place, hasHook }) {
  const list = skills.map((skill, index) => `  ${index + 1}. ${skill.name} (${skill.source})`).join("\n");
  let text = `\nThese skills ${place} came from this repo's installer:\n${list}\nWhich should be removed? Numbers such as 1,3, or Enter for all: `;
  let picked = null;
  while (picked === null) {
    picked = parseNumbers(await ask(text), skills.length);
    text = "That is not one of the answers. Try again: ";
  }

  const names = picked.map((index) => skills[index].name);
  const hook =
    hasHook && names.includes(HOOK_SKILL)
      ? `\nThe Git setting ${HOOK_SECTION} is removed too. It runs a script inside ${HOOK_SKILL}, and without that script Git would refuse every commit.`
      : "";
  const isSure = await askTypedYes(ask, `This removes: ${names.join(", ")}.\nChanges you made inside them are lost.${hook}`);
  return isSure ? names : null;
}

function afterRemoval(names, isProject) {
  const more = isProject
    ? `- The section between the engineering-skills comments in AGENTS.md.
- A commit-msg hook that you copied, and the lines in .gitignore.`
    : "- The AI credit settings of your tools, if you no longer want them.";
  return `\nRemoved: ${names.join(", ")}.\n\nLeft for you, because removing never edits your own text:\n\n${more}\n`;
}

/**
 * Removes our skills from this project, or from the computer.
 *
 * @param {((text: string) => Promise<string>) | null} ask Null for --yes, which removes all.
 * @returns {Promise<number>} The exit code.
 */
export async function remove(ask, options) {
  process.chdir(projectRoot());
  const { isProject, ours: found } = findPlace(options);
  if (found === null) {
    console.error("Could not list the installed skills. Nothing was removed.");
    return 1;
  }
  const place = isProject ? "in this project" : "on this computer";
  const ours = found.filter(({ path }) => !hasOtherSkillWithSameName(path));
  const kept = found.filter((skill) => !ours.includes(skill)).map((skill) => skill.name);
  if (kept.length > 0) {
    console.log(`
Left alone: ${kept.join(", ")}. The .agents and .claude folders hold different skills with
this name, and removing one would delete both. Delete the one you do not want by hand.`);
  }
  if (ours.length === 0) {
    if (kept.length === 0) console.log(`No skills from this repo's installer were found ${place}.`);
    return 0;
  }

  const hasHook = !isProject && hasMachineSetting(HOOK_SECTION);
  const names = ask === null ? ours.map((skill) => skill.name) : await askWhatToRemove(ask, ours, { place, hasHook });
  if (names === null) {
    console.log("Nothing was removed.");
    return 0;
  }

  const args = ["-y", INSTALLER, "remove", ...names, "-y", ...(isProject ? [] : ["-g"])];
  const removesHook = hasHook && names.includes(HOOK_SKILL);
  if (options["dry-run"]) {
    if (removesHook) console.log(`git config --global --remove-section ${HOOK_SECTION}`);
    console.log(`npx ${args.join(" ")}`);
    return 0;
  }
  // The hook goes first. Without its script Git would refuse every commit.
  if (removesHook && !removeMachineSetting(HOOK_SECTION)) {
    console.error(`Could not remove the Git setting ${HOOK_SECTION}. Nothing was removed.`);
    return 1;
  }
  runNpx(args);
  removeDeadLinks(isProject ? process.cwd() : resolve(homedir()));

  // The tool reports success even when it removed nothing, so look at the disk.
  const left = ours.filter(({ name, path }) => names.includes(name) && existsSync(path)).map((skill) => skill.name);
  if (left.length > 0) {
    console.error(`\nStill installed: ${left.join(", ")}. See the error above.`);
    if (removesHook) console.error(`The Git setting ${HOOK_SECTION} is already gone. Installing again shows how to set it.`);
    return 1;
  }
  console.log(afterRemoval(names, isProject));
  return 0;
}
