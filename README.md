# Engineering skills

Agent skills for planning, building, reviewing and finishing software tasks.
They work in Claude Code, OpenCode and other tools that read `SKILL.md` files.

| Skill | Job | Status |
|---|---|---|
| `engineering-standards` | Rules for choosing a design, with Python and React files | Ready to try |
| `review-task` | Correctness review, then structure review, then a report | Ready to try |
| `plan-task` | Interview, options and an approved plan | Planned |
| `implement-task` | Build one slice at a time, tests first | Planned |
| `finalize-task` | Final checks, docs and summary report | Planned |
| `setup-project` | Set up a new project, or learn an existing one | Planned |

## Install

Needs Node.js 22.20 or newer, and Git access to this repo.

```bash
npx skills add eslam5464/engineering-skills -g --skill '*' -a claude-code -a opencode -y
npx skills add cursor/plugins -g --skill thermo-nuclear-code-quality-review -a claude-code -a opencode -y
```

The second command installs the structure review that `review-task` reads. It is
an MIT licensed skill by Cursor and is not copied into this repo. Without it,
`review-task` falls back to `engineering-standards` and says so.

Run the first command again to update and to pick up new skills. Add `--copy` if
your system cannot create symbolic links.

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
```
