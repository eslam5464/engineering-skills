// Installs and updates: first asks everything, then changes something.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

import {
  claudeFile,
  areNew,
  findSection,
  readAgents,
  sharedRules,
  writeRules,
} from "../skills/setup-project/scripts/rules.mjs";
import { describeLink, inspectClaude, isReversed, linkClaude, moveOwnSkills } from "../skills/setup-project/scripts/link.mjs";
import {
  CLAUDE,
  LINK_PATH,
  OWN_SKILLS,
  SETTINGS_PATHS,
  SKILL_PATHS,
  gitignoreChanges,
  installs,
  recommendedChoices,
  withIgnoredPaths,
} from "./choices.mjs";
import { closingSteps } from "./closing-steps.mjs";
import { installedByUs, isClaudeCopy, skillsInTheWay } from "./on-disk.mjs";
import {
  askChoices,
  askIsProject,
  askKeepEdited,
  askOne,
  askTypedYes,
  askYes,
  difference,
  replaceWarning,
} from "./questions.mjs";
import {
  checkEdited,
  isIgnored,
  isTracked,
  listInstalled,
  repoRoot,
  runNpx,
  trackedEntries,
  untrack,
} from "./system.mjs";

/**
 * Gives the project here: the top of the Git repo, or the current folder.
 *
 * Some people keep their home folder in Git. A folder below it is then its own project.
 */
export function projectRoot() {
  const top = repoRoot();
  return top === null || resolve(top) === resolve(homedir()) ? process.cwd() : resolve(top);
}

/** Lists our skills in one place. Gives null when the list cannot be read. */
export function findOurs(isProject, ownSource) {
  const installed = listInstalled(isProject);
  return installed === null ? null : installedByUs(installed, ownSource);
}

/**
 * Finds where our skills already are, for an update or a removal.
 *
 * @returns {{ isProject: boolean, ours: object[] | null }} The place that the options name,
 *   otherwise this project when it has some, otherwise the computer.
 */
export function findPlace(options) {
  if (options.global) return { isProject: false, ours: findOurs(false, options.ownSource) };
  const ours = findOurs(true, options.ownSource);
  if (options.project || ours === null || ours.length > 0) return { isProject: true, ours };
  return { isProject: false, ours: findOurs(false, options.ownSource) };
}

async function decidePlace(ask, options) {
  const root = projectRoot();
  if (options.global) return false;
  if (root === resolve(homedir())) {
    console.log("\nThis is your home folder, so the skills are installed for this computer.");
    return false;
  }
  return options.project || ask === null ? true : askIsProject(ask, root);
}

/**
 * Decides about the shared rules in AGENTS.md, and about CLAUDE.md.
 *
 * @param {((text: string) => Promise<string>) | null} ask Null accepts what is recommended.
 * @returns {Promise<{ body: string, rules: string, usesClaude: boolean, addImport: boolean } | null>}
 *   What `writeRules` needs, or null when nothing changes.
 */
async function decideRules(ask, { root, skills, usesClaude }) {
  const rules = sharedRules({ skills, isProject: true });
  let section;
  try {
    section = findSection(readAgents(root));
  } catch (error) {
    console.error(`\n${error.message} The shared rules were not changed.`);
    return null;
  }

  let body = section?.body ?? rules;
  if (section === null) {
    console.log(`\nThese shared rules go into one marked section of AGENTS.md. You can edit them there:\n\n${rules}`);
    if (ask !== null && !(await askYes(ask, "Write them?"))) return null;
  } else if (areNew(section, rules)) {
    console.log(`\nThe shared rules have changed. Yours are marked with -, the new ones with +:\n\n${difference(section.body, rules)}`);
    if (section.isEdited) {
      const options = ["Keep mine (recommended)", "Take the new ones. Your changes in this section are lost"];
      const question = "You edited this section of AGENTS.md. Which one should stay?";
      if (ask !== null && (await askOne(ask, question, options)) === 1) body = rules;
    } else if (ask === null || (await askYes(ask, "Take the new ones?"))) body = rules;
  }

  const kind = usesClaude ? claudeFile(root) : "imports";
  let addImport = kind === "separate";
  if (addImport && ask !== null) {
    addImport = await askYes(
      ask,
      `CLAUDE.md has its own text and does not load AGENTS.md, so Claude Code would miss these
rules. Add the line @AGENTS.md at its top? Your text stays.`,
    );
  }
  const isUnchanged = section !== null && !areNew(section, rules) && kind !== "missing" && !addImport;
  return isUnchanged ? null : { body, rules, usesClaude, addImport };
}

