# Plan: ask before installing skills

Status: done 2026-12-28
Branch: feat/ask-before-install
Goal: nothing is installed before the user has chosen it, neither by the install
command nor by an agent during work. What was installed can be removed again.

# Part 1: to approve

## Requirements
1. The install command asks three things: which tools, this computer or only this
   project, and which skills by other people. Enter accepts the recommended answer.
2. It then shows what it will install, from where and into which folder, and installs
   only after a yes. Saying no changes nothing.
3. Our own six skills are always included, because they rely on each other.
4. When nobody can answer, such as in a script, it installs nothing and explains
   `--yes`, which accepts every recommended answer.
5. The steps printed at the end match the choices: only the chosen tools, no caveman
   rule without caveman, and a hook path that exists.
6. A project install asks whether `.agents`, `.claude`, `.codex` and `skills-lock.json`
   belong in the repo. An agent that finds them unignored asks the same question.
7. When an agent needs a skill that is missing, it asks once in that task. It names the
   skill, its source and what it is for, and recommends an answer.
8. After a yes it installs that one skill and uses it right away. After a no it works
   without it, says so in the report, and asks again in the next task that needs it.
9. `--remove` lists only the skills that came from this installer, asks which to remove,
   and removes them after a typed yes. The user's own skills are never listed. The
   machine-wide commit hook is removed with the skill that holds its script, because Git
   would otherwise refuse every commit.
   A skill of the user's with the same name is never replaced or removed without a
   typed yes.
10. When a change affects a screen, `plan-task`, `implement-task` and `review-task` use
    `frontend-design`. A project that has a look keeps it.
11. A new screen or a redesign is approved with the plan, in words and one mockup. The
    review compares screenshots of the result with it.

## Not included
- Undoing the steps that the user did by hand. The command names them.
- Remembering choices between runs of the install command.

## Decisions
| Decision | Why | Decided by |
|---|---|---|
| Ask in the install command and during work | You want to be asked first | you |
| Choose skills by other people, tools and place | | you |
| Ask again each time after a no | | you |
| "Each time" means once per task | Three questions in one task would be noise | you |
| The project's look wins over `frontend-design` | One new button must not restyle an app | you |
| Words and one mockup before code | You see it before it is built | you |
| `skills-lock.json` is asked about like the agent folders | It may be shared or personal | you |

## Steps in short
1. The install command asks, shows the list and installs after a yes.
2. The closing steps match the choices.
3. The skills ask about a missing skill.
4. The same command removes what it installed.
5. Screens are designed and approved before they are built.

## Stops
- None for the builder. The command itself asks before it deletes anything.

## Not proven
- Windows. Codex and OpenCode in a full session.

# Part 2: for the builder

## Design
- `install.mjs`: questions with `node:readline/promises`, so no new package. Pure
  functions build the choices, the commands and the closing text. Only `main` asks and
  runs. New options: `--yes` and `--project`. `--dry-run` and `--copy` stay.
- Folders: with Claude Code alone the skills go to `.claude/skills`. With Codex or
  OpenCode they go to `.agents/skills`. Both were tried with skills 1.12.2. The hook
  path follows this.
- `skills/engineering-standards/references/missing-skills.md`: the question, a table with
  each skill, its source and its install command, and what to do after yes or no. The
  other skills point to it by the name of `engineering-standards`.
- After installing, the agent reads the new `SKILL.md` from disk, because a running
  session may not list it yet.
- It offers only skills in that table, never one that it found elsewhere.

## Steps
1. **Ask, show, install**
   - Files: `install.mjs`, `tests/install.test.mjs`, the check workflow
   - Tests: Enter everywhere, one tool, no skills by others, project, an answer that
     makes no sense is asked again, no at the end installs nothing, no terminal installs
     nothing, `--yes`
   - Covers requirements: 1 to 4, 6
2. **Closing steps that match**
   - Files: `install.mjs`, `tests/install.test.mjs`
   - Tests: Claude Code alone, all tools, project, without caveman
   - Covers requirements: 5
3. **Ask during work**
   - Files: `missing-skills.md`, `plan-task`, `implement-task`, `review-task`,
     `setup-project`, `git.md`, `README.md`, one case in `evals/`
   - Tests: `tests/install.test.mjs` compares the table, the README and the installer
   - Covers requirements: 7, 8
4. **Remove**
   - Files: `installer/removal.mjs`, `install.mjs`, `tests/install.test.mjs`
   - Tests: a skill with our name from another source and one without a source stay; some,
     all, no, no terminal; the hook setting goes only with `engineering-standards`
   - Covers requirements: 9
5. **Screens**
   - Files: `references/screens.md`, the three skills, `setup-project`, the installer list
   - Tests: an agent run that adds one button to a project with a look
   - Covers requirements: 10, 11

## Defaults used
- Plain numbered questions in the terminal, answered with numbers such as `1,3`.
- Recommended: all three tools, this computer, all skills by other people.

## Proof
Run the command in a real terminal with an empty home folder: once with Enter only, once
with Claude Code alone and no caveman, once for a project. Look at the folders and at Git
status after each. Then one small agent run with `tdd` missing.
