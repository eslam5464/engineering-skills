// The questions. `ask` shows a text and gives the typed answer, so that the tests
// can answer without a terminal.
import { OTHER_SKILLS, SKILL_PATHS, TOOLS, parseNumbers, withoutSkills } from "./choices.mjs";

async function askUntilValid(ask, text, parse) {
  for (;;) {
    const result = parse(await ask(text));
    if (result !== null) return result;
    text = "That is not one of the answers. Try again: ";
  }
}

function parseYes(answer) {
  const text = answer.trim().toLowerCase();
  if (["", "y", "yes"].includes(text)) return true;
  return ["n", "no"].includes(text) ? false : null;
}

const numbered = (items) => items.map((item, index) => `  ${index + 1}. ${item}`).join("\n");

/** Asks a question that Enter answers with yes. */
export function askYes(ask, text) {
  return askUntilValid(ask, `\n${text} Enter for yes, n for no: `, parseYes);
}

/** Asks for a typed yes, for something that cannot be undone. */
export async function askTypedYes(ask, text) {
  const answer = await ask(`\n${text}\nType yes to continue, or Enter to stop: `);
  return ["y", "yes"].includes(answer.trim().toLowerCase());
}

/** Asks to pick one option. The first one is recommended. Gives its position from 0. */
export function askOne(ask, question, options) {
  return askUntilValid(ask, `\n${question}\n${numbered(options)}\nA number, or Enter for 1: `, (answer) => {
    const picked = parseNumbers(answer.trim() === "" ? "1" : answer, options.length);
    return picked?.length === 1 ? picked[0] : null;
  });
}

/** Asks whether the skills belong to this project or to the computer. */
export async function askIsProject(ask, root) {
  const picked = await askOne(ask, "Where should the skills live?", [
    `Only in this project (recommended): ${root}
     + Your other computers and everyone who clones it get the same versions.
     + Every project can have its own versions and changes.
     - You update each project on its own, and the skills are files in the repo.`,
    `On this computer, for all projects
     + One update for all projects, and no skill files in your repos.
     - Versions can differ between computers, and other people do not get them.
     - A change to a skill affects every project.`,
  ]);
  return picked === 0;
}

/**
 * Asks for the tools, the skills by other people, and what goes into Git.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {{ isProject: boolean, isRepo: boolean, areSettingsDecided: boolean }} situation
 *   `areSettingsDecided` when Git already tracks or ignores the tool settings.
 * @returns The choices, in the form of `recommendedChoices`. `shareSettings` is null when
 *   it was not asked.
 */
export async function askChoices(ask, { isProject, isRepo, areSettingsDecided }) {
  const tools = await askUntilValid(
    ask,
    `\nWhich tools do you use?\n${numbered(TOOLS.map((tool) => tool.name))}\nNumbers such as 1,3, or Enter for all: `,
    (answer) => parseNumbers(answer, TOOLS.length),
  );
  const leftOut = await askUntilValid(
    ask,
    `\nOur own skills are always included. These skills by other people are all on:\n${numbered(OTHER_SKILLS.map((skill) => `${skill.name}: ${skill.use} (${skill.repo})`))}\nEnter to keep them all, numbers to leave out such as 2,9, or none to leave out all: `,
    (answer) => {
      const text = answer.trim().toLowerCase();
      if (text === "") return [];
      return parseNumbers(text === "none" ? "" : text, OTHER_SKILLS.length);
    },
  );

  let [shareSkills, shareSettings] = [true, null];
  if (isProject && isRepo) {
    const picked = await askOne(ask, `Should the skills (${SKILL_PATHS.join(", ")}) go into Git?`, [
      "Yes (recommended). git pull brings the same skills to every computer",
      "No. You run this command again on each computer",
    ]);
    shareSkills = picked === 0;
    if (!areSettingsDecided) {
      const settings = await askOne(ask, "Should your tool settings (.claude, .codex) go into Git?", [
        "No (recommended). They are yours, and other people have their own",
        "Yes",
      ]);
      shareSettings = settings === 1;
    }
  }
  return {
    agents: tools.map((index) => TOOLS[index].agent),
    isProject,
    others: withoutSkills(leftOut.map((index) => OTHER_SKILLS[index].name)),
    shareSkills,
    shareSettings,
  };
}

/**
 * Asks which skills the new versions may replace. Gives the ones to keep.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {{ edited: string[], unknown: string[] }} found What `checkEdited` gave.
 */
export async function askKeepEdited(ask, { edited, unknown }) {
  const keep = [];
  if (edited.length > 0) {
    const picked = await askOne(ask, `You changed these skills in this project: ${edited.join(", ")}.`, [
      "Keep mine, and update the others (recommended)",
      "Replace them with the new version. Your changes are lost, unless Git has them",
    ]);
    if (picked === 0) keep.push(...edited);
  }
  if (unknown.length > 0) {
    const picked = await askOne(ask, `Could not tell whether you changed these skills: ${unknown.join(", ")}.`, [
      "Leave them as they are (recommended)",
      "Replace them with the new version. If you changed one, that is lost, unless Git has it",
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
