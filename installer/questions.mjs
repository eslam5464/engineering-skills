// The questions. `ask` shows one and gives the positions that were picked, so that the
// tests can answer without a terminal.
import { OTHER_SKILLS, SKILL_PATHS, TOOLS, withNeededSkills } from "./choices.mjs";

/** Asks to pick one option. The first one is recommended. Gives its position from 0. */
export async function askOne(ask, text, names) {
  const [position] = await ask({ text, options: names.map((name) => ({ name })) });
  return position;
}

/** Asks a question that Enter answers with yes. */
export async function askYes(ask, text) {
  return (await askOne(ask, text, ["Yes", "No"])) === 0;
}

/** Asks before something that cannot be undone. Enter alone means no. */
export async function askBeforeLoss(ask, text) {
  return (await askOne(ask, `${text}\nContinue?`, ["No, stop here", "Yes, continue"])) === 1;
}

/** Asks whether the skills belong to this project or to the computer. */
export async function askIsProject(ask, root) {
  const text = `Where should the skills live?

  Only in this project: ${root}
    + Your other computers and everyone who clones it get the same versions.
    + Every project can have its own versions and changes.
    - You update each project on its own, and the skills are files in the repo.

  On this computer, for all projects
    + One update for all projects, and no skill files in your repos.
    - Versions can differ between computers, and other people do not get them.
    - A change to a skill affects every project.
`;
  return (await askOne(ask, text, ["Only in this project (recommended)", "On this computer, for all projects"])) === 0;
}

function describeSkill({ name, use, repo }) {
  const users = OTHER_SKILLS.filter(({ needs = [] }) => needs.includes(name)).map((skill) => skill.name);
  const needed = users.length > 0 ? `, needed by ${users.join(", ")}` : "";
  return { name, note: `${use}${needed} (${repo})` };
}

/**
 * Asks for the tools, the skills by other people, and what goes into Git.
 *
 * @param {import("./picker.mjs").Ask} ask
 * @param {{ isProject: boolean, isRepo: boolean, areSettingsDecided: boolean }} situation
 *   `areSettingsDecided` when Git already tracks or ignores the tool settings.
 * @returns The choices, in the form of `recommendedChoices`. `shareSettings` is null when
 *   it was not asked.
 */
export async function askChoices(ask, { isProject, isRepo, areSettingsDecided }) {
  const tools = await ask({
    text: "Which tools do you use?",
    options: TOOLS.map(({ name }) => ({ name })),
    isMultiple: true,
    isTicked: true,
    isRequired: true,
  });
  const others = await ask({
    text: "Our own skills are always included. Which skills by other people do you want?",
    options: OTHER_SKILLS.map(describeSkill),
    isMultiple: true,
    isTicked: true,
  });

  const wanted = others.map((index) => OTHER_SKILLS[index].name);
  const all = withNeededSkills(wanted);
  const added = all.filter((name) => !wanted.includes(name));
  if (added.length > 0) console.log(`Added ${added.join(", ")}, because another skill that you picked needs it.`);

  let [shareSkills, shareSettings] = [true, null];
  if (isProject && isRepo) {
    const picked = await askOne(ask, `Should the skills (${SKILL_PATHS.join(", ")}) go into Git?`, [
      "Yes (recommended), so git pull brings them to every computer",
      "No, I run this command on each computer",
    ]);
    shareSkills = picked === 0;
    if (!areSettingsDecided) {
      const settings = await askOne(ask, "Should your tool settings (.claude, .codex) go into Git?", [
        "No (recommended), other people have their own",
        "Yes",
      ]);
      shareSettings = settings === 1;
    }
  }
  return {
    agents: tools.map((index) => TOOLS[index].agent),
    isProject,
    others: all,
    shareSkills,
    shareSettings,
  };
}

/**
 * Asks which skills the new versions may replace. Gives the ones to keep.
 *
 * @param {import("./picker.mjs").Ask} ask
 * @param {{ edited: string[], unknown: string[] }} found What `checkEdited` gave.
 */
export async function askKeepEdited(ask, { edited, unknown }) {
  const keep = [];
  if (edited.length > 0) {
    const picked = await askOne(ask, `You changed these skills in this project: ${edited.join(", ")}.
Replacing them loses your changes, unless Git has them.`, [
      "Keep mine, and update the others (recommended)",
      "Replace them with the new version",
    ]);
    if (picked === 0) keep.push(...edited);
  }
  if (unknown.length > 0) {
    const picked = await askOne(ask, `Could not tell whether you changed these skills: ${unknown.join(", ")}.
If you did, replacing them loses your changes, unless Git has them.`, [
      "Leave them as they are (recommended)",
      "Replace them with the new version",
    ]);
    if (picked === 0) keep.push(...unknown);
  }
  return keep;
}

/** Shows the lines that differ between two texts. */
export function difference(before, after) {
  const [old, now] = [before.split("\n"), after.split("\n")];
  const gone = old.filter((line) => !now.includes(line)).map((line) => `- ${line}`);
  const added = now.filter((line) => !old.includes(line)).map((line) => `+ ${line}`);
  return [...gone, ...added].join("\n");
}

/** Names the user's own skills that an install would lose. */
export function replaceWarning(paths) {
  const list = paths.map((path) => `  ${path}`).join("\n");
  return `These skills are already there and did not come from this installer:\n${list}\nInstalling replaces them, and their content is lost. Rename them to keep them.`;
}
