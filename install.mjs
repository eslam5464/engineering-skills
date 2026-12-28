#!/usr/bin/env node
// Asks what to install or remove, then does it for Claude Code, Codex and OpenCode.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

import { installs, isCommitted, recommendedChoices, withIgnoredPaths } from "./installer/choices.mjs";
import { closingSteps } from "./installer/closing-steps.mjs";
import { hasOtherSkillWithSameName, skillsToReplace, usesSharedFolder } from "./installer/on-disk.mjs";
import { askChoices, askToInstall, replaceWarning, summary } from "./installer/questions.mjs";
import {
  HOOK_SECTION,
  HOOK_SKILL,
  afterRemoval,
  askWhatToRemove,
  installedByUs,
  listArgs,
  removeArgs,
} from "./installer/removal.mjs";

const MIN_NODE = [22, 20];

class StoppedError extends Error {}

/** Runs npx. Windows needs a shell for npx.cmd, so arguments must be constants or checked names. */
function spawnNpx(args, options) {
  // The npx that started this passes its own package on to every npx below it, which
  // would then look for the skills tool in our package.
  const { npm_config_package, npm_config_call, ...env } = process.env;
  return process.platform === "win32"
    ? spawnSync(["npx", ...args].join(" "), { ...options, env, shell: true })
    : spawnSync("npx", args, { ...options, env });
}

function runNpx(args) {
  return spawnNpx(args, { stdio: "inherit" }).status === 0;
}

function nodeIsTooOld() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  return major < MIN_NODE[0] || (major === MIN_NODE[0] && minor < MIN_NODE[1]);
}

function isInGitRepo() {
  return spawnSync("git", ["rev-parse", "--git-dir"], { stdio: "ignore" }).status === 0;
}

