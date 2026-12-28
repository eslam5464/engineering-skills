# One home for skills, rules and documents

Every coding agent should find the same thing in the same place.

```text
AGENTS.md         the only rules file: the project's rules, and one marked section of
                  shared rules
CLAUDE.md         one line: @AGENTS.md
GLOSSARY.md       terms
docs/             spec.md, screens.md, architecture.md, adr/, plans/
.agents/skills/   the only real copy of every skill
.claude/skills    a link to it, made on each computer, never in Git
skills-lock.json  which skills and versions
```

Codex and OpenCode read `AGENTS.md` and `.agents/skills`. Claude Code reads `CLAUDE.md` and
`.claude/skills`, so one line and one link lead it to the same files. Create a document
only when there is something to put in it.

## Look first

Find out what the project already has, without changing anything:

| Look for | It belongs in |
|---|---|
| Rules in `CLAUDE.md`, `.claude/CLAUDE.md`, `.cursorrules`, `.cursor/rules/`, `.github/copilot-instructions.md`, `CONTRIBUTING.md` | `AGENTS.md`. Leave rules that are only for people in `CONTRIBUTING.md` |
| Skills in `.claude/skills` that are not links, or in other agent folders | `.agents/skills` |
| Specs, plans, designs and decision records in the root, a wiki folder or elsewhere | `docs/` |
| Terms explained in a README or a spec | `GLOSSARY.md` |

A `README.md` stays where it is. So does a document that a tool or website builds from its
current place, and anything whose place another system needs.

## Show one list, and let the user pick

Ask once, with the whole list. This is one question, not one for each line:

> I would move these. Tell me which ones, or say "all":
>
> 1. The 6 rules in `CLAUDE.md` to `AGENTS.md`, word for word. `CLAUDE.md` keeps `@AGENTS.md`
> 2. `.claude/skills/deploy` to `.agents/skills/deploy`
> 3. `DESIGN.md` to `docs/architecture.md`, and correct the 3 links to it

Then make only the moves that the user picked:

- Use `git mv` for tracked files, so that their history stays.
- Move rules word for word. When two files disagree, ask which one is right.
- Search for the old path in the whole repo, and correct every link and import to it.
- Never overwrite. If the target exists, show both and ask.
- What the user did not pick stays, and `AGENTS.md` points to it where it is.

## The parts that the scripts do

Both scripts are in this skill's `scripts` folder, and need Node.js 22.20 or newer.

| Part | Command, from the project's top folder | When |
|---|---|---|
| The link for Claude Code | `node .agents/skills/setup-project/scripts/link.mjs` | After installing, moving a skill or cloning. It never deletes a skill that exists only in `.claude/skills` |
| The shared rules | `node .agents/skills/setup-project/scripts/rules.mjs show`, then `write` | Show the text to the user first, and run `write` only after a yes. It writes the marked section and creates `CLAUDE.md` when there is none |

If the skills are installed for the whole computer, the scripts are below `~/.agents/skills`
and take the project folder as the last argument. `link.mjs` is not needed then.

Never write or change the marked section by hand. The user may edit it, and the update
command compares it.

## After the short install

`npx skills add eslam5464/engineering-skills` installs only our own skills. When something from
the layout is missing, offer the rest in one question: the skills by other people that are
useful here, from `references/missing-skills.md` of `engineering-standards`, the shared rules,
and whether `.agents` and `skills-lock.json` go into Git. I recommend yes to all three.
Put the full text of the shared rules into that message, from `rules.mjs show`, because the
user approves words that every agent will follow.

## What goes into Git

| Path | Recommend | Why |
|---|---|---|
| `.agents/`, `skills-lock.json` | In Git | Every computer gets the same skills with `git pull` |
| `.claude/skills` | Always ignored, written without a slash at the end | Git on Windows turns a committed link into a text file |
| The rest of `.claude/`, `.codex/` | Ignored | They hold one person's tool settings |

When skills go into Git, add the file `.agents/.gitattributes` with the line `* -text`.
Otherwise Git on Windows changes the line endings, and the shell scripts stop working.

If Git already tracks links in `.claude/skills`, ask before `git rm -r --cached .claude/skills`.
Then run `link.mjs`.
