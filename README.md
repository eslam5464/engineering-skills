# Engineering skills

Agent skills for planning, building, reviewing and finishing software tasks.
They work in Claude Code, OpenCode and other tools that read `SKILL.md` files.

| Skill | Job | Status |
|---|---|---|
| `engineering-standards` | Rules for choosing a design, with files for Python, React, and Git with versions | Ready to try |
| `review-task` | Correctness review, then structure review, then a report | Ready to try |
| `plan-task` | Reads the project, interviews you in short rounds, writes a plan for approval | Ready to try |
| `implement-task` | Build one slice at a time, tests first | Planned |
| `finalize-task` | Final checks, docs and summary report | Planned |
| `setup-project` | Set up a new project, or learn an existing one | Planned |

## Install

Needs Node.js 22.20 or newer, and Git access to this repo.

```bash
npx github:eslam5464/engineering-skills
```

This installs the skills above, and the ones they rely on, for Claude Code and
OpenCode in all your projects. Then it prints three short steps: lines for your
global instructions, settings that turn off AI credit, and a Git hook that removes
any that is left. It does not change your settings for you.

Run it again to update everything. Add `--copy` if your system cannot create
symbolic links, or `--dry-run` to see the commands first.

| Also installed | From | License | Used for |
|---|---|---|---|
| `grilling`, `domain-modeling` | mattpocock/skills | MIT | The interview in `plan-task` |
| `grill-with-docs` | mattpocock/skills | MIT | The same interview, when you type it |
| `tdd` | mattpocock/skills | MIT | Writing code test first |
| `diagnosing-bugs` | mattpocock/skills | MIT | Finding the cause before fixing |
| `handoff` | mattpocock/skills | MIT | Moving to a new session, when you type it |
| `thermo-nuclear-code-quality-review` | cursor/plugins | MIT | The structure part of `review-task` |
| `caveman` | juliusbrussee/caveman | Apache-2.0 | Short chat replies |
| `eli5` | dreambigou/eli5 | MIT | Explaining to a chosen audience |

These come from their authors at their newest version, and nothing is copied into
this repo. Skills run with your agent's permissions, so read the changes when you
update.

**Not included on purpose**

- `implement` and `code-review` from mattpocock/skills do the same jobs as the
  skills here, and an agent would have to guess between them.
- `graphify` asks to be used for every codebase question and installs Python
  packages. Add it only to a large or unfamiliar project, from inside that project:

  ```bash
  npx skills add graphify-labs/graphify --skill graphify -a claude-code -a opencode -y
  ```

## Rules for this repo

- A skill holds the method. Facts about one project stay in that project's
  `AGENTS.md`.
- Frontmatter uses only `name` and `description`, so every tool accepts it.
- Keep a line only if an agent gets it wrong without it. Prove that with a test in
  `evals/` run with and without the skill.
- No em dashes or en dashes.

**Add a stack:** write `skills/engineering-standards/references/<stack>.md`, add
one row to the table in `SKILL.md`, and add a test case.

## Check

```bash
python3 scripts/check.py
python3 tests/commit_msg_test.py
uvx ruff check . && uvx ruff format --check scripts tests
```
