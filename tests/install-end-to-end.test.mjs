// Runs the real command in a terminal, with a fake npx that creates, lists and removes
// skill folders. Nothing outside a temporary folder is touched.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { OWN_SKILLS } from "../installer/choices.mjs";

const INSTALL = fileURLToPath(new URL("../install.mjs", import.meta.url));
const TERMINAL = fileURLToPath(new URL("terminal.py", import.meta.url));
const OURS = "eslam5464/engineering-skills";

const FAKE_NPX = `#!${process.execPath}
const { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const args = process.argv.slice(2);
appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, passedOn: process.env.npm_config_package }) + "\\n");
const root = args.includes("-g") ? process.env.HOME : process.cwd();
const lock = join(root, "skills-lock.json");
const installed = existsSync(lock) ? JSON.parse(readFileSync(lock)) : {};
const values = (flag) => args.filter((_, index) => args[index - 1] === flag);
const action = args[2];
if (action === "list" && process.env.FAKE_LIST !== undefined) process.stdout.write(process.env.FAKE_LIST);
else if (action === "list") {
  const list = Object.entries(installed).map(([name, source]) => {
    const path = [".agents", ".claude"].map((folder) => join(root, folder, "skills", name)).find((path) => existsSync(path));
    return { name, source, path };
  });
  process.stdout.write(JSON.stringify(list.filter((skill) => skill.path)));
} else if (action === "check") {
  const edited = (process.env.FAKE_EDITED ?? "").split(",");
  const unknown = (process.env.FAKE_UNKNOWN ?? "").split(",");
  const known = Object.keys(installed).filter((name) => !unknown.includes(name));
  const report = known.map((name) => ({ name, status: "outdated", ...(edited.includes(name) && { modified: true }) }));
  process.stdout.write(JSON.stringify(report));
  // Like the real tool, which fails when something is outdated or edited.
  process.exitCode = 1;
} else if (process.env.FAKE_FAILS) process.exit(1);
else if (action === "add") {
  for (const name of values("--skill").filter((name) => name !== process.env.FAKE_MISSING)) {
    const path = join(root, ".agents", "skills", name);
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, "SKILL.md"), process.env.FAKE_VERSION ?? "v1");
    installed[name] = args[3];
  }
  writeFileSync(lock, JSON.stringify(installed));
} else if (action === "remove") {
  for (const name of Object.keys(installed).filter((name) => args.includes(name))) {
    for (const folder of [".agents", ".claude"]) rmSync(join(root, folder, "skills", name), { recursive: true, force: true });
    delete installed[name];
  }
  writeFileSync(lock, JSON.stringify(installed));
}
`;

