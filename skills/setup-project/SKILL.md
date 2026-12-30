---
name: setup-project
description: Prepare a project so that any agent can work in it without guessing. For a new project, agrees the spec, then the screens, then the architecture, with approval after each. For an existing project, reads the code, tests its commands, and drafts an AGENTS.md with the real rules, without changing code. Use when the user says "set up this project", "start a new project", "I have an app idea", "create AGENTS.md" or "make this repo ready for agents", or when a repository has no agent rules yet. Not for planning one feature in a project that is already set up, and not for refactoring.
---

# Set up a project

Every later step reads what this one writes, so a wrong line here is repeated in
every task. Write only what you found, tested or were told. Do not write product code
and do not change existing code.

## 1. Pick the path

| What you find | Path |
|---|---|
| No code yet, or only a README or notes | [New project](#2-new-project) |
| Working code | [Existing project](#3-existing-project) |

**One home.** On both paths the project ends with the layout in
[references/layout.md](references/layout.md): one rules file, one folder of documents and
one real copy of every skill, for every agent. Read it before you start.

If the folder is unclear, such as an abandoned start, ask whether to continue it or
begin again.

**Questions, on both paths.** Load the `grilling` skill by name for the method. If a
skill named on this page is missing, ask as described in `references/missing-skills.md`
of `engineering-standards`. Where they differ from this page, these win: at most three questions
per round, all about one topic, each with a recommended answer and a short reason.
Ask in the question picker of your tool, as described in `references/questions.md` of
`engineering-standards`. Then stop and wait. Say how many topics are left. Never ask what the files already
answer. When the user cannot answer now, stop there and do not fill the gap.

**In Codex, offer its picker first.** It is off outside Plan mode. When
`codex features list` shows `default_mode_request_user_input` as `false`, ask in the chat
before any other question:

> Codex can show my questions as a list to choose from. That feature is off, and Codex calls
> it unfinished, so it may not work with every model. Turn it on? It changes your Codex
> settings for all projects on this computer. I recommend yes. You can undo it with
> `codex features disable default_mode_request_user_input`.

After a yes, run `codex features enable default_mode_request_user_input`. It counts from the
next chat, so ask the user to start a new one in this folder and say "Set up this project"
again, and stop. After a no, or when the command fails, continue with numbered questions and
do not ask again.

## 2. New project

Three stages, in this order, because each one depends on the one before. Finish a
stage, show it, and **stop until the user approves it**. Approval of one stage is not
approval of the next.

| Stage | Settle | Write |
|---|---|---|
| 1. Spec | Who uses it and what for, the first version, what is left out, rules about money, data and permissions, what happens when things go wrong, how success is judged | `docs/spec.md` |
| 2. Screens | Each screen, what the user does on it, how they move between them, and the empty, loading and error states. Languages, direction, devices and accessibility | `docs/screens.md` |
| 3. Architecture | Parts and boundaries, data model, stack, sign-in, hosting, cost, and how it is tested and released | `docs/architecture.md` |

- **Spec.** Load `domain-modeling` by name, and write each settled term to
  `GLOSSARY.md`. Number the requirements, and word them so that they can be tested.
  Keep the first version small enough to be used by a real person soon.
- **Screens.** Skip this stage for a project with no screens, and say so. Describe the
  screens in words. For the look, follow `references/screens.md` in
  `engineering-standards`, with one mockup of the most used screen.
- **Architecture.** Load `engineering-standards` by name and read its architecture and
  system design files. Compare two real options for each choice that is hard to
  reverse. Check current versions in the official documentation. Record such a choice
  in `docs/adr/`.

If a later stage shows that an earlier one was wrong, go back, change it and ask again.

After the third approval, write `AGENTS.md` as described in step 4. Do not create the
code skeleton. That is the first task for `plan-task`: one thin slice that runs through
every part, with its checks and CI.

## 3. Existing project

**Read before you ask.** Look at:

- existing rules, skills and documents, also in the places that
  [references/layout.md](references/layout.md) lists
- how it is built and checked: manifests, lock files, CI, hooks, scripts
- how it is really written: the entry points, one feature from start to end, its tests,
  and recent commits

For a codebase too large to read this way, offer a map of the code, as described in
`references/code-map.md` of `engineering-standards`. Never install it unasked.

**Test each command.** Run the ones that install, check, test and start the project,
in a separate worktree or copy when they could change files. Do not run anything that
deploys, sends, migrates shared data or costs money. List only commands that worked,
and say which ones failed or were not run.

**Trust the code over the text.** When a README or rule disagrees with the code, do not
pick one in silence. Ask which is right, unless a test settles it, such as a command
that does not exist. When the answer differs from the code, write the answer as the
rule, add that the code does not follow it yet with the file and line, and suggest the
fix as a task. Otherwise the next agent trusts whichever it reads first.

**Record how it works today, not how it should work.** Compare the code with
`engineering-standards` and list the differences separately, the most harmful first,
with a file and line for each. Fix none of them. Each is a possible later task. Security
holes and ways to lose data go to the top.

**Offer the moves.** If rules, skills or documents live elsewhere, show one list of what you
would move, as described in [references/layout.md](references/layout.md), and move only what
the user picks.

## 4. Draft AGENTS.md

Use [references/agents-template.md](references/agents-template.md). Keep it under about
100 lines, because it is loaded in every session. Link to longer documents.

- **Show the draft before saving.** Put the full text in the chat, or in a file outside
  the repo when it is long, and ask for approval.
- **Never overwrite existing rules.** Add to the file that is there, and show exactly
  which lines are new. If an old rule looks wrong, ask about it and leave it in place.
- **One source.** `CLAUDE.md` only holds the line `@AGENTS.md`. Rules that are there today are
  one of the moves in step 3.
- **Leave the marked section of shared rules to its script.** Your draft covers only the
  project's own rules, above that section, and does not repeat it.
- **Point to every document that exists,** in the table at the end of the template. An agent
  does not find a document that nothing points to.
- **Every line must change what an agent does.** Leave out what the code or a linter
  already shows, and general advice such as "write clean code".
- Mark where each rule came from in the draft: found in a file, tested, or told by the
  user. Remove the marks when you save.

## 5. Ask about repository setup

One question, after the others: put the skills into Git and ignore the link and the tool
settings, as in [references/layout.md](references/layout.md), write the shared rules, add the
hook and the tool setting that remove AI credit, following `references/git.md` in
`engineering-standards`, and for a new project run `git init`. Leave out what is already done. The question holds the
full text of the shared rules, from `rules.mjs show`. Nobody can approve rules unseen.

## 6. Save and report

After approval, work on a branch such as `chore/project-setup`, save the approved text,
and commit it. Push only if asked. For a new project, the approved documents are the
first commit on `main`.

```markdown
## Project setup: <drafted, waiting for you | done>

**Needs your decision**
1. <question>. I recommend <option>, because <reason>

**Draft of AGENTS.md:** <the text, or where it is>

**Commands**
| Command | Result |
|---|---|

**Proposed moves**
1. <what, from where, to where>

**Where text and code disagree**
- <what each one says, and where>

**Differences from the standards, not changed**
- <the problem, file:line, and why it matters>

**Not checked:** <what, and why>
**Next:** <usually `plan-task` with the first feature>
```

Leave out empty sections.
