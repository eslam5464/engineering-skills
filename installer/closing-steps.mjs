// What the user still does by hand, matching what was installed.
import { CLAUDE } from "./choices.mjs";

const CREDIT_SETTINGS = {
  [CLAUDE]: `~/.claude/settings.json      "attribution": { "commit": "", "pr": "", "sessionUrl": false }`,
  codex: `~/.codex/config.toml         commit_attribution = ""`,
};

const HOOK = "engineering-standards/scripts/commit-msg";

function creditSettings(agents) {
  const lines = agents.map((agent) => CREDIT_SETTINGS[agent]).filter(Boolean);
  return [...lines, `VS Code settings.json        "git.addAICoAuthor": "off"`].join("\n");
}

const PROJECT_HOOK = `2. Remove any AI credit that still gets into a commit in this project. If the
   project already has a commit-msg hook, add the script to that one instead. On
   Windows, run this in Git Bash:

test -e "$(git rev-parse --git-path hooks/commit-msg)" || install -m 755 .agents/skills/${HOOK} "$(git rev-parse --git-path hooks/commit-msg)"`;

const MACHINE_HOOK = `2. Remove any AI credit that still gets into a commit, in every repo on this
   machine. This needs Git 2.54 or newer, so check \`git --version\` first. Older
   versions ignore it, and the hook has to be copied into each repo instead:

git config --global hook.no-ai-credit.event commit-msg
git config --global hook.no-ai-credit.command "sh ~/.agents/skills/${HOOK}"`;

const PROJECT_NEXT = `3. Look at the changes and commit them.

On another computer, after \`git pull\`, connect Claude Code to the skills once:

node .agents/skills/setup-project/scripts/link.mjs

Then tell your agent: "Set up this project". It writes the project's own rules and
documents, and offers to move the ones that live in other places.`;

const MACHINE_NEXT = `3. In each project, tell your agent: "Set up this project". It adds the shared rules
   to AGENTS.md, and offers to move rules and documents that live in other places.`;

/** Writes the closing steps for these choices. */
export function closingSteps({ agents, isProject }) {
  return `
Three steps are left for you.

1. Turn off AI credit in the tools you use:

${creditSettings(agents)}

${isProject ? PROJECT_HOOK : MACHINE_HOOK}

${isProject ? PROJECT_NEXT : MACHINE_NEXT}
`;
}