/** Makes an empty home, a Git repo and the fake npx, and removes them afterward. */
function sandbox(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "installer-")));
  t.after(() => rmSync(root, { recursive: true }));
  const at = (path) => join(root, path);
  for (const folder of ["home", "project", "plain", "bin"]) mkdirSync(at(folder));
  writeFileSync(at("bin/npx"), FAKE_NPX);
  chmodSync(at("bin/npx"), 0o755);
  writeFileSync(at("log"), "");

  const env = {
    PATH: `${at("bin")}:${process.env.PATH}`,
    HOME: at("home"),
    GIT_CONFIG_GLOBAL: at("gitconfig"),
    FAKE_LOG: at("log"),
    npm_config_package: "engineering-skills",
  };
  const git = (...args) => spawnSync("git", args, { cwd: at("project"), env, encoding: "utf8" }).stdout;
  git("init", "-q");
  git("config", "--global", "user.name", "Mona");
  git("config", "--global", "user.email", "mona@example.com");

  return {
    at,
    git,
    read: (path) => readFileSync(at(path), "utf8"),
    write(path, text) {
      mkdirSync(dirname(at(path)), { recursive: true });
      writeFileSync(at(path), text);
    },
    /** Runs with answers typed in a terminal, or without a terminal when they are null. */
    run(answers, args = [], { cwd = "project", more = {} } = {}) {
      const command = answers === null ? [INSTALL, ...args] : [TERMINAL, answers, process.execPath, INSTALL, ...args];
      const program = answers === null ? process.execPath : "python3";
      const result = spawnSync(program, command, { cwd: at(cwd), env: { ...env, ...more }, encoding: "utf8", input: "" });
      return { code: result.status, text: result.stdout + result.stderr };
    },
    /** What the fake npx was asked to do, such as "add" or "remove". */
    calls(action) {
      const lines = readFileSync(at("log"), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
      return lines.filter(({ args }) => args[2] === action);
    },
    isLink: (path) => lstatSync(at(path), { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
  };
}

// The keys are in terminal.py. The answers: place, tools, skills by others, skills in Git, settings in Git, rules, install.
const NOTHING_BY_OTHERS = "||a||||";

test("Enter gives one home in the project", (t) => {
  const box = sandbox(t);
  const { code, text } = box.run(NOTHING_BY_OTHERS);
  assert.equal(code, 0, text);
  assert.ok(box.isLink("project/.claude/skills"));
  assert.equal(box.read("project/.claude/skills/plan-task/SKILL.md"), "v1");
  assert.match(box.read("project/AGENTS.md"), /engineering-skills:start [^]*plan-task[^]*engineering-skills:end/);
  assert.equal(box.read("project/CLAUDE.md"), "@AGENTS.md\n");

  box.git("add", ".");
  const files = box.git("ls-files");
  assert.match(files, /^\.agents\/skills\/plan-task\/SKILL\.md$/m);
  assert.match(files, /^\.agents\/\.gitattributes$/m);
  assert.doesNotMatch(files, /\.claude/);
  assert.equal(existsSync(box.at("home/.agents")), false);
});

test("a no at the end changes nothing", (t) => {
  const box = sandbox(t);
  assert.match(box.run("||a||||d").text, /Nothing was installed/);
  assert.equal(box.calls("add").length, 0);
  assert.equal(box.git("status", "--short"), "");
});

test("the outer npx's package is not passed on", (t) => {
  const box = sandbox(t);
  box.run("||as||||");
  const calls = box.calls("add");
  assert.deepEqual(calls.map(({ args }) => args[3]), [OURS, "mattpocock/skills"]);
  assert.ok(calls.every(({ passedOn }) => passedOn === undefined));
});

test("from a subfolder it uses the top of the project", (t) => {
  const box = sandbox(t);
  box.write("project/src/a.txt", "");
  assert.equal(box.run(null, ["--yes"], { cwd: "project/src" }).code, 0);
  assert.ok(existsSync(box.at("project/AGENTS.md")));
  assert.equal(existsSync(box.at("project/src/.agents")), false);
});

test("a computer install leaves the project alone and keeps other skills", (t) => {
  const box = sandbox(t);
  box.write("home/.claude/skills/mine/SKILL.md", "mine");
  // Place, tools, skills by others, install.
  assert.equal(box.run("d||a|").code, 0);
  assert.equal(box.git("status", "--short"), "");
  assert.ok(box.isLink("home/.claude/skills/plan-task"));
  assert.equal(box.read("home/.claude/skills/mine/SKILL.md"), "mine");
  assert.equal(box.run(null, ["--yes"], { cwd: "home" }).code, 0);
  assert.equal(existsSync(box.at("home/AGENTS.md")), false);
});

test("without Claude Code there is no link and no CLAUDE.md", (t) => {
  const box = sandbox(t);
  assert.equal(box.run("|sdds|a||||").code, 0);
  assert.equal(existsSync(box.at("project/.claude")), false);
  assert.equal(existsSync(box.at("project/CLAUDE.md")), false);
  assert.ok(existsSync(box.at("project/AGENTS.md")));
});

test("outside a repo there is no .gitignore", (t) => {
  const box = sandbox(t);
  assert.equal(box.run(null, ["--yes"], { cwd: "plain" }).code, 0);
  assert.equal(existsSync(box.at("plain/.gitignore")), false);
  assert.ok(box.isLink("plain/.claude/skills"));
});

test("--dry-run and a missing terminal change nothing", (t) => {
  const box = sandbox(t);
  assert.match(box.run(null, ["--yes", "--dry-run"]).text, /npx -y skills@/);
  for (const more of [[], ["--update"], ["--remove"]]) {
    const { code, text } = box.run(null, more);
    assert.equal(code, 1);
    assert.match(text, /Nothing was changed/);
  }
  assert.equal(box.git("status", "--short"), "");
  assert.equal(box.run(null, ["--project", "--global", "--yes"]).code, 1);
});

test("rules in an existing AGENTS.md and CLAUDE.md stay", (t) => {
  const box = sandbox(t);
  box.write("project/AGENTS.md", "# Shop\n\nMoney is in piasters.\n");
  box.write("project/CLAUDE.md", "Never rename bookings.\n");
  // One more answer than usual: add the import line.
  assert.equal(box.run("||a|||||").code, 0);
  assert.match(box.read("project/AGENTS.md"), /^# Shop\n\nMoney is in piasters\.\n\n<!-- engineering-skills:start/);
  assert.equal(box.read("project/CLAUDE.md"), "@AGENTS.md\n\nNever rename bookings.\n");
});

test("a no to the rules writes neither file", (t) => {
  const box = sandbox(t);
  assert.equal(box.run("||a|||d|").code, 0);
  assert.equal(existsSync(box.at("project/AGENTS.md")), false);
});

test("the user's own skill is replaced only after a clear yes", (t) => {
  const box = sandbox(t);
  box.write("project/.agents/skills/tdd/SKILL.md", "mine");
  // Enter would accept every later question too, so only this one can stop it.
  const stopped = box.run("||as|||||||").text;
  assert.match(stopped, /did not come from this installer[^]*\.agents\/skills\/tdd[^]*Nothing was installed/);
  assert.equal(box.run(null, ["--yes"]).code, 1);
  assert.equal(box.calls("add").length, 0);
  assert.equal(box.run("||as|||d||").code, 0);
  assert.equal(box.read("project/.agents/skills/tdd/SKILL.md"), "v1");
});

test("own skills in .claude/skills can move, or stay", (t) => {
  for (const [answer, isMoved] of [["", true], ["d", false]]) {
    const box = sandbox(t);
    box.write("project/.claude/skills/mine/SKILL.md", "mine");
    assert.equal(box.run(`||a|||${answer}||`).code, 0);
    assert.equal(box.read("project/.claude/skills/mine/SKILL.md"), "mine");
    assert.equal(existsSync(box.at("project/.agents/skills/mine")), isMoved);
    assert.equal(box.isLink("project/.claude/skills"), isMoved);
  }
});

test("links that Git tracks are untracked after a yes, also as Windows text files", (t) => {
  for (const isText of [false, true]) {
    const box = sandbox(t);
    box.write("project/.agents/skills/tdd/SKILL.md", "old");
    box.write("project/skills-lock.json", '{"tdd":"mattpocock/skills"}');
    mkdirSync(box.at("project/.claude/skills"), { recursive: true });
    if (isText) box.write("project/.claude/skills/tdd", "../../.agents/skills/tdd");
    else symlinkSync("../../.agents/skills/tdd", box.at("project/.claude/skills/tdd"));
    box.write("project/.claude/settings.json", "{}");
    box.git("add", ".");
    box.git("commit", "-qm", "old layout");
    // The settings are in Git already, so nothing is asked about them.
    const { code, text } = box.run("||as|||||");
    assert.equal(code, 0, text);
    assert.ok(box.isLink("project/.claude/skills"));
    assert.equal(box.read("project/.claude/skills/tdd/SKILL.md"), "v1");
    assert.equal(box.git("ls-files", ".claude/skills"), "");
    box.git("add", ".");
    const files = box.git("ls-files");
    assert.match(files, /\.claude\/settings\.json/);
    assert.doesNotMatch(files, /\.claude\/skills/);
  }
});

test("real copies from an older install become the link", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes"]);
  rmSync(box.at("project/.claude/skills"));
  box.write("project/.claude/skills/plan-task/SKILL.md", "v1");
  assert.equal(box.run(null, ["--update", "--yes"], { more: { FAKE_VERSION: "v2" } }).code, 0);
  assert.ok(box.isLink("project/.claude/skills"));
  assert.equal(box.read("project/.claude/skills/plan-task/SKILL.md"), "v2");
});

test("--update brings new versions and keeps edited skills", (t) => {
  const box = sandbox(t);
  box.run(NOTHING_BY_OTHERS);
  box.write("project/.agents/skills/plan-task/SKILL.md", "mine");
  const more = { FAKE_VERSION: "v2", FAKE_EDITED: "plan-task" };
  // Keep mine, update.
  const { code, text } = box.run("||", ["--update"], { more });
  assert.doesNotMatch(text, /Could not tell/);
  assert.equal(code, 0, text);
  assert.equal(box.read("project/.agents/skills/plan-task/SKILL.md"), "mine");
  assert.equal(box.read("project/.agents/skills/review-task/SKILL.md"), "v2");
  assert.equal(box.run("d|", ["--update"], { more }).code, 0);
  assert.equal(box.read("project/.agents/skills/plan-task/SKILL.md"), "v2");
});

test("--update never replaces a skill that it could not check", (t) => {
  const box = sandbox(t);
  box.run(NOTHING_BY_OTHERS);
  const more = { FAKE_VERSION: "v2", FAKE_UNKNOWN: "plan-task" };
  assert.match(box.run("||", ["--update"], { more }).text, /Could not tell whether you changed these skills: plan-task/);
  assert.equal(box.run(null, ["--update", "--yes"], { more }).code, 0);
  assert.equal(box.read("project/.agents/skills/plan-task/SKILL.md"), "v1");
  assert.equal(box.read("project/.agents/skills/review-task/SKILL.md"), "v2");
});

test("--update for the computer warns that changes are lost", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes", "--global"]);
  assert.match(box.run("d", ["--update"]).text, /Changes that you made inside them are lost[^]*Nothing was updated/);
});

test("--update shows new rules, and never overwrites edited ones unasked", (t) => {
  const box = sandbox(t);
  box.run(NOTHING_BY_OTHERS);
  // As if the section had been written by an older version.
  const older = box.read("project/AGENTS.md").replace(/start [0-9a-f]{8}/, "start 00000000").replace("at most 3", "at most 5");
  box.write("project/AGENTS.md", older);
  const kept = box.run("||", ["--update"]);
  assert.match(kept.text, /- - When you need decisions, ask at most 5[^]*\+ - When you need decisions, ask at most 3/);
  assert.match(box.read("project/AGENTS.md"), /at most 5/);
  assert.doesNotMatch(box.run("|", ["--update"]).text, /shared rules have changed/);

  box.write("project/AGENTS.md", older);
  box.run("d|", ["--update"]);
  assert.match(box.read("project/AGENTS.md"), /at most 3/);
});

test("--update without an install says so", (t) => {
  const box = sandbox(t);
  assert.match(box.run(null, ["--update", "--yes"]).text, /Run it without --update first/);
  assert.equal(box.calls("add").length, 0);
});

test("--link connects a fresh clone without a terminal", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes"]);
  box.git("add", ".");
  box.git("commit", "-qm", "skills");
  box.git("clone", "-q", ".", box.at("clone"));
  assert.equal(existsSync(box.at("clone/.claude")), false);
  assert.equal(box.run(null, ["--link"], { cwd: "clone" }).code, 0);
  assert.equal(box.read("clone/.claude/skills/plan-task/SKILL.md"), "v1");
  assert.equal(box.run(null, ["--link"], { cwd: "plain" }).code, 1);
});

