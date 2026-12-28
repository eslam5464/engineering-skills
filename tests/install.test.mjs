import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import {
  OTHER_SKILLS,
  OWN_SKILLS,
  PERSONAL_PATHS,
  installs,
  parseNumbers,
  recommendedChoices,
  skillsFolder,
  withIgnoredPaths,
} from "../installer/choices.mjs";
import { closingSteps } from "../installer/closing-steps.mjs";
import { askChoices, askToInstall } from "../installer/questions.mjs";
import { askWhatToRemove, installedByUs, removeArgs } from "../installer/removal.mjs";

const ALL_OTHERS = OTHER_SKILLS.map((skill) => skill.name);
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/** Answers questions from a list, and keeps what was asked. */
function answering(...answers) {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    assert.ok(answers.length > 0, `No answer left for: ${text}`);
    return answers.shift();
  };
  return { ask, asked, left: answers };
}

test("Enter everywhere gives the recommended choices", async () => {
  const { ask } = answering("", "", "");
  assert.deepEqual(await askChoices(ask, { isRepo: true }), recommendedChoices());
});

test("one tool, and no skills by other people", async () => {
  const { ask } = answering("1", "1", "0");
  const choices = await askChoices(ask, { isRepo: true });
  assert.deepEqual(choices, { agents: ["claude-code"], project: false, others: [], ignore: [] });
  assert.equal(installs(choices).length, 1);
});

test("a project install asks what belongs in the repo", async () => {
  const expected = { 1: PERSONAL_PATHS, 2: [".agents/", ".claude/", ".codex/"], 3: [] };
  for (const [answer, ignore] of Object.entries(expected)) {
    const { ask } = answering("", "2", "", answer);
    const choices = await askChoices(ask, { isRepo: true });
    assert.equal(choices.project, true);
    assert.deepEqual(choices.ignore, ignore);
  }
});

test("--project skips the place, and outside a repo nothing is ignored", async () => {
  const { ask, asked } = answering("", "");
  const choices = await askChoices(ask, { project: true, isRepo: false });
  assert.equal(asked.length, 2);
  assert.deepEqual(choices.ignore, []);
});

test("an answer that makes no sense is asked again", async () => {
  const { ask, asked } = answering("9", "x", "1-3", "2", "3", "1", "0");
  const choices = await askChoices(ask, { isRepo: true });
  assert.deepEqual(choices.agents, ["codex"]);
  assert.equal(asked.length, 7);
});

test("numbers can be split by commas or spaces, in any order", () => {
  assert.deepEqual(parseNumbers(" 3, 1 1", 3), [0, 2]);
  assert.equal(parseNumbers("0", 3), null);
  assert.equal(parseNumbers(",", 3), null);
  assert.equal(parseNumbers("1.5", 3), null);
});

test("a skill brings the ones it cannot work without", async () => {
  const position = String(ALL_OTHERS.indexOf("grill-with-docs") + 1);
  const { ask } = answering("", "", position);
  const { others } = await askChoices(ask, { isRepo: true });
  assert.deepEqual(others, ["grilling", "domain-modeling", "grill-with-docs"]);
});

test("only a clear answer decides the last question", async () => {
  assert.equal(await askToInstall(answering("").ask), true);
  assert.equal(await askToInstall(answering("maybe", "n").ask), false);
  assert.equal(await askToInstall(answering("").ask, ["/home/me/.claude/skills/tdd"]), false);
  assert.equal(await askToInstall(answering("yes").ask, ["/home/me/.claude/skills/tdd"]), true);
});

test("only a computer install is global", () => {
  assert.ok(installs(recommendedChoices()).every(({ args }) => args.includes("-g")));
  assert.ok(installs(recommendedChoices({ project: true })).every(({ args }) => !args.includes("-g")));
});

