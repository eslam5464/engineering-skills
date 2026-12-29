---
name: finalize-task
description: Prove that a finished task really works, update the docs, prepare the pull request and give the user a summary report to decide from. Reruns every check and uses the feature for real, with a screenshot for screens or a real call for APIs, before anything is called done. Use after review, or when the user says "finish this", "wrap up", "is it done" or "prepare the PR". Not for releasing, deploying or merging, and not for reviewing code.
---

# Finalize a task

"Done" is a claim that needs proof. Tests that pass show that the tests pass. This
skill shows that the feature works, and then tells the user what they need to know
and nothing more.

## 1. Check that it is ready

- The plan's steps are finished, or the missing ones are known.
- `review-task` has run on the current code, and no "Must fix" is open. If it has not
  run, run it first. If code changed after the review, review that change.
- Questions that only the user can answer go to the top of the report, three at most. After
  the report, ask them in the question picker of your tool, as described in
  `references/questions.md` of `engineering-standards`.
  List any others under **Known gaps**. Do not answer them yourself.

## 2. Run every check again

Run the project's full set now, on the final code: tests, types, lint, boundaries and
build. Earlier results do not count, because the code has changed since. Keep each
command and its result. A check that cannot run is reported as not run.

## 3. Use it for real

Follow the **Proof** part of the plan. Without one, choose the shortest way a real
user or system would touch the feature.

| Feature | Proof |
|---|---|
| Screen | Open it in a browser, use it, take a screenshot and look at it. Include one error or empty state |
| API | Start the real app and call the real address, with one good and one refused request |
| Command line tool | Run the real command on a real file, with one bad input |
| Job or library | Run it from outside, the way its caller does |

- Go through the real entrance. Calling the function directly skips the routing,
  settings and start-up, which is where finished work most often turns out broken.
- Use local or test data, never production. Stop what you started and remove the test
  data you made.
- Compare what you saw with each requirement, not with what you expected to see.

If something fails, it is not done. Load `diagnosing-bugs`, fix the cause with a test
that would have caught it, and go back to step 2. If the fix changes agreed behavior,
ask first.

If you cannot run it here, say exactly what is not proven and how the user can check
it. Never describe a result that you did not see.

## 4. Leave the project tidy

Update only what this task made untrue:

- `README.md` and guides: commands, settings and behavior that changed
- `AGENTS.md`: a new rule or command, in one line
- `GLOSSARY.md`: new terms
- A decision record, only for a choice that is hard to reverse, surprising later and
  a real trade-off
- The changelog, if the project keeps one by hand
- The plan: set `Status: done`, and correct anything that was built differently

Check that no debug code, temporary files, secrets, AI credit, links in `.claude/skills` or
tool settings (`.claude`, `.codex`) are in the branch, unless the user agreed to share them. Commit by the Git rules in `engineering-standards`.

## 5. Prepare the pull request

Write the title and description, and show them. Push or open it only when the user
asked for that.

- **Title:** a Conventional Commit line, because it often becomes the commit.
- **Description:** what changes for the user, why, how it was proven, and what the
  reviewer should look at twice. Name migrations and new settings.

If the task ends in a release, propose the next version with the reason. Do not tag.

## 6. Report

The user reads this to decide what happens next. Lead with the result, keep it short,
and write in normal English even when chat style is compressed.

```markdown
## <Task>: done | done, except <what> | not done

<One or two sentences: what works now that did not before.>

### Needs your decision
1. <question>. I recommend <option>, because <reason>

### Requirements
| Requirement | Result | How I know |
|---|---|---|

### Proof
<the real command, call or screenshot, and what came back>

### Checks
| Command | Result |
|---|---|

### Decisions I made
- <choice>: <reason>

### Known gaps
- <what is missing, not proven or risky>

### Noticed, not changed
- <problems outside this task>

**Branch:** `<name>`, <n> commits, pushed | not pushed
**Next:** <the one step you suggest>
```

Leave out empty parts, except "Known gaps". Write "done" only when every requirement
has proof. When one does not, the title says so.
