# Plan: one home for skills, rules and docs in each project

Status: approved 2026-12-28
Branch: feat/one-home-per-project
Goal: in every project, any coding agent finds the same skills, rules and documents in
one place, and one command updates them. Nothing is set up before the user has chosen it.
Anyone can install the skills with one short command once the repo is public.

# Part 1: to approve

## What a project looks like

```text
AGENTS.md         the only rules file: project rules, and one marked section of shared rules
CLAUDE.md         one line: @AGENTS.md
GLOSSARY.md       terms
docs/             spec.md, screens.md, architecture.md, adr/, plans/
.agents/skills/   the only real copy of every skill
.claude/skills    a link to .agents/skills, made on each computer, never in Git
skills-lock.json  which skills and versions
```

Codex and OpenCode read `AGENTS.md` and `.agents/skills` themselves.

## Requirements
1. The install command recommends "only this project", still offers "this computer", and
   shows the pros and cons of both before the user chooses.
2. Skills are written only to `.agents/skills`. Claude Code gets one link for the whole
   folder, without administrator rights on Windows.
3. For a project install it asks whether `.agents` and `skills-lock.json` go into Git, and
   recommends yes. The link is always ignored by Git.
4. It shows the shared rules (caveman, three questions, no AI credit, Git rules) and, after a
   yes, writes them into a marked section of the project's `AGENTS.md`. It creates
   `CLAUDE.md` with one line when there is none.
5. `--update` updates the skills in one go. For the shared rules it shows the difference and
   asks. If the user changed that section, it shows both versions and keeps the user's
   unless told otherwise.
6. `--link` makes the link after cloning. Install and update repair it too.
7. `setup-project` finds rules, skills and documents in other places, shows one list of
   proposed moves, and makes only the ones the user picks. Rules move word for word, and
   links to moved files are corrected.
8. `AGENTS.md` has a short table that points to each document that exists.
9. A real `.claude/skills` folder is never replaced by the link before its skills are moved
   or the user agrees.
10. `npx skills add eslam5464/engineering-skills` is the command to share. It brings our six
    skills. `setup-project` then offers the rest: skills by other people, the link, the
    shared rules and `CLAUDE.md`. Both ways of installing end with the same project.
11. The repo has an MIT license in the name of eslam5464, and the README shows how to install,
    what each way does, and the license of every skill by other people.

## Not included
- Making the repo public. You do that on GitHub, when you are ready.
- Publishing on npm.
- Changing any project now. That happens when the user runs the command there.
- One command that updates many projects at once.

## Decisions
| Decision | Why | Decided by |
|---|---|---|
| Per project by default, per computer as a choice | Each project can be customised | you |
| Shared rules inside each `AGENTS.md` | They can differ per project | you |
| `.agents` in Git, recommended yes | Both computers get the same versions with `git pull` | you |
| One link, made on each computer | A second copy would be a second place, and Git breaks links on Windows | you |
| `CLAUDE.md` with one line | Works in every version of Claude Code | you |
| `docs/` for documents, `GLOSSARY.md` at the top | The `domain-modeling` skill looks for it there | you |
| Existing projects: one list, pick what moves | Nothing moves unasked | you |
| Rule updates: show and ask | Your own changes are kept | you |
| `npx skills add ...` as the public command | It works with any public repo, without npm | you |
| MIT, in the name of eslam5464 | | you |
| `npx github:...` stays as the full version | It asks everything in one go, updates and removes | proposed |
| `.claude/settings.json` and `.codex` stay a separate question, recommended out | They are tool settings, not skills | proposed |
| The installer does skills, link and shared rules. `setup-project` does project rules and documents | The first is mechanical, the second needs an interview | proposed |

## Steps in short
1. Installer: new default with pros and cons, one real folder and the link.
2. Shared rules section and `CLAUDE.md`.
3. `--update` and `--link`.
4. `setup-project` and the other skills follow the new layout and offer the moves.
5. License, README and a last check for private details before the repo goes public.