test("only a clear yes removes, and the link goes with the last skill", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes"]);
  // Without names the skills tool could remove everything, so it must not even be asked.
  const nothing = box.run("|d", ["--remove"]).text;
  assert.match(nothing, /Nothing was removed/);
  assert.doesNotMatch(nothing, /This removes/);
  assert.equal(box.calls("remove").length, 0);
  assert.match(box.run("a|", ["--remove"]).text, /This removes: [^]*Nothing was removed/);
  assert.ok(existsSync(box.at("project/.agents/skills/plan-task")));
  assert.match(box.run("ddds|d", ["--remove"]).text, /Removed: plan-task/);
  assert.ok(box.isLink("project/.claude/skills"));
  assert.equal(box.run("a|d", ["--remove"]).code, 0);
  assert.equal(box.isLink("project/.claude/skills"), false);
});

test("removing leaves a different skill with the same name alone", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes", "--global"]);
  rmSync(box.at("home/.claude/skills/tdd"));
  box.write("home/.claude/skills/tdd/SKILL.md", "mine");
  assert.match(box.run(null, ["--remove", "--yes"]).text, /Left alone: tdd/);
  assert.equal(box.read("home/.claude/skills/tdd/SKILL.md"), "mine");
  assert.ok(box.calls("remove").every(({ args }) => !args.includes("tdd")));
});