function ignorePaths(paths) {
  if (paths.length === 0) return;
  const before = existsSync(".gitignore") ? readFileSync(".gitignore", "utf8") : "";
  const after = withIgnoredPaths(before, paths);
  if (after !== before) writeFileSync(".gitignore", after);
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

/**
 * Adds what the disk tells to the choices.
 *
 * @returns The choices, the commands, and the user's own skills that these replace.
 */
function planInstall(chosen, { copy, ownSource }) {
  // Without a list, every skill that is already there counts as the user's own.
  const installed = listInstalled(chosen.project) ?? [];
  const choices = { ...chosen, shared: usesSharedFolder(installed, ownSource) };
  const root = choices.project ? process.cwd() : homedir();
  return {
    choices,
    commands: installs(choices, { copy: copy || isCommitted(choices), ownSource }),
    replaced: skillsToReplace(choices, { root, installed, ownSource }),
  };
}

/** Asks what to install. Gives null when the user says no at the end. */
function askUser(options) {
  return withTerminal(async (ask) => {
    const chosen = await askChoices(ask, { project: options.project, isRepo: isInGitRepo() });
    const plan = planInstall(chosen, options);
    console.log(summary(plan.choices, plan.commands));
    return (await askToInstall(ask, plan.replaced)) ? plan : null;
  });
}

async function install(options) {
  const recommended = () => recommendedChoices({ project: options.project, isRepo: isInGitRepo() });
  const plan = options.yes ? planInstall(recommended(), options) : await askUser(options);
  if (plan === null) {
    console.log("Nothing was installed.");
    return 0;
  }

  const { choices, commands, replaced } = plan;
  if (options.yes && replaced.length > 0) {
    console.error(`${replaceWarning(replaced)}\nNothing was installed. Without --yes you can decide yourself.`);
    if (!options["dry-run"]) return 1;
  }

  if (options["dry-run"]) {
    for (const { args } of commands) console.log(`npx ${args.join(" ")}`);
    if (choices.ignore.length > 0) console.log(`Adds to .gitignore: ${choices.ignore.join(", ")}`);
  } else {
    const failed = commands.filter(({ args }) => !runNpx(args)).map(({ repo }) => repo);
    ignorePaths(choices.ignore);
    if (failed.length > 0) {
      console.error(`\nNot installed: ${failed.join(", ")}. Fix the error above and run this again.`);
      return 1;
    }
  }
  console.log(closingSteps(choices));
  return 0;
}

/** Lists the installed skills, or gives null when that fails. */
function listInstalled(project) {
  const result = spawnNpx(listArgs(project), { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  if (result.status !== 0) return null;
  try {
    const installed = JSON.parse(result.stdout);
    return Array.isArray(installed) ? installed : null;
  } catch {
    return null; // The callers say what could not be checked.
  }
}

function hasMachineHook() {
  const args = ["config", "--global", "--get-regexp", `^${HOOK_SECTION.replace(".", "\\.")}\\.`];
  return spawnSync("git", args, { stdio: "ignore" }).status === 0;
}

async function remove(options) {
  const place = options.project ? "in this project" : "on this computer";
  const installed = listInstalled(options.project);
  if (installed === null) {
    console.error("Could not list the installed skills. Nothing was removed.");
    return 1;
  }
  const found = installedByUs(installed, options.ownSource);
  const ours = found.filter(({ path }) => !hasOtherSkillWithSameName(path));
  const kept = found.filter((skill) => !ours.includes(skill)).map((skill) => skill.name);
  if (kept.length > 0) {
    console.log(`
Left alone: ${kept.join(", ")}. The .agents and .claude folders hold different skills with
this name, and removing one would delete both. Delete the one you do not want by hand.`);
  }
  if (ours.length === 0) {
    if (kept.length > 0) return 0;
    const hint = options.project ? "Without --project it looks on this computer." : "Add --project to look in this project.";
    console.log(`No skills from this repo's installer were found ${place}. ${hint}`);
    return 0;
  }

  const hasHook = !options.project && hasMachineHook();
  const names = options.yes
    ? ours.map((skill) => skill.name)
    : await withTerminal((ask) => askWhatToRemove(ask, ours, { hasHook }));
  if (names === null) {
    console.log("Nothing was removed.");
    return 0;
  }

  const args = removeArgs(names, options.project);
  const removesHook = hasHook && names.includes(HOOK_SKILL);
  if (options["dry-run"]) {
    if (removesHook) console.log(`git config --global --remove-section ${HOOK_SECTION}`);
    console.log(`npx ${args.join(" ")}`);
    return 0;
  }
  // The hook goes first. Without its script Git would refuse every commit.
  if (removesHook && spawnSync("git", ["config", "--global", "--remove-section", HOOK_SECTION]).status !== 0) {
    console.error(`Could not remove the Git setting ${HOOK_SECTION}. Nothing was removed.`);
    return 1;
  }
  runNpx(args);

  // The tool reports success even when it removed nothing, so look at the disk.
  const left = ours.filter(({ name, path }) => names.includes(name) && existsSync(path)).map((skill) => skill.name);
  if (left.length > 0) {
    console.error(`\nStill installed: ${left.join(", ")}. See the error above.`);
    if (removesHook) console.error(`The Git setting ${HOOK_SECTION} is already gone. Installing again shows how to set it.`);
    return 1;
  }
  console.log(afterRemoval(names, options.project));
  return 0;
}

async function main() {
  const { values } = parseArgs({
    options: {
      yes: { type: "boolean", short: "y", default: false },
      remove: { type: "boolean", default: false },
      project: { type: "boolean", default: false },
      copy: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  });
  if (nodeIsTooOld()) {
    console.error(`Node.js ${MIN_NODE.join(".")} or newer is needed. This is ${process.versions.node}.`);
    return 1;
  }
  if (!values.yes && !process.stdin.isTTY) {
    console.error("Nothing was changed, because nobody can answer the questions here.");
    const meaning = values.remove ? "remove everything that this installer added" : "accept every recommended answer";
    console.error(`Run this in a terminal, or add --yes to ${meaning}.`);
    return 1;
  }

  const options = { ...values, ownSource: process.env.ENGINEERING_SKILLS_SOURCE };
  return values.remove ? remove(options) : install(options);
}

try {
  process.exitCode = await main();
} catch (error) {
  if (!(error instanceof StoppedError) && error.name !== "AbortError") throw error;
  console.log("\nStopped. Nothing was changed.");
  process.exitCode = 130;
}
