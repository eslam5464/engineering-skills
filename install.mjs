#!/usr/bin/env node
// Installs these skills, and the ones they rely on, for Claude Code, Codex and OpenCode.
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const INSTALLER = "skills@1.12.2";
const AGENTS = ["claude-code", "codex", "opencode"];
const MIN_NODE = [22, 20];

const SOURCES = [
  { repo: process.env.ENGINEERING_SKILLS_SOURCE ?? "eslam5464/engineering-skills", skills: ["*"] },
  {
    repo: "mattpocock/skills",
    skills: ["tdd", "grilling", "grill-with-docs", "domain-modeling", "diagnosing-bugs", "handoff"],
  },
  { repo: "cursor/plugins", skills: ["thermo-nuclear-code-quality-review"] },
  { repo: "juliusbrussee/caveman", skills: ["caveman"] },
  { repo: "dreambigou/eli5", skills: ["eli5"] },
];

const GLOBAL_RULES = `- Use the \`plan-task\` skill before building or changing a feature, and the
  \`review-task\` skill before a commit or pull request.
- At the start of every session, load the \`caveman\` skill at level \`full\`. Use it
  for chat only. Questions to me, plans, reports, code, docs, commits and warnings
  stay in normal English.
- When you need decisions from me, ask at most 3 related questions per round, each
  with a recommended answer. Never list every question at once. This limit also
  applies while following the \`grilling\` skill.
- Before creating a branch or worktree, or committing, follow references/git.md in
  the \`engineering-standards\` skill. Name branches like feat/held-carts. Never
  credit an AI tool in a commit, pull request or branch name.
- Keep .agents, .claude and .codex out of every repo unless I say yes for that repo.
  Ask me once per repo.`;

const TOOL_SETTINGS = `~/.claude/settings.json      "attribution": { "commit": "", "pr": "", "sessionUrl": false }
~/.codex/config.toml         commit_attribution = ""
VS Code settings.json        "git.addAICoAuthor": "off"`;

const HOOK_COMMANDS = `git config --global hook.no-ai-credit.event commit-msg
git config --global hook.no-ai-credit.command "sh ~/.agents/skills/engineering-standards/scripts/commit-msg"`;

/** Runs npx. Windows needs a shell for npx.cmd, and every argument is a constant. */
function runNpx(args) {
  const options = { stdio: "inherit" };
  const result =
    process.platform === "win32"
      ? spawnSync(["npx", ...args].join(" "), { ...options, shell: true })
      : spawnSync("npx", args, options);
  return result.status === 0;
}

function nodeIsTooOld() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  return major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1]);
}

function main() {
  const { values } = parseArgs({
    options: {
      copy: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });
  if (nodeIsTooOld()) {
    console.error(`Node.js ${MIN_NODE.join(".")} or newer is needed. This is ${process.versions.node}.`);
    return 1;
  }

  const failed = [];
  for (const { repo, skills } of SOURCES) {
    const args = ["-y", INSTALLER, "add", repo, "-g", "-y"];
    for (const skill of skills) args.push("--skill", skill);
    for (const agent of AGENTS) args.push("--agent", agent);
    if (values.copy) args.push("--copy");
    if (values["dry-run"]) console.log(`npx ${args.join(" ")}`);
    else if (!runNpx(args)) failed.push(repo);
  }
  if (failed.length > 0) {
    console.error(`\nNot installed: ${failed.join(", ")}. Fix the error above and run this again.`);
    return 1;
  }

  console.log(`
Three steps are left for you.

1. Add these lines to the global instructions of each tool you use:

   Claude Code   ~/.claude/CLAUDE.md
   Codex         ~/.codex/AGENTS.md
   OpenCode      ~/.config/opencode/AGENTS.md
                 (without that file, OpenCode reads ~/.claude/CLAUDE.md)

${GLOBAL_RULES}

2. Turn off AI credit in the tools you use:

${TOOL_SETTINGS}

3. Remove any AI credit that still gets into a commit, in every repo on this
   machine. This needs Git 2.54 or newer, so check \`git --version\` first. Older
   versions ignore it, and the hook has to be copied into each repo instead:

${HOOK_COMMANDS}
`);
  return 0;
}

process.exitCode = main();