test("the hook setting goes with its script, and only then", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes", "--global"]);
  box.git("config", "--global", "hook.no-ai-credit.event", "commit-msg");
  const settings = () => box.git("config", "--global", "--list");
  const tickHook = `${"d".repeat(OWN_SKILLS.indexOf("engineering-standards"))}s`;

  box.run("ds|d", ["--remove"]);
  assert.match(settings(), /hook\.no-ai-credit/);
  const failed = box.run(`${tickHook}|d`, ["--remove"], { more: { FAKE_FAILS: "1" } });
  assert.equal(failed.code, 1);
  assert.match(failed.text, /Still installed: engineering-standards[^]*is already gone/);
  assert.doesNotMatch(settings(), /hook/);
  assert.match(settings(), /user\.name=Mona/);
});

test("a list that cannot be read updates and removes nothing", (t) => {
  const box = sandbox(t);
  box.run(null, ["--yes"]);
  const before = box.calls("add").length;
  for (const FAKE_LIST of ["", "notice\n[]", "{}"]) {
    for (const action of ["--remove", "--update"]) {
      const { code, text } = box.run(null, [action, "--yes"], { more: { FAKE_LIST } });
      assert.equal(code, 1);
      assert.match(text, /Could not list/);
    }
  }
  assert.equal(box.calls("remove").length, 0);
  assert.equal(box.calls("add").length, before);
});

