// The steps that the user does by hand, matching what was installed.
import { TOOLS, skillsFolder } from "./choices.mjs";

const CREDIT_SETTINGS = {
  "claude-code": `~/.claude/settings.json      "attribution": { "commit": "", "pr": "", "sessionUrl": false }`,
  codex: `~/.codex/config.toml         commit_attribution = ""`,
};

function rules({ others }) {
  const caveman = `- At the start of every session, load the \`caveman\` skill at level \`full\`. Use it
  for chat only. Questions to me, plans, reports, code, docs, commits and warnings
  stay in normal English.
`;
  const grilling = ` This limit also
  applies while following the \`grilling\` skill.`;
  return `- Use the \`plan-task\` skill before building or changing a feature, and the
  \`review-task\` skill before a commit or pull request.
${others.includes("caveman") ? caveman : ""}- When you need decisions from me, ask at most 3 related questions per round, each
  with a recommended answer. Never list every question at once.${others.includes("grilling") ? grilling : ""}
- Before creating a branch or worktree, or committing, follow references/git.md in
  the \`engineering-standards\` skill. Name branches like feat/held-carts. Never
  credit an AI tool in a commit, pull request or branch name.
- Keep .agents, .claude, .codex and skills-lock.json out of every repo unless I say
  yes for that repo. Ask me once per repo.
- Never install a skill without asking me first.`;
}

function rulesFiles({ agents }) {
  const lines = TOOLS.filter((tool) => agents.includes(tool.agent)).map(
    (tool) => `   ${tool.name.padEnd(14)}${tool.rules}`,
  );
  if (agents.includes("opencode") && agents.includes("claude-code")) {
    lines.push("                 (without that file, OpenCode reads ~/.claude/CLAUDE.md)");
  }
  return lines.join("\n");
}

function creditSettings({ agents }) {
  const lines = agents.map((agent) => CREDIT_SETTINGS[agent]).filter(Boolean);
  return [...lines, `VS Code settings.json        "git.addAICoAuthor": "off"`].join("\n");
}

function hookStep(choices) {
  const hook = `${skillsFolder(choices)}/engineering-standards/scripts/commit-msg`;
  if (choices.project) {
    return `3. Remove any AI credit that still gets into a commit in this project. If the
   project already has a commit-msg hook, add the script to that one instead. On
   Windows, run this in Git Bash:

test -e "$(git rev-parse --git-path hooks/commit-msg)" || install -m 755 ${hook} "$(git rev-parse --git-path hooks/commit-msg)"`;
  }
  return `3. Remove any AI credit that still gets into a commit, in every repo on this
   machine. This needs Git 2.54 or newer, so check \`git --version\` first. Older
   versions ignore it, and the hook has to be copied into each repo instead:

git config --global hook.no-ai-credit.event commit-msg
git config --global hook.no-ai-credit.command "sh ${hook}"`;
}

/** Writes the three closing steps for these choices. */
export function closingSteps(choices) {
  return `
Three steps are left for you.

1. Add these lines to the global instructions of each tool you use:

${rulesFiles(choices)}

${rules(choices)}

2. Turn off AI credit in the tools you use:

${creditSettings(choices)}

${hookStep(choices)}
`;
}