test("the closing steps match the choices", () => {
  const all = closingSteps(recommendedChoices());
  assert.match(all, /sh ~\/\.agents\/skills\/engineering-standards/);
  assert.match(all, /load the `caveman` skill/);

  const claude = closingSteps({ agents: ["claude-code"], project: false, others: [], ignore: [] });
  assert.match(claude, /sh ~\/\.claude\/skills\/engineering-standards/);
  assert.doesNotMatch(claude, /caveman|grilling|\.codex\/|OpenCode|undefined/);

  const project = closingSteps(recommendedChoices({ project: true }));
  assert.doesNotMatch(project, /--global/);
  assert.equal(skillsFolder({ agents: ["codex"], project: true }), ".agents/skills");
});

test(".gitignore gets only the missing lines", () => {
  assert.equal(withIgnoredPaths("dist\n.claude\n", [".claude/", ".codex/"]), "dist\n.claude\n.codex/\n");
  assert.equal(withIgnoredPaths("dist", [".codex/"]), "dist\n.codex/\n");
  assert.equal(withIgnoredPaths("", [".codex/"]), ".codex/\n");
  assert.equal(withIgnoredPaths(".codex/\n", [".codex/"]), ".codex/\n");
});

const INSTALLED = [
  { name: "plan-task", source: "eslam5464/engineering-skills" },
  { name: "engineering-standards", source: "eslam5464/engineering-skills" },
  { name: "eli5", source: "DreambigOu/ELI5" },
  { name: "tdd", source: "someone/else" },
  { name: "caveman", source: null },
  { name: "triage", source: "mattpocock/skills" },
  { name: "bad & name", source: "eslam5464/engineering-skills" },
];

test("removal finds only what this installer adds", () => {
  const names = installedByUs(INSTALLED).map((skill) => skill.name);
  assert.deepEqual(names, ["plan-task", "engineering-standards", "eli5"]);
});

test("removal needs a typed yes", async () => {
  const ours = installedByUs(INSTALLED);
  const situation = { hasHook: false };
  assert.deepEqual(await askWhatToRemove(answering("3", "yes").ask, ours, situation), ["eli5"]);
  assert.equal(await askWhatToRemove(answering("", "").ask, ours, situation), null);
  assert.equal(await askWhatToRemove(answering("7", "1", "n").ask, ours, situation), null);
});

test("removal mentions the hook only when its script goes", async () => {
  const ours = installedByUs(INSTALLED);
  const withStandards = answering("2", "no");
  await askWhatToRemove(withStandards.ask, ours, { hasHook: true });
  assert.match(withStandards.asked[1], /hook\.no-ai-credit/);

  const without = answering("1", "no");
  await askWhatToRemove(without.ask, ours, { hasHook: true });
  assert.doesNotMatch(without.asked[1], /hook/);
  assert.ok(removeArgs(["eli5"], false).includes("-g"));
  assert.ok(!removeArgs(["eli5"], true).includes("-g"));
});

test("without a terminal nothing happens", () => {
  for (const more of [[], ["--remove"]]) {
    const script = new URL("../install.mjs", import.meta.url).pathname;
    const result = spawnSync(process.execPath, [script, ...more], { encoding: "utf8", input: "\n\n\n" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Nothing was changed/);
  }
});

test("the list of our own skills is complete", () => {
  assert.deepEqual(readdirSync(new URL("../skills", import.meta.url)).sort(), OWN_SKILLS);
});

test("the README and the agent's table list the same skills", () => {
  const readme = read("README.md");
  const table = read("skills/engineering-standards/references/missing-skills.md");
  for (const { name, repo } of OTHER_SKILLS) {
    assert.ok(table.includes(`| \`${name}\` | ${repo} |`), `missing-skills.md: ${name}`);
    assert.ok(readme.split("\n").some((line) => line.includes(`\`${name}\``) && line.includes(repo)), `README.md: ${name}`);
  }
  assert.equal(table.match(/^\| `/gm).length, OTHER_SKILLS.length);
});