test("a failed install says what is missing", (t) => {
  const box = sandbox(t);
  const { code, text } = box.run(null, ["--yes"], { more: { FAKE_FAILS: "1" } });
  assert.equal(code, 1);
  assert.match(text, /Not installed: eslam5464\/engineering-skills/);
});

test("an edited skill that only Claude Code had is kept and becomes the shared one", (t) => {
  const box = sandbox(t);
  box.write("project/.claude/skills/plan-task/SKILL.md", "my edit");
  box.write("project/skills-lock.json", JSON.stringify({ "plan-task": OURS }));
  const { code, text } = box.run(null, ["--project", "--yes"], { more: { FAKE_EDITED: "plan-task" } });
  assert.equal(code, 0, text);
  assert.match(text, /plan-task/);
  assert.equal(box.read("project/.agents/skills/plan-task/SKILL.md"), "my edit");
  assert.equal(box.read("project/.claude/skills/plan-task/SKILL.md"), "my edit");
});

test("a computer install warns before it replaces a skill that only Claude Code had", (t) => {
  const box = sandbox(t);
  box.write("home/.claude/skills/plan-task/SKILL.md", "my edit");
  box.write("home/skills-lock.json", JSON.stringify({ "plan-task": OURS }));
  const { text } = box.run("d|||d");
  assert.match(text, /Changes that you made inside them are lost/);
  assert.equal(box.read("home/.claude/skills/plan-task/SKILL.md"), "my edit");
});

