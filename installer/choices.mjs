// What can be installed, and what follows from the user's choices. Nothing here
// asks, prints or runs anything, so that the tests can check it directly.

export const INSTALLER = "skills@1.12.2";
export const OWN_REPO = "eslam5464/engineering-skills";

/** Our skills, always installed together. */
export const OWN_SKILLS = [
  "engineering-standards",
  "finalize-task",
  "implement-task",
  "plan-task",
  "review-task",
  "setup-project",
];

export const TOOLS = [
  { agent: "claude-code", name: "Claude Code", rules: "~/.claude/CLAUDE.md" },
  { agent: "codex", name: "Codex", rules: "~/.codex/AGENTS.md" },
  { agent: "opencode", name: "OpenCode", rules: "~/.config/opencode/AGENTS.md" },
];

export const OTHER_SKILLS = [
  { name: "tdd", repo: "mattpocock/skills", use: "tests before code, in implement-task" },
  { name: "grilling", repo: "mattpocock/skills", use: "the interview in plan-task and setup-project" },
  { name: "domain-modeling", repo: "mattpocock/skills", use: "clear terms, in plan-task and setup-project" },
  {
    name: "grill-with-docs",
    repo: "mattpocock/skills",
    use: "the same interview, when you call it",
    needs: ["grilling", "domain-modeling"],
  },
  { name: "diagnosing-bugs", repo: "mattpocock/skills", use: "the cause before the fix, in implement-task" },
  { name: "handoff", repo: "mattpocock/skills", use: "moving to a new session, when you call it" },
  { name: "thermo-nuclear-code-quality-review", repo: "cursor/plugins", use: "the structure part of review-task" },
  { name: "frontend-design", repo: "anthropics/skills", use: "the design of new or changed screens" },
  { name: "caveman", repo: "juliusbrussee/caveman", use: "short chat replies" },
  { name: "eli5", repo: "dreambigou/eli5", use: "explaining to anyone" },
];

/** What a project install may leave in the repo. Git ignores or shares these. */
export const PERSONAL_PATHS = [".agents/", ".claude/", ".codex/", "skills-lock.json"];

/**
 * The answers when the user presses Enter everywhere or passes --yes.
 *
 * Outside a Git repo there is no .gitignore to write.
 */
export function recommendedChoices({ project = false, isRepo = true } = {}) {
  return {
    agents: TOOLS.map((tool) => tool.agent),
    project,
    others: OTHER_SKILLS.map((skill) => skill.name),
    ignore: project && isRepo ? PERSONAL_PATHS : [],
  };
}

/**
 * Reads an answer such as "1,3" for a numbered list.
 *
 * @param {string} answer What the user typed. Empty means every item.
 * @param {number} count How many items the list has.
 * @param {{ allowNone?: boolean }} options Whether "0" may choose nothing.
 * @returns {number[] | null} Positions from 0 in list order, or null when the
 *   answer makes no sense and must be asked again.
 */
export function parseNumbers(answer, count, { allowNone = false } = {}) {
  const text = answer.trim();
  if (text === "") return Array.from({ length: count }, (_, index) => index);
  if (text === "0") return allowNone ? [] : null;

  const numbers = text.split(/[\s,]+/).filter(Boolean).map(Number);
  const isValid = numbers.every((number) => Number.isInteger(number) && number >= 1 && number <= count);
  if (!isValid || numbers.length === 0) return null;
  return [...new Set(numbers)].sort((a, b) => a - b).map((number) => number - 1);
}

/** Adds the skills that a chosen skill cannot work without. */
export function withNeededSkills(names) {
  const wanted = new Set(names);
  for (const skill of OTHER_SKILLS) {
    if (wanted.has(skill.name)) for (const needed of skill.needs ?? []) wanted.add(needed);
  }
  return OTHER_SKILLS.map((skill) => skill.name).filter((name) => wanted.has(name));
}

/**
 * Lists the installs to run, one per source repo, our own first.
 *
 * @param {{ agents: string[], project: boolean, others: string[], shared?: boolean }} choices
 *   `shared` also fills `.agents/skills` when only Claude Code was chosen.
 * @param {{ copy?: boolean, ownSource?: string }} options `copy` avoids symbolic
 *   links. `ownSource` replaces our repo in tests.
 * @returns {{ repo: string, skills: string[], args: string[] }[]} `args` go to npx.
 */
export function installs(choices, { copy = false, ownSource = OWN_REPO } = {}) {
  const byRepo = new Map([[ownSource, ["*"]]]);
  for (const skill of OTHER_SKILLS) {
    if (choices.others.includes(skill.name)) {
      byRepo.set(skill.repo, [...(byRepo.get(skill.repo) ?? []), skill.name]);
    }
  }

  return [...byRepo].map(([repo, skills]) => {
    const args = ["-y", INSTALLER, "add", repo, "-y"];
    if (!choices.project) args.push("-g");
    for (const skill of skills) args.push("--skill", skill);
    for (const agent of choices.agents) args.push("--agent", agent);
    if (choices.shared) args.push("--agent", "universal");
    if (copy) args.push("--copy");
    return { repo, skills, args };
  });
}

/**
 * Tells whether a project's `.claude` folder goes into Git.
 *
 * It then needs real files, because Git on Windows turns links into text files.
 */
export function isCommitted({ project, ignore }) {
  return project && !ignore.includes(".claude/");
}

/** Gives the folder that holds the skills. Claude Code alone has its own. */
export function skillsFolder({ agents, project, shared = false }) {
  const isClaudeAlone = agents.length === 1 && agents[0] === "claude-code" && !shared;
  const folder = isClaudeAlone ? ".claude/skills" : ".agents/skills";
  return project ? folder : `~/${folder}`;
}

/** Gives the .gitignore text with the missing paths added at the end. */
export function withIgnoredPaths(text, paths) {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const missing = paths.filter((path) => !lines.includes(path) && !lines.includes(path.replace(/\/$/, "")));
  if (missing.length === 0) return text;
  const start = text === "" || text.endsWith("\n") ? text : `${text}\n`;
  return `${start}${missing.join("\n")}\n`;
}
