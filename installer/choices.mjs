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

export const CLAUDE = "claude-code";

export const TOOLS = [
  { agent: CLAUDE, name: "Claude Code" },
  { agent: "codex", name: "Codex" },
  { agent: "opencode", name: "OpenCode" },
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

/** What holds the skills of a project. */
export const SKILL_PATHS = [".agents/", "skills-lock.json"];
/** What holds one person's tool settings. */
export const SETTINGS_PATHS = [".claude/", ".codex/"];
/** The link for Claude Code. Without a slash at the end, because Git sees no folder. */
export const LINK_PATH = ".claude/skills";

/**
 * The answers when the user presses Enter everywhere or passes --yes.
 *
 * @returns {{ agents: string[], isProject: boolean, others: string[], shareSkills: boolean,
 *   shareSettings: boolean }} `others` names skills by other people. The last two tell what
 *   goes into Git, and mean nothing outside a project.
 */
export function recommendedChoices({ isProject = true } = {}) {
  return {
    agents: TOOLS.map((tool) => tool.agent),
    isProject,
    others: OTHER_SKILLS.map((skill) => skill.name),
    shareSkills: true,
    shareSettings: false,
  };
}

/**
 * Reads an answer such as "1,3" for a numbered list.
 *
 * @param {string} answer What the user typed. Empty means every item.
 * @param {number} count How many items the list has.
 * @returns {number[] | null} Positions from 0 in list order, or null when the
 *   answer makes no sense and must be asked again.
 */
export function parseNumbers(answer, count) {
  const text = answer.trim();
  if (text === "") return Array.from({ length: count }, (_, index) => index);

  const numbers = text.split(/[\s,]+/).filter(Boolean).map(Number);
  const isValid = numbers.every((number) => Number.isInteger(number) && number >= 1 && number <= count);
  if (!isValid || numbers.length === 0) return null;
  return [...new Set(numbers)].sort((a, b) => a - b).map((number) => number - 1);
}

/**
 * Gives every skill by other people, except the ones that the user left out.
 *
 * A skill that cannot work without one of those is left out too.
 */
export function withoutSkills(leftOut) {
  const gone = new Set(leftOut);
  // A skill can need one that itself just went, so repeat until nothing changes.
  for (let before = -1; before !== gone.size; ) {
    before = gone.size;
    for (const { name, needs = [] } of OTHER_SKILLS) if (needs.some((needed) => gone.has(needed))) gone.add(name);
  }
  return OTHER_SKILLS.map((skill) => skill.name).filter((name) => !gone.has(name));
}

/**
 * Lists the installs to run, one per source repo, our own first.
 *
 * They write real files to .agents/skills only. Codex and OpenCode read that folder, and
 * `link.mjs` connects Claude Code to it.
 *
 * @param {{ isProject: boolean, names: string[], ownSource?: string }} what `names` are
 *   the skills to install or update. `ownSource` replaces our repo in tests.
 * @returns {{ repo: string, skills: string[], args: string[] }[]} `args` go to npx.
 */
export function installs({ isProject, names, ownSource = OWN_REPO }) {
  const byRepo = new Map();
  const all = [...OWN_SKILLS.map((name) => ({ name, repo: ownSource })), ...OTHER_SKILLS];
  for (const { name, repo } of all) {
    if (names.includes(name)) byRepo.set(repo, [...(byRepo.get(repo) ?? []), name]);
  }

  return [...byRepo].map(([repo, skills]) => {
    const args = ["-y", INSTALLER, "add", repo, "-y", "--copy", "--agent", "universal"];
    if (!isProject) args.push("-g");
    for (const skill of skills) args.push("--skill", skill);
    return { repo, skills, args };
  });
}

/**
 * Lists what Git should ignore and what it should stop ignoring.
 *
 * @param {{ shareSkills: boolean, shareSettings: boolean | null, stays?: string[] }} choices
 *   `shareSettings` is null when the repo has already decided about them. `stays` names
 *   skills of the user's that remain in .claude/skills, and that Git must still see.
 */
export function gitignoreChanges({ shareSkills, shareSettings, stays = [] }) {
  const ignoresSettings = shareSettings === false;
  let add = ignoresSettings ? [...SETTINGS_PATHS] : [LINK_PATH];
  if (stays.length > 0) {
    // Git cannot look into an ignored folder, so each level is opened again.
    add = [`${LINK_PATH}/*`, ...stays.map((name) => `!${LINK_PATH}/${name}`)];
    if (ignoresSettings) add.unshift(".claude/*", `!${LINK_PATH}/`, ".codex/");
  }
  if (!shareSkills) add.push(...SKILL_PATHS);
  return { add, drop: shareSkills ? SKILL_PATHS : [] };
}

/** Gives the .gitignore text with the changes made. Other lines stay as they are. */
export function withIgnoredPaths(text, { add, drop }) {
  const bare = (line) => line.trim().replace(/^\//, "").replace(/\/$/, "");
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const kept = lines.filter((line) => !drop.some((path) => bare(path) === bare(line)));
  const missing = add.filter((path) => !kept.some((line) => bare(line) === bare(path)));
  if (missing.length === 0) return kept.length === lines.length ? text : kept.join(newline);
  const start = kept.join(newline).trimEnd();
  return `${start}${start === "" ? "" : newline}${missing.join(newline)}${newline}`;
}
