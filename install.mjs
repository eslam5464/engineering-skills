#!/usr/bin/env node
// Asks what to install, update or remove, then does it for Claude Code, Codex and OpenCode.
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

import { remove } from "./installer/removal.mjs";
import { install, link, update } from "./installer/setup.mjs";

const MIN_NODE = [22, 20];

const HELP = `Usage: npx github:eslam5464/engineering-skills [options]

Without options it asks where and what to install.

  --update    Update the skills, the shared rules and the link
  --link      Only connect Claude Code to .agents/skills, such as after cloning
  --remove    Remove skills that this command installed
  --project   Use this project, without asking
  --global    Use this computer, for all projects
  --yes       Accept every recommended answer. With --remove, remove them all
  --dry-run   Show what would happen
  --help      Show this text`;

class StoppedError extends Error {}

function nodeIsTooOld() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  return major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1]);
}

/**
 * Lets `work` ask questions in the terminal.
 *
 * Throws StoppedError when the user closes the input, because the pending question
 * would otherwise never be answered.
 */
async function withTerminal(work) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const closed = new Promise((_, reject) => {
    terminal.once("close", () => reject(new StoppedError()));
  });
  closed.catch(() => {}); // Closing after the last answer is not an error.
  const ask = (text) => Promise.race([terminal.question(text), closed]);
  try {
    return await work(ask);
  } finally {
    terminal.close();
  }
}

function readOptions() {
  const flag = { type: "boolean", default: false };
  const { values } = parseArgs({
    options: {
      update: flag,
      link: flag,
      remove: flag,
      project: flag,
      global: flag,
      yes: { ...flag, short: "y" },
      "dry-run": flag,
      help: { ...flag, short: "h" },
    },
  });
  return { ...values, ownSource: process.env.ENGINEERING_SKILLS_SOURCE };
}

function wrongCombination(options) {
  if (options.project && options.global) return "Use --project or --global, not both.";
  if (options.link && options["dry-run"]) return "--link has no --dry-run. It only makes a link and never deletes a skill.";
  const actions = ["update", "link", "remove"].filter((name) => options[name]);
  return actions.length > 1 ? `Use only one of ${actions.map((name) => `--${name}`).join(", ")}.` : null;
}

async function main() {
  const options = readOptions();
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  const wrong = wrongCombination(options);
  if (wrong !== null) {
    console.error(wrong);
    return 1;
  }
  if (nodeIsTooOld()) {
    console.error(`Node.js ${MIN_NODE.join(".")} or newer is needed. This is ${process.versions.node}.`);
    return 1;
  }
  if (options.link) return link(options);
  if (!options.yes && !process.stdin.isTTY) {
    const meaning = options.remove ? "remove everything that this installer added" : "accept every recommended answer";
    console.error("Nothing was changed, because nobody can answer the questions here.");
    console.error(`Run this in a terminal, or add --yes to ${meaning}.`);
    return 1;
  }

  const action = options.remove ? remove : options.update ? update : install;
  return options.yes ? action(null, options) : withTerminal((ask) => action(ask, options));
}

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof StoppedError) && error.name !== "AbortError") throw error;
  console.log("\nStopped. Nothing was changed.");
  process.exitCode = 130;
}
