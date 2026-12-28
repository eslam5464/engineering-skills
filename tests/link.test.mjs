import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { describeLink, inspectClaude, linkClaude, moveOwnSkills, removeDeadLinks } from "../skills/setup-project/scripts/link.mjs";

/** Makes a project from paths and texts, with a skill "tdd" in .agents/skills. */
function project(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), "link-"));
  t.after(() => rmSync(root, { recursive: true }));
  for (const [path, text] of Object.entries({ ".agents/skills/tdd/SKILL.md": "shared", ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return { root, at: (path) => join(root, path) };
}

const isLink = (path) => lstatSync(path).isSymbolicLink();
const seen = (box) => readFileSync(box.at(".claude/skills/tdd/SKILL.md"), "utf8");

test("a missing folder becomes one link, and a second run changes nothing", (t) => {
  const box = project(t);
  assert.equal(linkClaude(box.root).kind, "folder");
  assert.ok(isLink(box.at(".claude/skills")));
  assert.equal(seen(box), "shared");
  assert.equal(linkClaude(box.root).kind, "linked");
});

test("without shared skills nothing is made", (t) => {
  const box = project(t);
  rmSync(box.at(".agents"), { recursive: true });
  assert.equal(linkClaude(box.root).kind, "nothing");
  assert.equal(existsSync(box.at(".claude")), false);
});

test("text files that Git wrote for links are replaced", (t) => {
  const each = project(t, { ".claude/skills/tdd": "../../.agents/skills/tdd" });
  assert.equal(linkClaude(each.root).kind, "folder");
  const whole = project(t, { ".claude/skills": "../.agents/skills" });
  assert.equal(linkClaude(whole.root).kind, "folder");
  assert.equal(seen(whole), "shared");
});

test("links, dead links and equal copies are replaced", (t) => {
  const box = project(t, { ".agents/skills/eli5/SKILL.md": "e", ".claude/skills/eli5/SKILL.md": "e" });
  symlinkSync("../../.agents/skills/tdd", box.at(".claude/skills/tdd"));
  symlinkSync("../../.agents/skills/gone", box.at(".claude/skills/gone"));
  assert.equal(linkClaude(box.root).kind, "folder");
  assert.deepEqual(readdirSync(box.at(".agents/skills")).sort(), ["eli5", "tdd"]);
});

test("the user's own skills keep the folder, and shared ones are linked into it", (t) => {
  const box = project(t, { ".claude/skills/mine/SKILL.md": "mine", ".claude/skills/notes.md": "n" });
  const result = linkClaude(box.root);
  assert.equal(result.kind, "each");
  assert.deepEqual(result.own.sort(), ["mine", "notes.md"]);
  assert.equal(readFileSync(box.at(".claude/skills/mine/SKILL.md"), "utf8"), "mine");
  assert.ok(isLink(box.at(".claude/skills/tdd")));
});

test("a different skill with the same name stays, unless it is an outdated copy", (t) => {
  const box = project(t, { ".claude/skills/tdd/SKILL.md": "mine" });
  assert.deepEqual(linkClaude(box.root).own, ["tdd"]);
  assert.equal(seen(box), "mine");
  assert.equal(linkClaude(box.root, { outdated: ["tdd"] }).kind, "folder");
  assert.equal(seen(box), "shared");
});

test("a link or file of the user's is never touched", (t) => {
  const box = project(t, { "elsewhere/x/SKILL.md": "x", ".claude/keep": "" });
  symlinkSync("../elsewhere", box.at(".claude/skills"));
  assert.equal(linkClaude(box.root).kind, "blocked");
  assert.ok(existsSync(box.at(".claude/skills/x/SKILL.md")));
  const file = project(t, { ".claude/skills": "my notes" });
  assert.equal(linkClaude(file.root).kind, "blocked");
});

test("own skills move only when nothing is overwritten", (t) => {
  const box = project(t, { ".claude/skills/mine/SKILL.md": "mine", ".claude/skills/tdd/SKILL.md": "other" });
  assert.deepEqual(moveOwnSkills(box.root, ["mine", "tdd"]), ["mine"]);
  assert.equal(readFileSync(box.at(".agents/skills/tdd/SKILL.md"), "utf8"), "shared");
  assert.ok(existsSync(box.at(".agents/skills/mine/SKILL.md")));
});

test("dead links go, and the folder link goes with the last skill", (t) => {
  const box = project(t);
  linkClaude(box.root);
  removeDeadLinks(box.root);
  assert.ok(isLink(box.at(".claude/skills")));
  rmSync(box.at(".agents/skills/tdd"), { recursive: true });
  removeDeadLinks(box.root);
  assert.equal(lstatSync(box.at(".claude/skills"), { throwIfNoEntry: false }), undefined);
});

/** Folders that people already joined by hand. Each holds the user's skill "mine". */
const JOINED = {
  ".agents/skills leads to .claude/skills": (at) => {
    mkdirSync(at(".agents"));
    symlinkSync("../.claude/skills", at(".agents/skills"));
  },
  ".agents leads to .claude": (at) => symlinkSync(".claude", at(".agents")),
  ".claude leads to .agents": (at) => {
    renameSync(at(".claude"), at(".agents"));
    symlinkSync(".agents", at(".claude"));
  },
  "one skill leads to .claude/skills": (at) => {
    mkdirSync(at(".agents/skills"), { recursive: true });
    symlinkSync("../../.claude/skills/mine", at(".agents/skills/mine"));
  },
};

for (const [name, join] of Object.entries(JOINED)) {
  test(`no skill is lost when ${name}`, (t) => {
    const box = project(t, { ".claude/skills/mine/SKILL.md": "mine" });
    rmSync(box.at(".agents"), { recursive: true });
    join(box.at);
    for (const outdated of [[], ["mine"]]) {
      linkClaude(box.root, { outdated });
      linkClaude(box.root, { keepFolder: true, outdated });
      for (const folder of [".agents", ".claude"]) {
        assert.equal(readFileSync(box.at(`${folder}/skills/mine/SKILL.md`), "utf8"), "mine");
      }
    }
  });
}

test("normal files are not read as links, and system files do not count", (t) => {
  const box = project(t, {
    ".claude/skills/.DS_Store": "\0\0\0Bud1",
    ".claude/skills/data.bin": "a\0b",
    ".claude/skills/README.md": "long text ".repeat(1000),
  });
  assert.deepEqual(inspectClaude(box.root).own.sort(), ["README.md", "data.bin"]);
  rmSync(box.at(".claude/skills/data.bin"));
  rmSync(box.at(".claude/skills/README.md"));
  assert.equal(linkClaude(box.root).kind, "folder");
});

test("a copy with an extra link inside is not the same", (t) => {
  const box = project(t, { ".claude/skills/tdd/SKILL.md": "shared" });
  symlinkSync("elsewhere", box.at(".claude/skills/tdd/refs"));
  assert.deepEqual(linkClaude(box.root).own, ["tdd"]);
  assert.ok(isLink(box.at(".claude/skills/tdd/refs")));
});

test("folders without files do not count as the user's skills", (t) => {
  const box = project(t, { ".claude/skills/tdd/agents/.DS_Store": "" });
  mkdirSync(box.at(".claude/skills/gone/scripts"), { recursive: true });
  assert.equal(linkClaude(box.root).kind, "folder");
  assert.equal(seen(box), "shared");
});

test("the message names what got no link, and why", (t) => {
  const box = project(t, {
    ".claude/skills/tdd/SKILL.md": "changed",
    ".claude/skills/mine/SKILL.md": "mine",
    ".agents/skills/eli5/SKILL.md": "e",
  });
  const text = describeLink(linkClaude(box.root));
  assert.doesNotMatch(text, /every skill/);
  assert.match(text, /only in \.claude\/skills: mine\./);
  assert.match(text, /Not linked: tdd\./);
  rmSync(box.at(".claude/skills/tdd"), { recursive: true });
  assert.match(describeLink(linkClaude(box.root)), /Linked every skill/);
});