test("own skills that stay in .claude/skills stay in Git", (t) => {
  const box = sandbox(t);
  box.write("project/.claude/skills/deploy/SKILL.md", "deploy");
  box.write("project/.claude/skills/plan-task/SKILL.md", "my own");
  box.write("project/.agents/skills/tdd/SKILL.md", "v1");
  box.write("project/skills-lock.json", '{"tdd":"mattpocock/skills"}');
  symlinkSync("../../.agents/skills/tdd", box.at("project/.claude/skills/tdd"));
  box.git("add", ".");
  box.git("commit", "-qm", "old layout");
  const { code, text } = box.run("||as||d|||");
  assert.equal(code, 0, text);
  // Nothing of the user's may be staged as deleted, not even until the next "git add".
  assert.match(box.git("ls-files", ".claude/skills"), /plan-task\/SKILL\.md/);
  box.git("add", ".");
  const tracked = box.git("ls-files", ".claude/skills").trim().split("\n");
  assert.deepEqual(tracked, [".claude/skills/deploy/SKILL.md", ".claude/skills/plan-task/SKILL.md"], text);
});

test("a tracked link to the user's own folder stays in Git", (t) => {
  const box = sandbox(t);
  mkdirSync(box.at("project/tools/mine"), { recursive: true });
  mkdirSync(box.at("project/.claude"));
  symlinkSync("../tools", box.at("project/.claude/skills"));
  box.git("add", ".");
  box.git("commit", "-qm", "own link");
  const { text } = box.run("||as||||||");
  assert.doesNotMatch(text, /Stop tracking/);
  assert.equal(box.git("ls-files", ".claude/skills").trim(), ".claude/skills");
});

test("a full install into folders joined by hand loses nothing", (t) => {
  for (const [from, target] of [[".agents", ".claude"], [".claude", ".agents"]]) {
    const box = sandbox(t);
    box.write(`project/${target}/skills/mine/SKILL.md`, "mine");
    symlinkSync(target, box.at(`project/${from}`));
    const { code, text } = box.run(null, ["--project", "--yes"]);
    assert.equal(code, 0, text);
    for (const name of ["mine", ...OWN_SKILLS]) {
      for (const folder of [from, target]) assert.ok(existsSync(box.at(`project/${folder}/skills/${name}/SKILL.md`)), `${folder} ${name}`);
    }
  }
});

test("--link has no dry run", (t) => {
  const box = sandbox(t);
  box.write("project/.agents/skills/tdd/SKILL.md", "v1");
  assert.notEqual(box.run(null, ["--link", "--dry-run"]).code, 0);
  assert.equal(existsSync(box.at("project/.claude")), false);
});

test("a skill that its source no longer has is reported", (t) => {
  const box = sandbox(t);
  const { code, text } = box.run(null, ["--project", "--yes"], { more: { FAKE_MISSING: "plan-task" } });
  assert.notEqual(code, 0);
  assert.match(text, /plan-task from eslam5464\/engineering-skills/);
});

