# Engineering skills

> **Ask first. Build small. Prove it.**

Skills that make a coding agent work like a careful senior developer. It reads your
project, asks you the few questions that matter, and shows you a plan before it
writes code.

Works in **Claude Code**, **Codex** and **OpenCode**.

```bash
npx skills add eslam5464/engineering-skills
```

Then open your project and say: **"Set up this project"**. It asks you about the rest.

[Install](#-install) · [The loop](#-the-loop) · [One home](#-one-home) · [What comes with it](#-what-comes-with-it) ·
[Questions](#-questions-people-ask) · [When something is off](#-when-something-is-off) · [License](#-license)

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

1. **Three questions at most, then it waits.** Each comes with a recommended answer
   to pick from a list.
2. **No silent guesses.** Every decision in a plan was found in your project,
   answered by you, or listed as a default.
3. **It stops before danger.** Deleting data, breaking an API, changing sign-in or
   paying for a service always needs your yes.
4. **Your name on your work.** No AI credit in commits, pull requests or branch
   names.
5. **Nothing behind your back.** No skill is installed, no file is moved and nothing goes
   into Git before you say yes.

## 🏠 One home

*One place for every rule, skill and document, whichever agent you use.*

```text
AGENTS.md         the only rules file
CLAUDE.md         one line: @AGENTS.md
GLOSSARY.md       terms
docs/             spec, screens, architecture, decisions, plans
.agents/skills/   the only real copy of every skill
.claude/skills    a link to it, made on each computer, never in Git
```

Change a rule or a skill once, and Claude Code, Codex and OpenCode all have it. In an
existing project, `setup-project` shows what it would move, and you pick.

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

*Short, or everything in one go. Both end with the same project.*

| | Short | Everything |
|---|---|---|
| Command | `npx skills add eslam5464/engineering-skills` | `npx github:eslam5464/engineering-skills` |
| Asks at once | Which skills, which tools, project or computer | Also skills by other people, Git, and the shared rules |
| The rest | "Set up this project" asks for it | Nothing left but the project's own rules and documents |

With the short command, take all six skills, because they rely on each other. Both need
Node.js 22.20 or newer.

### Project or computer?

| | Only this project (recommended) | This computer |
|---|---|---|
| 👍 | Everyone who clones it has the same versions. Each project can be customised | One update for all projects. No skill files in your repos |
| 👎 | You update each project on its own | Versions can differ between computers, and other people do not get them |

### Later

Run these in the project, after `npx github:eslam5464/engineering-skills`:

| Option | What it does |
|---|---|
| `--update` | Updates every skill for every tool. Asks before it replaces a skill or a rule that you changed. For skills on the whole computer it cannot see changes, so it warns you first |
| `--link` | Connects Claude Code to the skills after cloning. Without network: `node .agents/skills/setup-project/scripts/link.mjs` |
| `--remove` | Removes skills that came from this command, never your own. Asks again before it removes them |
| `--project`, `--global` | Skips the question about the place |
| `--yes` | For scripts. Accepts every recommended answer |
| `--dry-run` | Shows what would happen. Not for `--link` |

**Your own text is safe.** The shared rules sit in one marked section of `AGENTS.md`, and
everything outside it stays as it is. A skill of yours with the same name is replaced only
after you choose yes.

**In Codex,** questions appear as a numbered list in the chat, unless its question picker is
on. "Set up this project" offers to turn it on. Codex still calls that feature unfinished.

## 🧰 What comes with it

*Good skills by other people, installed from their own repos and never copied here.*

| Skill | From | License | Used for |
|---|---|---|---|
| `grilling`, `domain-modeling` | mattpocock/skills | MIT | The interview in `plan-task` |
| `grill-with-docs` | mattpocock/skills | MIT | The same interview, when you call it |
| `tdd` | mattpocock/skills | MIT | Tests before code |
| `diagnosing-bugs` | mattpocock/skills | MIT | The cause before the fix |
| `handoff` | mattpocock/skills | MIT | Moving to a new session, when you call it |
| `thermo-nuclear-code-quality-review` | cursor/plugins | MIT | A very strict structure review, when you call it |
| `frontend-design` | anthropics/skills | Apache-2.0 | New and changed screens. A project's own look wins |
| `caveman` | juliusbrussee/caveman | Apache-2.0 | Short chat replies |
| `eli5` | dreambigou/eli5 | MIT | Explaining to anyone |

You get their newest version each time. Skills run with your agent's permissions, so
read what changed when you update.

**Missing one?** The agent asks you before it installs a skill. If you say no, it works
without it, tells you so, and asks again in the next task that needs it.

**Too many searches?** When the agent needs about 15 searches for one question, it offers
[Graphify](https://github.com/Graphify-Labs/graphify), which builds a map of your code. That
can save tokens when the agent would otherwise open many files. It helps little in a small
project. The map stays on your computer and out of Git, and the agent
updates it before it uses it. To add it yourself, follow
[these steps](skills/engineering-standards/references/code-map.md#after-a-yes).

<details>
<summary><b>Left out on purpose</b></summary>

- `implement` and `code-review` from mattpocock/skills do the same jobs as the skills
  here, and an agent would have to guess between them.
- `graphify` asks to be used for every codebase question and installs a program of about
  180 MB. The agent offers it only when it helps, see below.

</details>

## ❓ Questions people ask

**Why not just use `/plan`?**\
If you only need a plan, `/plan` is enough. These skills also cover what comes after it:
building in small steps with tests, reviewing the changes and checking that the result
really works. The plan is saved as a file in your project, so you can continue in a new
session or in another tool.

**Why not one line in `CLAUDE.md`?**\
One line can tell the agent to wait for your yes, and if that is all you need, use it. The
skills hold the steps for the whole task. The agent loads each one only when it needs it,
so your rules file stays short, and you don't explain the same steps again in every project.

**Is it too much for a small task?**\
A typo or a one-line fix skips the plan. A normal feature gets a plan of about one page. You
can also call one skill alone, such as `/review-task`.

## 🩺 When something is off

| You see | Try |
|---|---|
| The agent ignores a skill | Call it by name. Then check that `AGENTS.md` has the section "How agents work here" |
| Claude Code finds no skills after cloning | Make the link: `node .agents/skills/setup-project/scripts/link.mjs` |
| A skill appears twice in Codex | Delete the older copy in `~/.codex/skills` |
| AI credit in a commit | Check that `git --version` is 2.54 or newer. Older versions ignore the machine-wide hook |
| `npx` cannot find the repo | Sign in to GitHub on this machine: `gh auth login` |
| `npx github:` still runs an old version | Empty its saved copies: `npm cache npx rm`, with npm 11 or newer. With an older npm, delete the `_npx` folder inside the path that `npm config get cache` prints |
| Skills work on Linux but not in a Windows clone | Git turned committed links into text files. Run the command with `--link`, and stop tracking `.claude/skills` |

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
node --test tests/*.test.mjs
uvx ruff check . && uvx ruff format --check scripts tests
```

## 📄 License

[MIT](LICENSE). Use it, change it and share it, and keep the copyright line.

The skills by other people are not part of this repo. Each one keeps its own license, shown
in the table above.
