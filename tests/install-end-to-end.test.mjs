// Runs the real command in a terminal, with a fake npx that keeps a list of
// installed skills in a file. Nothing outside a temporary folder is touched.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const INSTALL = fileURLToPath(new URL("../install.mjs", import.meta.url));
const TERMINAL = fileURLToPath(new URL("terminal.py", import.meta.url));
const OURS = "eslam5464/engineering-skills";

const FAKE_NPX = `#!${process.execPath}
const { appendFileSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const args = process.argv.slice(2);
appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, passedOn: process.env.npm_config_package }) + "\\n");
if (args[2] === "list") process.stdout.write(process.env.FAKE_LIST ?? readFileSync(process.env.FAKE_INSTALLED, "utf8"));
if (args[2] === "remove" && !process.env.FAKE_FAILS) {
  for (const skill of JSON.parse(readFileSync(process.env.FAKE_INSTALLED, "utf8"))) {
    if (args.includes(skill.name)) rmSync(skill.path, { recursive: true });
  }
}
`;

/** Makes an empty home, a Git repo and the fake npx, and removes them afterward. */
function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), "installer-"));
  t.after(() => rmSync(root, { recursive: true }));
  const place = (name) => join(root, name);
  for (const folder of ["home", "project", "bin"]) mkdirSync(place(folder));
  writeFileSync(place("bin/npx"), FAKE_NPX);
  chmodSync(place("bin/npx"), 0o755);
  writeFileSync(place("log"), "");
  writeFileSync(place("installed"), "[]");

  const env = {
    PATH: `${place("bin")}:${process.env.PATH}`,
    HOME: place("home"),
    GIT_CONFIG_GLOBAL: place("gitconfig"),
    FAKE_LOG: place("log"),
    FAKE_INSTALLED: place("installed"),
    npm_config_package: "engineering-skills",
  };
  const git = (...args) => spawnSync("git", args, { cwd: place("project"), env, encoding: "utf8" });
  git("init", "-q");

  const installed = [];
  return {
    place,
    git,
    env,
    addSkill(name, { source = OURS, folder = "home/.agents/skills", text = "ours" } = {}) {
      const path = place(join(folder, name));
      mkdirSync(path, { recursive: true });
      writeFileSync(join(path, "SKILL.md"), text);
      if (source !== null) installed.push({ name, source, path });
      writeFileSync(place("installed"), JSON.stringify(installed));
      return path;
    },
    run(answers, args = [], { cwd = "project", more = {} } = {}) {
      const command = answers === null ? [INSTALL, ...args] : [TERMINAL, answers, process.execPath, INSTALL, ...args];
      const program = answers === null ? process.execPath : "python3";
      const result = spawnSync(program, command, { cwd: place(cwd), env: { ...env, ...more }, encoding: "utf8", input: "" });
      return { code: result.status, text: result.stdout + result.stderr };
    },
    /** What the fake npx was asked to do, such as "add" or "remove". */
    calls(action) {
      const lines = readFileSync(place("log"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
      return lines.filter(({ args }) => args[2] === action);
    },
  };
}

test("a no at the end installs nothing", (t) => {
  const box = sandbox(t);
  assert.match(box.run("||0|n").text, /Nothing was installed/);
  assert.equal(box.calls("add").length, 0);
});

test("a yes installs, without the outer npx's package", (t) => {
  const box = sandbox(t);
  assert.equal(box.run("||1|", ["--copy"]).code, 0);
  const calls = box.calls("add");
  assert.deepEqual(calls.map(({ args }) => args[3]), [OURS, "mattpocock/skills"]);
  assert.ok(calls.every(({ args, passedOn }) => args.includes("--copy") && passedOn === undefined));
});

test("a project install writes .gitignore, but only in a repo", (t) => {
  const box = sandbox(t);
  assert.equal(box.run("|0||", ["--project"]).code, 0);
  assert.match(readFileSync(box.place("project/.gitignore"), "utf8"), /skills-lock\.json/);
  assert.equal(box.run(null, ["--project", "--yes"], { cwd: "home" }).code, 0);
  assert.equal(existsSync(box.place("home/.gitignore")), false);
});

test("--dry-run changes nothing", (t) => {
  const box = sandbox(t);
  box.addSkill("plan-task");
  assert.match(box.run(null, ["--yes", "--dry-run", "--project"]).text, /npx -y skills@/);
  assert.match(box.run(null, ["--yes", "--dry-run", "--remove"]).text, /remove plan-task/);
  assert.equal(box.calls("add").length + box.calls("remove").length, 0);
  assert.equal(existsSync(box.place("project/.gitignore")), false);
});

test("the user's own skill is replaced only after a typed yes", (t) => {
  const box = sandbox(t);
  box.addSkill("tdd", { source: null, folder: "home/.claude/skills", text: "mine" });
  const stopped = box.run("||1|");
  assert.match(stopped.text, /did not come from this installer[^]*\.claude\/skills\/tdd/);
  assert.equal(box.run(null, ["--yes"]).code, 1);
  assert.equal(box.calls("add").length, 0);

  assert.equal(box.run("||1|yes").code, 0);
  assert.equal(box.calls("add").length, 2);
});

test("updating our own skills needs no warning", (t) => {
  const box = sandbox(t);
  box.addSkill("plan-task");
  box.addSkill("tdd", { source: "mattpocock/skills" });
  assert.doesNotMatch(box.run("||1|").text, /did not come from/);
  assert.equal(box.calls("add").length, 2);
});

test("a link that Git wrote as a text file counts as the skill it points to", (t) => {
  const box = sandbox(t);
  const folder = "project/.agents/skills";
  box.addSkill("tdd", { source: "mattpocock/skills", folder });
  box.addSkill("eli5", { source: "dreambigou/eli5", folder });
  mkdirSync(box.place("project/.claude/skills"), { recursive: true });
  for (const name of ["tdd", "eli5"]) {
    writeFileSync(box.place(`project/.claude/skills/${name}`), `../../.agents/skills/${name}`);
  }

  const result = box.run("1|2|1|3|");
  assert.equal(result.code, 0);
  assert.doesNotMatch(result.text, /did not come from/);
  // The old version in .agents is updated too, and nothing in Git is a link.
  for (const { args } of box.calls("add")) assert.ok(args.includes("universal") && args.includes("--copy"));
  assert.doesNotMatch(box.run("|", ["--remove", "--project"]).text, /Left alone/);
});

test("a text file that is no link is the user's own", (t) => {
  const box = sandbox(t);
  mkdirSync(box.place("home/.claude/skills"), { recursive: true });
  writeFileSync(box.place("home/.claude/skills/tdd"), "my notes");
  assert.match(box.run("||1|").text, /did not come from this installer/);
  assert.equal(box.calls("add").length, 0);
});

test("only a typed yes removes", (t) => {
  const box = sandbox(t);
  const path = box.addSkill("plan-task");
  assert.match(box.run("|", ["--remove"]).text, /Nothing was removed/);
  assert.ok(existsSync(path));
  assert.match(box.run("|yes", ["--remove"]).text, /Removed: plan-task/);
  assert.equal(existsSync(path), false);
});

test("the user's own skill with the same name is left alone", (t) => {
  const box = sandbox(t);
  box.addSkill("plan-task");
  box.addSkill("tdd", { source: "mattpocock/skills" });
  const mine = box.addSkill("tdd", { source: null, folder: "home/.claude/skills", text: "mine" });
  const { text } = box.run("|yes", ["--remove"]);
  assert.match(text, /Left alone: tdd/);
  assert.deepEqual(box.calls("remove").map(({ args }) => args.slice(3, 5)), [["plan-task", "-y"]]);
  assert.ok(existsSync(mine));
});

test("the hook setting goes with its script, and only then", (t) => {
  const box = sandbox(t);
  box.addSkill("engineering-standards");
  box.addSkill("plan-task");
  box.git("config", "--global", "hook.no-ai-credit.event", "commit-msg");
  box.git("config", "--global", "user.name", "Mona");
  const settings = () => box.git("config", "--global", "--list").stdout;

  box.run("2|yes", ["--remove"]);
  assert.match(settings(), /hook\.no-ai-credit/);
  box.addSkill("plan-task");
  const failed = box.run("1|yes", ["--remove"], { more: { FAKE_FAILS: "1" } });
  assert.equal(failed.code, 1);
  assert.match(failed.text, /Still installed: engineering-standards[^]*is already gone/);
  assert.equal(settings(), "user.name=Mona\n");
});

test("a list that cannot be read removes nothing", (t) => {
  const box = sandbox(t);
  box.addSkill("plan-task");
  for (const FAKE_LIST of ["", "notice\n[]", "{}"]) {
    const result = box.run(null, ["--remove", "--yes"], { more: { FAKE_LIST } });
    assert.equal(result.code, 1);
    assert.match(result.text, /Could not list/);
  }
  assert.equal(box.calls("remove").length, 0);
});