test("a folder below a home folder in Git is its own project", (t) => {
  const box = sandbox(t);
  spawnSync("git", ["init", "-q"], { cwd: box.at("home") });
  mkdirSync(box.at("home/work"));
  const { code, text } = box.run(null, ["--project", "--yes"], { cwd: "home/work" });
  assert.equal(code, 0, text);
  assert.ok(existsSync(box.at("home/work/.agents/skills/plan-task")));
  assert.equal(existsSync(box.at("home/.agents")), false);
});

test("removing never empties a folder outside the project", (t) => {
  const box = sandbox(t);
  box.run(null, ["--project", "--yes"]);
  rmSync(box.at("project/.claude/skills"));
  box.write("dotfiles/plan-task/SKILL.md", "v1");
  symlinkSync(box.at("dotfiles"), box.at("project/.claude/skills"));
  box.run(null, ["--remove", "--yes"]);
  assert.equal(box.read("dotfiles/plan-task/SKILL.md"), "v1");
});

test("a committed link that is a text file here becomes a normal file in Git", (t) => {
  const box = sandbox(t);
  box.write("project/AGENTS.md", "# Rules\n");
  symlinkSync("AGENTS.md", box.at("project/CLAUDE.md"));
  box.git("add", ".");
  box.git("commit", "-qm", "link");
  box.git("config", "core.symlinks", "false");
  rmSync(box.at("project/CLAUDE.md"));
  box.git("checkout", "--", "CLAUDE.md");
  assert.equal(box.run(null, ["--project", "--yes"]).code, 0);
  box.git("add", ".");
  assert.match(box.git("ls-files", "-s", "CLAUDE.md"), /^100644/);
  assert.equal(box.read("project/CLAUDE.md"), "@AGENTS.md\n");
});

test("rules.mjs write leaves an edited section alone", (t) => {
  const box = sandbox(t);
  box.run(null, ["--project", "--yes"]);
  const edited = box.read("project/AGENTS.md").replace("## How agents work here", "## Our way");
  box.write("project/AGENTS.md", edited);
  const script = box.at("project/rules.mjs");
  writeFileSync(script, readFileSync(new URL("../skills/setup-project/scripts/rules.mjs", import.meta.url)));
  assert.equal(spawnSync(process.execPath, [script, "write", box.at("project")]).status, 1);
  assert.equal(box.read("project/AGENTS.md"), edited);
});

test("empty folders in .claude/skills cause no warning, no exceptions and no missing link", (t) => {
  const box = sandbox(t);
  box.run(null, ["--project", "--yes"]);
  rmSync(box.at("project/.claude/skills"));
  mkdirSync(box.at("project/.claude/skills/handoff/agents"), { recursive: true });
  mkdirSync(box.at("project/.claude/skills/diagnosing-bugs/scripts"), { recursive: true });
  const { code, text } = box.run(null, ["--update", "--yes"]);
  assert.equal(code, 0, text);
  assert.doesNotMatch(text, /did not come from this installer/);
  assert.ok(box.isLink("project/.claude/skills"), text);
  assert.equal(box.read("project/.claude/skills/handoff/SKILL.md"), "v1");
  assert.doesNotMatch(box.read("project/.gitignore"), /skills\/\*|!/);
});

test("files keep their line endings in a clone on Windows", (t) => {
  const box = sandbox(t);
  writeFileSync(box.at("project/.gitattributes"), readFileSync(new URL("../.gitattributes", import.meta.url)));
  box.write("project/hook", "#!/bin/sh\nexit 0\n");
  box.git("add", ".");
  box.git("commit", "-qm", "hook");
  box.git("clone", "-q", "-c", "core.autocrlf=true", box.at("project"), box.at("clone"));
  assert.equal(box.read("clone/hook"), "#!/bin/sh\nexit 0\n");
});

test("Ctrl+C at a question changes nothing", (t) => {
  const box = sandbox(t);
  const { code, text } = box.run("||c");
  assert.equal(code, 130, text);
  assert.match(text, /Stopped\. Nothing was changed/);
  assert.equal(box.calls("add").length, 0);
});
