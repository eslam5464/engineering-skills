---
name: implement-task
description: Build an approved plan one working slice at a time, tests first, on its own branch, with a commit for each step. Stops when the plan turns out to be wrong or a step is risky, and never adds what the plan does not ask for. Use when the user says "build it", "implement the plan", "go ahead" or "continue the task" after a plan exists, or hands over a plan file. Not for work that still has open questions, for reviewing code, or for finding the cause of a bug.
---

# Implement a task

The plan holds the decisions. This skill turns it into working code without making
new ones. When the code and the plan disagree, the plan changes first, with the
user's approval.

## 1. Check that you can start

- **The plan is approved.** Look for `Status: approved` or a clear yes from the user
  in this chat. If there is no plan, use `plan-task` first. A tiny change needs only
  the user's own words.
- **You have read** the whole plan, the project's rules, and `engineering-standards`
  with the files that its loading table names. The Git file is always one of them.
- **The start is clean.** Work that is not yours stays untouched. If the folder has
  uncommitted changes, work in a separate worktree, or ask.
- **The checks pass before you change anything.** Run them now. If they already
  fail, tell the user, and do not mix that repair into this task.

Create the branch that the plan names, from the latest default branch.

## 2. Decide who builds

Follow the instructions you already have about delegating. When you hand a step to
another agent, it has not seen this chat, so give it:

- the path of the plan and the number of one step
- the files it may change, and the ones to copy the style from
- the tests to write and the command that proves the step
- the rules that matter, with their file paths, including no AI credit
- "Stop and report when something is unclear. Do not decide it yourself."

You stay responsible. Read its whole diff and run the checks yourself. "Done" from
another agent is a claim, not a result. Questions for the user always come from you.

## 3. Build one step at a time

Load the `tdd` skill by name. If it is missing, ask as described in
`references/missing-skills.md` of `engineering-standards`. **One change to it:** the tests in the approved plan
are already agreed, so do not ask the user to confirm them again.

When finding the code takes about 15 searches for one question, read
`references/code-map.md` of `engineering-standards`.

For each step in the plan, in order:

1. Write one test from the step. Run it and see it fail for the reason you expect.
2. Write the least code that makes it pass, in the style of the project.
3. Repeat until the step's cases are covered, including the failure cases.
4. Run the project's checks: tests, types, lint and boundaries.
5. Read your own diff. Remove debug code, leftovers and anything the step did not
   ask for.
6. Commit the step by the Git rules, and mark it done in the plan. Commit to the
   task branch only, and never push unless the user asked.

If a change cannot be tested first, such as a layout, say how you checked it. For a step
that changes a screen, follow `references/screens.md` in `engineering-standards`: build to
the approved look, and look at a screenshot before you commit.

## 4. Know when to stop

Ask three questions at most. If there are more, ask the ones that block the work and
list the rest under **Left**. Stop and ask, with your recommendation and in the question
picker of your tool (`references/questions.md` of `engineering-standards`), when:

- you reach something listed under **Stops** in the plan
- a step would delete or rewrite stored data, break a public API, change sign-in or
  permissions, or add a paid service, even if the plan forgot to list it
- the plan is wrong, contradicts the code, or leaves a decision open that changes
  behavior, data or what the user sees
- the step needs a dependency or a part of the project that the plan does not name

Finish and commit what is safe before you stop, so nothing is left half done. Skip
ahead only when a later step does not depend on the stopped one.

When the same check fails twice, stop guessing. Load `diagnosing-bugs` and find the
cause. After three failed attempts, report what you tried and what you learned.

Never make a check pass by weakening it: no deleted or skipped tests, no loosened
types, no ignored lint rule, no changed expected value, unless the plan changed the
behavior.

## 5. Stay inside the plan

You will notice other problems. Write them down for the report, and leave them. A
diff that contains only the task is quicker to review and safer to undo. The one
exception is something that blocks the step. Fix the smallest part and say so.

## 6. Hand over

When every step is done, run all checks once more. Then continue without waiting:
`review-task` with the plan as its requirements, and after it `finalize-task`. If one
is not installed, say so and stop there.

If you stopped early, report this instead:

```markdown
## Stopped: <task>

**Done:** steps <numbers>, committed on `<branch>`
**Stopped at:** step <number>, because <reason>
**I need from you:** <question>. I recommend <option>, because <reason>
**Left:** steps <numbers>
**Noticed, not changed:** <problems outside the plan, or "nothing">
```
