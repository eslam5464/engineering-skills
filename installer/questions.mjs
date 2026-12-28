// Asks what to install. `ask` shows a text and gives the typed answer, so that
// the tests can answer without a terminal.
import {
  OTHER_SKILLS,
  PERSONAL_PATHS,
  TOOLS,
  isCommitted,
  parseNumbers,
  skillsFolder,
  withNeededSkills,
} from "./choices.mjs";

async function askUntilValid(ask, text, parse) {
  for (;;) {
    const result = parse(await ask(text));
    if (result !== null) return result;
    text = "That is not one of the answers. Try again: ";
  }
}

function parseOne(answer, count) {
  const picked = parseNumbers(answer.trim() === "" ? "1" : answer, count);
  return picked?.length === 1 ? picked[0] : null;
}

function parseYes(answer) {
  const text = answer.trim().toLowerCase();
  if (["", "y", "yes"].includes(text)) return true;
  return ["n", "no"].includes(text) ? false : null;
}

function numbered(items) {
  return items.map((item, index) => `  ${index + 1}. ${item}`).join("\n");
}

/**
 * Asks for the tools, the place, the skills by other people, and for a project
 * also what belongs in the repo.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {{ project?: boolean, isRepo: boolean }} situation `project` skips the
 *   question about the place. `isRepo` tells whether this folder is in a Git repo.
 * @returns The choices, in the form of `recommendedChoices`.
 */
export async function askChoices(ask, { project = false, isRepo }) {
  const tools = await askUntilValid(
    ask,
    `\nWhich tools do you use?\n${numbered(TOOLS.map((tool) => tool.name))}\nNumbers such as 1,3, or Enter for all: `,
    (answer) => parseNumbers(answer, TOOLS.length),
  );

  const place = project
    ? 1
    : await askUntilValid(
        ask,
        `\nInstall for all your projects, or only here?\n${numbered(["This computer (recommended)", `Only this project: ${process.cwd()}`])}\n1 or 2, or Enter for 1: `,
        (answer) => parseOne(answer, 2),
      );

  const others = await askUntilValid(
    ask,
    `\nOur own skills are always included. Which skills by other people do you want?\n${numbered(OTHER_SKILLS.map((skill) => `${skill.name}: ${skill.use} (${skill.repo})`))}\nNumbers such as 1,2, 0 for none, or Enter for all: `,
    (answer) => parseNumbers(answer, OTHER_SKILLS.length, { allowNone: true }),
  );

  const isProject = place === 1;
  const ignore = isProject && isRepo ? await askWhatToIgnore(ask) : [];
  return {
    agents: tools.map((index) => TOOLS[index].agent),
    project: isProject,
    others: withNeededSkills(others.map((index) => OTHER_SKILLS[index].name)),
    ignore,
  };
}

async function askWhatToIgnore(ask) {
  const folders = PERSONAL_PATHS.filter((path) => path.endsWith("/"));
  const options = [
    "Keep all of them out (recommended)",
    "Share only skills-lock.json, which lists the skills and their versions",
    "Share all of them",
  ];
  const picked = await askUntilValid(
    ask,
    `\nShould ${PERSONAL_PATHS.join(", ")} be part of this repo?\n${numbered(options)}\n1, 2 or 3, or Enter for 1: `,
    (answer) => parseOne(answer, options.length),
  );
  return [PERSONAL_PATHS, folders, []][picked];
}

/** Shows what will be installed. */
export function summary(choices, commands) {
  const names = TOOLS.filter((tool) => choices.agents.includes(tool.agent)).map((tool) => tool.name);
  const sources = commands.map(({ repo, skills }) => `  ${repo}: ${skills[0] === "*" ? "all six skills" : skills.join(", ")}`);
  const ignored = choices.ignore.length > 0 ? `\nAdds to .gitignore: ${choices.ignore.join(", ")}` : "";
  const files = isCommitted(choices) ? "\nAs real files, not links, because links in Git break on Windows." : "";
  return `\nThis will be installed for ${names.join(", ")} in ${skillsFolder(choices)}:\n${sources.join("\n")}${ignored}${files}\nSkills run with your agent's permissions.`;
}

/** Names the skills that would be lost. */
export function replaceWarning(paths) {
  const list = paths.map((path) => `  ${path}`).join("\n");
  return `These skills are already there and did not come from this installer:\n${list}\nInstalling replaces them, and their content is lost. Rename them to keep them.`;
}

/**
 * Asks for the final yes.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {string[]} replaced Paths of the user's own skills that would be lost. Then
 *   only a typed yes counts.
 */
export async function askToInstall(ask, replaced = []) {
  if (replaced.length > 0) {
    const answer = await ask(`\n${replaceWarning(replaced)}\nType yes to replace them, or Enter to stop: `);
    return ["y", "yes"].includes(answer.trim().toLowerCase());
  }
  return askUntilValid(ask, "\nInstall? Enter for yes, n for no: ", parseYes);
}
