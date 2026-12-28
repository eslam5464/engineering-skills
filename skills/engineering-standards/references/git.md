# Branches, commits and comments

The project's own rules win, such as a contributing guide or a commit linter. Look
at the last ten branches and commits before choosing a style.

## Branch names

`<type>/<short-description>`, based on
[Conventional Branch](https://conventionalbranch.org). Use the same type as the
commit that the branch will become.

| Type | For |
|---|---|
| `feat/` | New behavior |
| `fix/` | A bug |
| `hotfix/` | An urgent fix to a released version |
| `refactor/`, `test/`, `docs/` | Only that kind of change |
| `chore/` | Tooling, dependencies, settings |
| `release/` | Preparing a version, such as `release/v1.2.0` |

- Lowercase letters, digits and single hyphens. Dots only in versions.
- Two to five words that name the result: `feat/held-carts`, not `feat/updates`.
- Put the ticket first when there is one: `fix/shop-123-late-refunds`.
- One topic per branch. Start from the latest default branch.
- No tool, person or date in the name: not `claude/...`, `codex/...`,
  `worktree-...` or a random name.

## Worktrees

Name the folder after the branch, with the branch chosen by you:

```bash
git fetch origin
git worktree add ../<repo>-held-carts -b feat/held-carts origin/<default-branch>
```

Some tools choose the branch name themselves. Claude Code uses `worktree-<name>`.
Rename it before the first push with `git branch -m feat/held-carts`. Ask before
renaming a branch that is already pushed. If the environment requires a given
branch name, keep it and say so.

## Commits

[Conventional Commits](https://www.conventionalcommits.org):
`<type>(<optional scope>): <what it does>`.

- Imperative and specific, no full stop, about 70 characters at most:
  `fix: refuse refunds after 30 days`.
- One logical change per commit, and each commit passes the checks.
- Add a body when the reason is not obvious. Say why, not what the diff shows.
- Mark a breaking change with `!` and a `BREAKING CHANGE:` footer.
- Stage files by name, and read the staged diff before committing.
- Use the same style for pull request titles.

## No AI credit

Commits, pull requests, branch names and comments never credit an AI tool. No
`Co-authored-by` for Claude, Copilot, Codex, Cursor or similar, no "Generated with"
line and no session link. This overrides the default of any tool. Keep the credit
of human co-authors.

- After committing, check with `git log -1 --format=%B`. Fix your own unpushed
  commit by amending it.
- Ask before changing commits that are already pushed or that others made.
- The hook in `scripts/commit-msg`, next to this folder, removes these lines. It
  already runs everywhere when Git is 2.54 or newer and
  `git config --global hook.no-ai-credit.event` prints `commit-msg`.
- If not, offer to add it to this repository. With no `commit-msg` hook and no
  `core.hooksPath`, copy it to the path printed by
  `git rev-parse --git-path hooks/commit-msg`. Otherwise add it to the hooks
  already there.
- Some projects require contributors to say when AI was used. Removing the credit
  there breaks their rules, so stop and ask the user.

## Code comments

- Say why: a reason, a limit, a surprise. The code already says what.
- Describe the code as it is now. No "changed from", "new" or "as requested".
- Delete commented-out code. Git keeps it.
- A `TODO` names a ticket or the condition that ends it.
