import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import {
  OTHER_SKILLS,
  OWN_SKILLS,
  gitignoreChanges,
  installs,
  parseNumbers,
  recommendedChoices,
  withIgnoredPaths,
} from "../installer/choices.mjs";
import { closingSteps } from "../installer/closing-steps.mjs";
import { installedByUs } from "../installer/on-disk.mjs";
import { askChoices, askIsProject, askTypedYes, askYes, difference } from "../installer/questions.mjs";
import { areNew, findSection, sharedRules, withSection } from "../skills/setup-project/scripts/rules.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

/** Answers questions from a list, and keeps what was asked. */
function answering(...answers) {
  const asked = [];
  const ask = async (text) => {
    asked.push(text);
    assert.ok(answers.length > 0, `No answer left for: ${text}`);
    return answers.shift();
  };
  return { ask, asked };
}

const PROJECT = { isProject: true, isRepo: true, areSettingsDecided: false };

test("Enter everywhere gives the recommended choices", async () => {
  assert.deepEqual(await askChoices(answering("", "", "", "").ask, PROJECT), recommendedChoices());
});

test("the project is recommended, with pros and cons of both", async () => {
  const { ask, asked } = answering("");
  assert.equal(await askIsProject(ask, "/shop"), true);
  assert.match(asked[0], /1\. Only in this project \(recommended\)[^]*\+ [^]*- [^]*2\. On this computer[^]*\+ [^]*- /);
  assert.equal(await askIsProject(answering("2").ask, "/shop"), false);
});

test("Git is asked about only where it matters", async () => {
  const no = await askChoices(answering("1", "none", "2", "2").ask, PROJECT);
  assert.deepEqual(no, { agents: ["claude-code"], isProject: true, others: [], shareSkills: false, shareSettings: true });
  const decided = answering("", "", "");
  assert.equal((await askChoices(decided.ask, { ...PROJECT, areSettingsDecided: true })).shareSettings, null);
  const computer = answering("", "");
  await askChoices(computer.ask, { ...PROJECT, isProject: false });
  assert.equal(computer.asked.length, 2);
});

test("an answer that makes no sense is asked again", async () => {
  const { ask, asked } = answering("9", "x", "1-3", "2", "1", "", "");
  assert.deepEqual((await askChoices(ask, PROJECT)).agents, ["codex"]);
  assert.equal(asked.length, 7);
});

test("numbers can be split by commas or spaces, in any order", () => {
  assert.deepEqual(parseNumbers(" 3, 1 1", 3), [0, 2]);
  assert.equal(parseNumbers("0", 3), null);
  assert.equal(parseNumbers(",", 3), null);
  assert.equal(parseNumbers("1.5", 3), null);
});

test("skills are on until the user leaves them out", async () => {
  const position = (name) => OTHER_SKILLS.findIndex((skill) => skill.name === name) + 1;
  const all = OTHER_SKILLS.map((skill) => skill.name);
  const choose = async (answer) => (await askChoices(answering("", answer, "", "").ask, PROJECT)).others;
  assert.deepEqual(await choose(""), all);
  assert.deepEqual(await choose(String(position("caveman"))), all.filter((name) => name !== "caveman"));
  // grill-with-docs cannot work without grilling.
  const rest = all.filter((name) => !["grilling", "grill-with-docs"].includes(name));
  assert.deepEqual(await choose(String(position("grilling"))), rest);
  assert.deepEqual(await choose("None"), []);
});

test("only a clear answer decides", async () => {
  assert.equal(await askYes(answering("").ask, "Go?"), true);
  assert.equal(await askYes(answering("maybe", "n").ask, "Go?"), false);
  assert.equal(await askTypedYes(answering("").ask, "Lose it?"), false);
  assert.equal(await askTypedYes(answering("yes").ask, "Lose it?"), true);
});

test("installs write one real copy, and only a computer install is global", () => {
  const names = [...OWN_SKILLS, "tdd"];
  const project = installs({ isProject: true, names });
  assert.deepEqual(project.map(({ repo }) => repo), ["eslam5464/engineering-skills", "mattpocock/skills"]);
  for (const { args } of project) {
    assert.ok(args.includes("--copy") && !args.includes("-g"));
    assert.deepEqual(args.filter((_, index) => args[index - 1] === "--agent"), ["universal"]);
  }
  assert.ok(installs({ isProject: false, names }).every(({ args }) => args.includes("-g")));
});

