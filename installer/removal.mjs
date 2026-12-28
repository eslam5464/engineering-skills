// Finds and removes only the skills that this repo installed.
import { INSTALLER, OTHER_SKILLS, OWN_REPO, parseNumbers } from "./choices.mjs";

/** The skill that holds the script of the machine-wide commit hook. */
export const HOOK_SKILL = "engineering-standards";
export const HOOK_SECTION = "hook.no-ai-credit";

// On Windows the names pass through a shell, so nothing else is accepted.
const SAFE_NAME = /^[a-z0-9][a-z0-9-]*$/;

function isSameSource(a, b) {
  return typeof a === "string" && a.toLowerCase() === b.toLowerCase();
}

/**
 * Picks our skills from everything that is installed.
 *
 * @param {{ name: string, source: string | null, path: string }[]} installed What
 *   `skills list --json` prints.
 * @param {string} ownSource Our repo, or its replacement in tests.
 * @returns {{ name: string, source: string, path: string }[]} Skills that came from
 *   our repo, or from the sources that our installer uses. A skill with the same
 *   name from another source, or without a source, is the user's own.
 */
export function installedByUs(installed, ownSource = OWN_REPO) {
  return installed.filter(
    ({ name, source }) =>
      SAFE_NAME.test(name) &&
      (isSameSource(source, ownSource) ||
        OTHER_SKILLS.some((skill) => skill.name === name && isSameSource(source, skill.repo))),
  );
}

/** The arguments for npx that list what is installed. */
export function listArgs(project) {
  return ["-y", INSTALLER, "list", "--json", ...(project ? [] : ["-g"])];
}

/** The arguments for npx that remove these skills. */
export function removeArgs(names, project) {
  return ["-y", INSTALLER, "remove", ...names, "-y", ...(project ? [] : ["-g"])];
}

/**
 * Asks which skills to remove, then asks for a typed yes.
 *
 * @param {(text: string) => Promise<string>} ask
 * @param {{ name: string, source: string }[]} skills What `installedByUs` found.
 * @param {{ hasHook: boolean }} situation Whether the machine-wide hook is set up.
 * @returns {Promise<string[] | null>} Names to remove, or null after a no.
 */
export async function askWhatToRemove(ask, skills, { hasHook }) {
  const list = skills.map((skill, index) => `  ${index + 1}. ${skill.name} (${skill.source})`).join("\n");
  let text = `\nThese skills came from this repo's installer:\n${list}\nWhich should be removed? Numbers such as 1,3, or Enter for all: `;
  let picked = null;
  while (picked === null) {
    picked = parseNumbers(await ask(text), skills.length);
    text = "That is not one of the answers. Try again: ";
  }

  const names = picked.map((index) => skills[index].name);
  const hook =
    hasHook && names.includes(HOOK_SKILL)
      ? `\nThe Git setting ${HOOK_SECTION} is removed too. It runs a script inside ${HOOK_SKILL}, and without that script Git would refuse every commit.`
      : "";
  const answer = await ask(
    `\nThis removes: ${names.join(", ")}.\nChanges you made inside them are lost.${hook}\nType yes to remove them: `,
  );
  return ["y", "yes"].includes(answer.trim().toLowerCase()) ? names : null;
}

/** Says what the user may still want to undo by hand. */
export function afterRemoval(names, project) {
  const place = project ? ".gitignore lines, a copied commit-msg hook" : "the AI credit settings of your tools";
  return `
Removed: ${names.join(", ")}.

Left for you, because this never edits your instructions or tool settings:

- The lines about these skills in your global instructions, such as
  ~/.claude/CLAUDE.md, ~/.codex/AGENTS.md or ~/.config/opencode/AGENTS.md.
- If you no longer want them: ${place}.
`;
}