/**
 * Decides what happens to .claude/skills.
 *
 * @param {((text: string) => Promise<string>) | null} ask Null accepts what is recommended.
 * @param {{ root: string, isProject: boolean, names: string[], ours: object[], keep: string[],
 *   usesClaude: boolean }} situation `keep` names skills that must not be replaced.
 * @returns {Promise<{ usesClaude: boolean, outdated: string[], move: string[], stays: string[],
 *   untracked: string[] }>} `outdated` are copies that the shared skills replace. `move` are
 *   skills that become shared. `stays` are the user's skills that remain there. `untracked`
 *   are paths that Git should forget.
 */
async function decideLink(ask, { root, isProject, names, ours, keep, usesClaude }) {
  const nothing = { usesClaude, outdated: [], move: [], stays: [], untracked: [] };
  if (!usesClaude || isReversed(root)) return nothing;
  const copies = ours.filter(isClaudeCopy).map((skill) => skill.name);
  const { own } = inspectClaude(root);
  // The whole folder is a link or file of the user's, so it stays, in Git too.
  if (own.includes(".")) return nothing;
  // What is the same in both places today stays replaceable after the update.
  const isReplaceable = (name) => !keep.includes(name) && (copies.includes(name) || !own.includes(name));
  const outdated = names.filter(isReplaceable);
  if (!isProject) return { ...nothing, outdated };

  // A copy that the user edited becomes the shared one, so that the edit is not lost.
  const move = copies.filter((name) => keep.includes(name));
  const isShared = (name) => existsSync(join(root, ".agents", "skills", name));
  const movable = own.filter((name) => name !== "." && ![...copies, ...names].includes(name) && !isShared(name));
  if (movable.length > 0 && ask !== null) {
    const text = `Only Claude Code sees these skills in .claude/skills: ${movable.join(", ")}.
Move them to .agents/skills, so that every tool sees them?`;
    if (await askYes(ask, text)) move.push(...movable);
  }

  const stays = own.filter((name) => name !== "." && !move.includes(name) && !outdated.includes(name));
  const tracked = trackedEntries(LINK_PATH).filter((name) => !stays.includes(name));
  if (tracked.length === 0) return { usesClaude, outdated, move, stays, untracked: [] };

  const untracked = stays.length === 0 ? [LINK_PATH] : tracked.map((name) => `${LINK_PATH}/${name}`);
  const exception = stays.length === 0 ? "" : `\nThese stay there, and in Git: ${stays.join(", ")}.`;
  const text = `Git tracks .claude/skills. It should hold only links that each computer makes.
Stop tracking ${stays.length === 0 ? "it" : tracked.join(", ")}? The skills stay in .agents/skills.${exception}`;
  if (ask !== null && (await askYes(ask, text))) return { usesClaude, outdated, move, stays, untracked };
  console.log("\nGit still tracks .claude/skills, so it stays as it is, and Claude Code gets no link.");
  return { ...nothing, usesClaude: false };
}

/** Makes the changes to .gitignore, and keeps Git from changing line endings in skills. */
function prepareGit(root, { shareSkills, shareSettings }, { stays }) {
  const path = join(root, ".gitignore");
  const before = existsSync(path) ? readFileSync(path, "utf8") : "";
  const { add, drop } = gitignoreChanges({ shareSkills, shareSettings, stays });
  // The lines for skills that stay only work together, so they are added together.
  const missing = stays.length > 0 ? add : add.filter((name) => !isIgnored(name));
  const after = withIgnoredPaths(before, { add: missing, drop });
  if (after !== before) writeFileSync(path, after);

  // Without this, Git on Windows changes every line ending. The scripts would then fail
  // in sh, and every skill would look edited.
  const attributes = join(root, ".agents", ".gitattributes");
  if (shareSkills && existsSync(join(root, ".agents")) && !existsSync(attributes)) writeFileSync(attributes, "* -text\n");
}

