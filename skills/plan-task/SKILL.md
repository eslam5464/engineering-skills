---
name: plan-task
description: Turn a feature, change or vague idea into an approved plan before any code is written. Reads the project first, then interviews the user in short rounds of at most three questions, and writes a plan another agent could follow without this chat. Use when the user wants to add, change, build, redesign or migrate something, says "plan this", "I want to add" or "how should we do this", or hands over a ticket. Not for typo and one-line fixes, for finding the cause of a bug, or for reviewing finished code.
---

# Plan a task

The plan is where a wrong idea is cheapest to fix. The aim is no silent
assumptions: every decision is either a fact you found, an answer the user gave,
or a small default you list for them to see. Write no code until the plan is
approved.

## 1. Pick the size

| Size | Example | What to do |
|---|---|---|
| Tiny | Typo, copy, one obvious line | Leave this skill and make the change |
| Normal | One behavior, few files | All steps, plan of about one page |
| Large | New module, data change, several parts, hard to undo | All steps, plus the design review in step 6 |

If it is several separate features, say so and ask which one to plan first.

## 2. Find the facts yourself

Read before you ask. A question the project already answers wastes the user's
attention and makes your other questions easier to ignore.

- The rules: `AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md` and decision records.
- The code the change touches, its tests, and one similar feature to copy from.
- Installed versions in the lock file. Check official documentation before relying
  on a library feature.

Load the `engineering-standards` skill by name and follow its loading table. When you
still search after about 15 tries for one question, read its `references/code-map.md`.

Then write two private lists: what you know and where you read it, and what is
still undecided. If the request conflicts with a rule or a decision record, that
conflict is your first question.

## 3. Interview in short rounds

Load the `grilling` and `domain-modeling` skills by name for the method. If one is
missing, ask as described in `references/missing-skills.md` of `engineering-standards`.
**Where they differ from this page, these win:**

- **At most three questions per round**, all about one topic. Stop and wait for the
  answers. `grilling` says to ask everything that is open now. Do not: ask the
  three that matter most and keep the rest for later rounds.
- Start with the decisions that other decisions depend on.
- Give each question a recommended answer and a short reason, so that "yes" is a
  full reply. Add the real alternatives when there are any.
- Ask in the question picker of your tool, as described in `references/questions.md`
  of `engineering-standards`. Without a picker, write them numbered in the chat.
- Use plain words and full sentences, even when chat style is compressed.
- Let each answer change the next round. Drop questions it has settled.
- Say how many topics are left, so the user can see the end.

**Ask about** anything that changes behavior, stored data, a public API, security,
money, cost, or what the user sees. Ask about what happens when things go wrong,
not only about the normal case.

**Do not ask about** facts you can look up, or small details where the existing
code already shows the way. Follow the code and list those as defaults.

When the user says "you decide", take your recommendation and record it as
delegated. When an answer is unclear or contradicts another, ask again before
moving on. If the user cannot answer now, stop after the current round. Do not
fill the gap with a guess and carry on.

The interview ends when nothing undecided could change the plan.

## 4. Settle the hard choices

For anything hard to reverse, such as a data model, a public API, a new dependency
or a new service, compare two or three real options inside a question. Say which
you would choose, why, and what it costs. Offer a decision record only when it is
hard to reverse, surprising later, and a real trade-off.

**When the change affects what the user sees,** follow `references/screens.md` in
`engineering-standards`. A new screen or a redesign needs its look in words and one
mockup, approved with the plan. In a project that already has a look, that look stays.

## 5. Write the plan

Save it where the project keeps plans, or in `docs/plans/<short-name>.md`. The
person or agent who builds it will not see this chat, so it must stand alone. Do not
send them to a skill or a tool that is not in the repo. Write the rule or the command
into the plan instead.

A plan has two readers, so it has two parts. **Part 1 is what the user approves**, and
it fits on about one page, also for a large task. **Part 2 is for the builder.** A
choice that the user should know about never appears only in part 2.

```markdown
# Plan: <name>

Status: draft
Branch: <type/short-description, from the git rules in engineering-standards>
Goal: <who gets what, in one or two sentences>

# Part 1: to approve

## Requirements
1. <behavior that can be tested, including failure cases>

## Not included
- <what someone might expect but will not get>

## Decisions
| Decision | Why | Decided by |
|---|---|---|
| | | you / delegated / project rule |

## Look
<only when a screen changes: the look in words, and the path of the mockup>

## Steps in short
1. <what works after this step>

## Stops
<steps that need approval when reached: deleting or rewriting stored data,
breaking a public API, changing sign-in or permissions, adding a paid service>

## Not proven
- <what could not be checked here, and who can check it>

# Part 2: for the builder

## Design
<files and layers that change, data and API shapes, and what stays the same>

## Steps
1. **<slice that works end to end>**
   - Files:
   - Tests: <the public function or endpoint, and the cases it must cover>
   - Covers requirements: <numbers>

## Defaults used
- <small detail>: <choice>, copied from <file>

## Proof
<how the finished feature will be shown working for real: the screen to open or
the call to make, and what should be seen>
```

Each step is a thin slice through all the layers it needs, so that something works
after every step. Approving the plan also approves the tests in part 2, so the
builder does not ask about them again. Say so when you ask for approval.

## 6. Check it before showing it

- Every requirement has a step and a test.
- The API and data shapes can carry everything that the screens and errors must show.
- Two requests at the same moment are covered wherever data is changed.
- Every file and function named as existing does exist.
- No "to be decided", no "handle errors properly", no step that says "etc".
- Everything in Decisions was found, answered or delegated. Nothing was guessed.

For a large task, also give the plan and the project rules to a fresh read-only
agent, following your normal rules for delegating. Ask only for missing
requirements, contradictions, unhandled failures, security or data risks, and
choices that are costly to undo. Ask it to try the riskiest claims, not only read them.
Fix the clear ones. Turn the rest into questions. If you cannot start another agent, say
so when you ask for approval, so that the user can have the plan reviewed.

## 7. Get approval

Always show the plan first, even when it is clear. In the chat give the goal, the
steps in one line each, the stops, the defaults, and the path to the file. Then
ask for approval in the question picker, and stop.

After approval, set `Status: approved` with the date. Build it with
`implement-task` if that skill is installed. If work later shows that the plan is
wrong, come back here, change the plan and ask again.