test(".gitignore follows the choices and keeps other lines", () => {
  const shared = gitignoreChanges({ shareSkills: true, shareSettings: false });
  assert.equal(withIgnoredPaths("dist\n.agents\nskills-lock.json\n", shared), "dist\n.claude/\n.codex/\n");
  const alone = gitignoreChanges({ shareSkills: false, shareSettings: true });
  assert.equal(withIgnoredPaths("dist", alone), "dist\n.claude/skills\n.agents/\nskills-lock.json\n");
  assert.equal(withIgnoredPaths("a\r\n", { add: [".codex/"], drop: [] }), "a\r\n.codex/\r\n");
  assert.equal(withIgnoredPaths("/.codex\n", { add: [".codex/"], drop: [] }), "/.codex\n");
});

test("the closing steps match the choices", () => {
  const project = closingSteps({ agents: ["claude-code"], isProject: true });
  assert.match(project, /install -m 755 \.agents\/skills\/engineering-standards/);
  assert.doesNotMatch(project, /--global|\.codex|undefined/);
  assert.match(closingSteps({ agents: ["codex"], isProject: false }), /sh ~\/\.agents\/skills\/engineering-standards/);
});

test("the shared rules name only installed skills", () => {
  assert.match(sharedRules({ skills: ["caveman", "grilling"], isProject: true }), /caveman[^]*grilling[^]*link\.mjs/);
  assert.doesNotMatch(sharedRules({ skills: [], isProject: false }), /caveman|grilling|link\.mjs|false|undefined/);
});

test("the section is found, replaced in place, and knows when it was edited", () => {
  const text = withSection("# Shop\r\n\r\nMine.\r\n", "one\ntwo");
  assert.match(text, /^# Shop\r\n\r\nMine\.\r\n\r\n<!-- engineering-skills:start [^]*\r\none\r\ntwo\r\n<!-- /);
  assert.equal(findSection(text).isEdited, false);

  const edited = `${text.replace("two", "two, but mine")}After.\r\n`;
  const section = findSection(edited);
  assert.equal(section.isEdited, true);
  assert.equal(areNew(section, "one\ntwo"), false);
  assert.equal(areNew(section, "three"), true);

  const kept = withSection(edited, section.body, "three");
  assert.match(kept, /two, but mine[^]*After\.\r\n$/);
  assert.equal(areNew(findSection(kept), "three"), false);
  assert.throws(() => findSection(text.replace("engineering-skills:end", "")), /Add that line/);
});

test("the difference shows only changed lines", () => {
  assert.equal(difference("a\nb", "a\nc"), "- b\n+ c");
});

test("only what this installer adds counts as ours", () => {
  const installed = [
    { name: "plan-task", source: "eslam5464/engineering-skills" },
    { name: "eli5", source: "DreambigOu/ELI5" },
    { name: "tdd", source: "someone/else" },
    { name: "caveman", source: null },
    { name: "triage", source: "mattpocock/skills" },
    { name: "bad & name", source: "eslam5464/engineering-skills" },
  ];
  assert.deepEqual(installedByUs(installed).map((skill) => skill.name), ["plan-task", "eli5"]);
});

test("the list of our own skills is complete", () => {
  assert.deepEqual(readdirSync(new URL("../skills", import.meta.url)).sort(), OWN_SKILLS);
});

test("the package holds every file that the installer loads", () => {
  assert.deepEqual(JSON.parse(read("package.json")).files, ["install.mjs", "installer", "skills/setup-project/scripts"]);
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

test("one Windows line ending does not change the other lines", () => {
  const before = "# A\r\nb\nc\nd\n";
  assert.ok(withSection(before, "rule").startsWith("# A\r\nb\nc\nd\n"));
  assert.doesNotMatch(withSection("a\r\nb\r\n", "one\ntwo"), /[^\r]\n/);
});