/** Shows the plan in a few lines. */
function describe({ root, isProject, commands, keep, link, git, replaces }) {
  const lines = [`\nInto ${join(root, ".agents", "skills")}:`];
  for (const { repo, skills } of commands) lines.push(`  ${repo}: ${skills.join(", ")}`);
  if (keep.length > 0) lines.push(`Left as they are: ${keep.join(", ")}`);
  if (replaces) lines.push("This replaces the skills that are there. Changes that you made inside them are lost.");
  if (link.move.length > 0) lines.push(`Moved from .claude/skills: ${link.move.join(", ")}`);
  if (link.usesClaude) lines.push("Claude Code gets a link to them in .claude/skills.");
  if (git !== null) {
    const { add, drop } = gitignoreChanges({ ...git, stays: link.stays });
    lines.push(`Git ignores: ${add.join(", ")}`);
    if (drop.length > 0) lines.push(`Git gets: ${drop.join(", ")}`);
  }
  if (!isProject) lines.push("Nothing changes in your projects.");
  lines.push("Skills run with your agent's permissions.");
  return lines.join("\n");
}

/** Carries out the plan. Gives the exit code. */
function carryOut({ root, isProject, commands, link, git, rules }) {
  if (link.untracked.length > 0 && !untrack(link.untracked)) {
    console.error("Git could not stop tracking .claude/skills. Nothing was changed.");
    return 1;
  }
  // Moved first, so that an edited copy is there before anything new arrives.
  moveOwnSkills(root, link.move);
  // The tool also reports success when a source no longer has a skill, so look at the disk.
  const isThere = (name) => existsSync(join(root, ".agents", "skills", name, "SKILL.md"));
  const failed = commands.flatMap(({ repo, skills, args }) => {
    if (!runNpx(args)) return [repo];
    return skills.filter((name) => !isThere(name)).map((name) => `${name} from ${repo}`);
  });
  if (git !== null) prepareGit(root, git, link);
  if (link.usesClaude) {
    const result = linkClaude(root, { keepFolder: !isProject, outdated: link.outdated });
    console.log(`\n${describeLink(result)}`);
  }
  if (rules !== null) writeRules(root, rules.body, rules);
  if (failed.length > 0) {
    console.error(`\nNot installed: ${failed.join(", ")}. Fix the error above and run this again.`);
    return 1;
  }
  return 0;
}

/** Shows what would run, without changing anything. */
function dryRun(plan) {
  console.log(describe(plan));
  for (const { args } of plan.commands) console.log(`npx ${args.join(" ")}`);
  return 0;
}

/**
 * Finishes a plan: edited skills, skills in the way, the link and the rules.
 *
 * @returns {Promise<object | null>} The plan, or null after a no.
 */
async function completePlan(ask, options, { root, isProject, names, ours, usesClaude, git: wantedGit }) {
  // Ignoring .claude/skills would then hide the real skills from Git.
  const git = isProject && isReversed(root) ? null : wantedGit;
  const known = ours ?? []; // Without a list, every skill that is there counts as the user's.
  const present = names.filter((name) => known.some((skill) => skill.name === name));
  const found = isProject && present.length > 0 ? checkEdited(present) : { edited: [], unknown: [] };
  const keep = ask === null ? [...found.edited, ...found.unknown] : await askKeepEdited(ask, found);
  const wanted = names.filter((name) => !keep.includes(name));

  const inTheWay = skillsInTheWay(root, wanted, known);
  if (inTheWay.length > 0) {
    const text = replaceWarning(inTheWay);
    if (ask === null) {
      console.error(`${text}\nNothing was installed. Without --yes you can decide yourself.`);
      return null;
    }
    if (!(await askTypedYes(ask, text))) return null;
  }

  const link = await decideLink(ask, { root, isProject, names, ours: known, keep, usesClaude });
  const rules = isProject ? await decideRules(ask, { root, skills: names, usesClaude }) : null;
  const commands = installs({ isProject, names: wanted, ownSource: options.ownSource });
  return { root, isProject, commands, keep, link, git, rules, replaces: !isProject && present.length > 0 };
}