## Stops
- None for the builder. The command asks before it writes into an existing file.

## Not proven
- The link on Windows, until it runs there once. It uses a junction, which needs no
  administrator rights.
- Full sessions in Codex and OpenCode.
- `npx skills add` without a login, until the repo is public.

# Part 2: for the builder

## Design
- Install and update always use `--agent universal --copy`, so the tool writes only to
  `.agents/skills`. Tried with skills 1.12.2: adding and removing leave the link alone.
- The link and the rules section live in `skills/setup-project/scripts/`, as `link.mjs` and
  `rules.mjs`, because `npx skills add` copies only the skills. The installer imports the
  same files, and `package.json` lists them. Each also runs alone with `node`.
- `link.mjs`: `symlinkSync(target, path, "junction")`. Node ignores the type outside
  Windows. A junction needs an absolute target, elsewhere the target is `../.agents/skills`.
  Cases: missing, right, wrong target, broken, a text file from Git, a real folder, and a
  real folder that holds only links into `.agents/skills`. `npx skills add` makes the last
  one, and it can be replaced without asking.
- `.gitignore` gets `.claude/skills` without a slash, because a link is not a folder to Git.
  If links are committed there today, offer `git rm --cached`.
- `rules.mjs`: the section sits between two HTML comments. The first holds a short
  hash of the text as written. A different hash means that the user changed it.
- Per computer: the same with `~/.agents/skills` and `~/.claude/skills`. An existing real
  `~/.claude/skills` holds other skills, so there each skill gets its own link.
- The rules text no longer tells agents to keep `.agents` out of the repo. `git.md`,
  `missing-skills.md`, `review-task`, `finalize-task`, the README and the agents template
  change with it.
- The closing steps shrink to the AI credit settings and the hook.

## Steps
1. **One real folder and the link**
   - Files: `installer/choices.mjs`, `questions.mjs`, `on-disk.mjs`, `install.mjs`,
     `skills/setup-project/scripts/link.mjs`
   - Tests: the default place, each link case above, the Git question with yes and no, a real
     `.claude/skills` with the user's own skill stays, removal removes the link only when no
     skill is left
   - Covers requirements: 1, 2, 3, 9
2. **Shared rules**
   - Files: `skills/setup-project/scripts/rules.mjs`, `closing-steps.mjs`, `install.mjs`
   - Tests: no `AGENTS.md`, one without the section, one with it, a no, `CLAUDE.md` missing,
     with the line, and with its own rules, which stay untouched
   - Covers requirements: 4
3. **Update and link**
   - Files: `install.mjs`, `rules.mjs`
   - Tests: nothing new, a new rule text, a section changed by the user, `--link` alone,
     without a terminal
   - Covers requirements: 5, 6
4. **Skills**
   - Files: `setup-project`, `agents-template.md`, `git.md`, `missing-skills.md`, `review-task`,
     `finalize-task`, README, one case in `evals/`
   - Tests: an agent run on a small project with rules in `CLAUDE.md`, a skill in
     `.claude/skills` and a document in the root. Another in a project where only
     `npx skills add` ran
   - Covers requirements: 7, 8, 10
5. **Ready for the public**
   - Files: `LICENSE`, `package.json`, `README.md`
   - Tests: a scan of every file and commit for secrets, private names and email addresses
   - Covers requirements: 11

## Defaults used
- Section name: "How agents work here". Command names: `--update` and `--link`.
- Pros and cons, two lines each. Project: same versions for everyone who clones it, and
  customisable, but every project is updated on its own. Computer: one update for all
  projects and clean repos, but versions can differ between computers.

## Proof
In a real terminal with the real tool: install into an empty project, clone it, `--link`, let
Claude Code list its project skills, change a rule, `--update`, remove. Again in a clone made
with `core.symlinks=false`, as on Windows.
