# Engineering skills

> **Ask first. Build small. Prove it.**

Skills that make a coding agent work like a careful senior developer. It reads your
project, asks you the few questions that matter, and shows you a plan before it
writes code.

Works in **Claude Code**, **Codex** and **OpenCode**.

```bash
npx github:eslam5464/engineering-skills
```

## 🔁 The loop

*Set up once. Then four steps for every task, and you decide what matters.*

```mermaid
flowchart LR
    setup[setup-project] -->|once per project| plan[plan-task]
    idea([Your idea]) --> plan
    plan -->|you approve| build[implement-task]
    build --> review[review-task]
    review -->|bugs fixed| finish[finalize-task]
    finish --> report([Report for you])
    standards[[engineering-standards]] -.-> plan & build & review
```

After you approve the plan, the other steps run on their own. They stop only for a
real question or a risky change.

| Skill | Say this | You get |
|---|---|---|
| `setup-project` | "Set up this project" or "I have an app idea" | Once per project: agreed spec, screens and architecture, or tested rules for existing code |
| `plan-task` | "I want to add discounts" | Short questions, then a plan to approve |
| `implement-task` | "Build the plan" | One working slice at a time, tests first |
| `review-task` | "Review my branch" | Proven bugs fixed, everything else reported |
| `finalize-task` | "Is it done?" | Proof from real use, tidy docs and a summary report |
| `engineering-standards` | "Where should this code go?" | The rules that all the others follow |

Call one by name: `/plan-task` in Claude Code, `$plan-task` in Codex, or just ask
for it in any of them.

## 🤝 Five promises

1. **Three questions at most, then it waits.** Each comes with a recommended answer,
   so "yes" is enough.
2. **No silent guesses.** Every decision in a plan was found in your project,
   answered by you, or listed as a default.
3. **It stops before danger.** Deleting data, breaking an API, changing sign-in or
   paying for a service always needs your yes.
4. **Your name on your work.** No AI credit in commits, pull requests or branch
   names.
5. **Your tools stay yours.** `.agents`, `.claude` and `.codex` never enter a repo
   until you say yes.

## 🧠 The rules in one line each

| Topic | Remember |
|---|---|
| [Architecture](skills/engineering-standards/references/architecture.md) | A layer that only passes calls along is a layer to delete |
| [Design](skills/engineering-standards/SKILL.md) | Write for the person who debugs it at night |
| [System design](skills/engineering-standards/references/system-design.md) | Ask what happens when it runs twice |
| [Python](skills/engineering-standards/references/python.md) | Import names, name every value, one step per line |
| [React](skills/engineering-standards/references/react.md) | If you can work it out while rendering, do not store it |
| [Git and versions](skills/engineering-standards/references/git.md) | `feat/held-carts`, not `claude/bright-fox`. `feat` raises MINOR, `fix` raises PATCH |

Your project's own `AGENTS.md` always beats these rules.

## ⚡ Install

*One command, one shared copy, three tools.*

You need Node.js 22.20 or newer, and Git access to this repo. The command at the top
installs everything into `~/.agents/skills` and links Claude Code to it. Run it
again to update.

| Option | Use it when |
|---|---|
| `--dry-run` | You want to see the commands first |
| `--copy` | Your system cannot create symbolic links, as on some Windows setups |

It never edits your settings. It prints three short steps for you to do once:

1. Lines for your global instructions.
2. Settings that turn off AI credit.
3. A Git hook that removes any credit that is left.

## 🧰 What comes with it

*Good skills by other people, installed from their own repos and never copied here.*

| Skill | From | License | Used for |
|---|---|---|---|
| `grilling`, `domain-modeling` | mattpocock/skills | MIT | The interview in `plan-task` |
| `grill-with-docs` | mattpocock/skills | MIT | The same interview, when you call it |
| `tdd` | mattpocock/skills | MIT | Tests before code |
| `diagnosing-bugs` | mattpocock/skills | MIT | The cause before the fix |
| `handoff` | mattpocock/skills | MIT | Moving to a new session, when you call it |
| `thermo-nuclear-code-quality-review` | cursor/plugins | MIT | The structure part of `review-task` |
| `caveman` | juliusbrussee/caveman | Apache-2.0 | Short chat replies |
| `eli5` | dreambigou/eli5 | MIT | Explaining to anyone |

You get their newest version each time. Skills run with your agent's permissions, so
read what changed when you update.

<details>
<summary><b>Left out on purpose</b></summary>

- `implement` and `code-review` from mattpocock/skills do the same jobs as the skills
  here, and an agent would have to guess between them.
- `graphify` asks to be used for every codebase question and installs Python
  packages. Add it only to a large or unfamiliar project, from inside that project:

  ```bash
  npx skills add graphify-labs/graphify --skill graphify -a claude-code -a codex -a opencode -y
  ```

</details>

## 🩺 When something is off

| You see | Try |
|---|---|
| The agent ignores a skill | Call it by name. Then check that the global instructions are in place |
| A skill appears twice in Codex | Delete the older copy in `~/.codex/skills` |
| AI credit in a commit | Check that `git --version` is 2.54 or newer. Older versions ignore the machine-wide hook |
| `npx` cannot find the repo | Sign in to GitHub on this machine: `gh auth login` |

## 🛠️ Change something

*If the agent gets it right without the line, delete the line.*

- **A skill holds the method.** Facts about one project stay in that project's
  `AGENTS.md`.
- **Prove it.** Run a case from `evals/` with and without the skill. No difference
  means no reason to keep it.
- **Stay portable.** Frontmatter has only `name` and `description`, and no skill
  depends on one tool.
- **No em dashes or en dashes.**

**Add a language in three moves:** write
`skills/engineering-standards/references/<stack>.md`, add its row in `SKILL.md`, add a
test case.

Before you push:

```bash
python3 scripts/check.py
python3 tests/commit_msg_test.py
uvx ruff check . && uvx ruff format --check scripts tests
```