/**
 * Installs the skills.
 *
 * @param {((text: string) => Promise<string>) | null} ask Null for --yes.
 * @returns {Promise<number>} The exit code.
 */
export async function install(ask, options) {
  const isProject = await decidePlace(ask, options);
  const root = isProject ? projectRoot() : resolve(homedir());
  if (isProject) process.chdir(root);
  const isRepo = isProject && repoRoot() !== null;
  const areSettingsDecided = isRepo && (isTracked(...SETTINGS_PATHS) || SETTINGS_PATHS.every(isIgnored));

  const choices =
    ask === null
      ? { ...recommendedChoices({ isProject }), ...(areSettingsDecided && { shareSettings: null }) }
      : await askChoices(ask, { isProject, isRepo, areSettingsDecided });
  const plan = await completePlan(ask, options, {
    root,
    isProject,
    names: [...OWN_SKILLS, ...choices.others],
    ours: findOurs(isProject, options.ownSource),
    usesClaude: choices.agents.includes(CLAUDE),
    git: isRepo ? choices : null,
  });
  if (plan === null) {
    console.log("Nothing was installed.");
    return ask === null ? 1 : 0;
  }
  if (options["dry-run"]) return dryRun(plan);
  if (ask !== null) {
    console.log(describe(plan));
    if (!(await askYes(ask, "Install?"))) {
      console.log("Nothing was installed.");
      return 0;
    }
  }

  const code = carryOut(plan);
  if (code === 0) console.log(closingSteps(choices));
  return code;
}

/** Updates what is installed, the shared rules and the link. Gives the exit code. */
export async function update(ask, options) {
  process.chdir(projectRoot());
  const { isProject, ours } = findPlace(options);
  if (ours === null) {
    console.error("Could not list the installed skills. Nothing was updated.");
    return 1;
  }
  const names = ours.filter((skill) => !isClaudeCopy(skill)).map((skill) => skill.name);
  if (names.length === 0) {
    console.log("No skills from this repo's installer were found in .agents/skills. Run it without --update first.");
    return 1;
  }

  const root = isProject ? process.cwd() : resolve(homedir());
  const isRepo = isProject && repoRoot() !== null;
  // Keep what the repo decided, and only make sure that the link stays out of it.
  const git = isRepo ? { shareSkills: !isIgnored(SKILL_PATHS[0]), shareSettings: null } : null;
  const usesClaude = !isProject || existsSync(join(root, ".claude")) || claudeFile(root) !== "missing";
  // A skill that is new in our repo comes along.
  const wanted = [...new Set([...OWN_SKILLS, ...names])];
  const plan = await completePlan(ask, options, { root, isProject, names: wanted, ours, usesClaude, git });
  if (plan === null) {
    console.log("Nothing was updated.");
    return ask === null ? 1 : 0;
  }
  if (options["dry-run"]) return dryRun(plan);
  if (ask !== null) {
    console.log(describe(plan));
    if (!(await askYes(ask, "Update?"))) {
      console.log("Nothing was updated.");
      return 0;
    }
  }
  const code = carryOut(plan);
  if (code === 0) console.log(isRepo ? "\nUpdated. See what changed with: git diff" : "\nUpdated.");
  return code;
}

/** Only makes or repairs the link, such as after cloning. Gives the exit code. */
export function link(options) {
  const home = resolve(homedir());
  const root = options.global ? home : projectRoot();
  const result = linkClaude(root, { keepFolder: root === home });
  console.log(describeLink(result));
  return ["blocked", "nothing"].includes(result.kind) ? 1 : 0;
}
