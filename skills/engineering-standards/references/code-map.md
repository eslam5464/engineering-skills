# When searching takes too much

**The sign:** about 15 searches or file reads for one question, your helpers' included, and
still no clear answer. Before you suggest anything, try once more with an exact name, one
folder, or the entry point. Often the search was too broad.

## A map that is already there

When `graphify-out/graph.json` exists and `graphify --version` works, use the map as
described below. Nothing needs to be asked.

## Offer it once

Finish the step that you are in. Then ask, as described in [questions.md](questions.md):

> Finding things in this codebase takes many searches. Graphify builds a map of the code, so
> that I can look things up instead. Install it? It adds a program of about 180 MB to your
> computer, one skill to this project, and the map, about <size>. The map is built on your
> computer, without an AI model.

For the size, count the files in Git. It was 6 MB for 200 files and 170 MB for 7,000.

Recommend yes only when more work in this codebase is coming. Promise no number of saved
tokens, because it depends on the question. After a no, go on without it and do not ask again
in this task. In a review of someone else's code, install nothing. Mention it in the report.

## After a yes

Run these in the project's top folder:

```bash
uv tool install graphifyy
graphify install --project --platform agents
graphify extract . --code-only
```

- **The package has two "y" at the end.** Similar names belong to other people. Without `uv`,
  use `pipx install graphifyy`.
- **Use `--platform agents` and no other.** It writes one copy to `.agents/skills`. The other
  platforms add hooks, their own rules in `AGENTS.md` and a second copy of the skill.
- Before the third command, add `graphify-out/` to `.gitignore`. Each computer builds its own
  map. The skill in `.agents/skills/graphify` follows the project's choice for skills.
- For Claude Code, run `node .agents/skills/setup-project/scripts/link.mjs` when
  `.claude/skills` is not a link to `.agents/skills`, and make sure that `.gitignore` holds
  `.claude/skills`.
- If a command fails, show the error and continue without the map.

## Use the map for relations, and search for text

| You want | Run |
|---|---|
| Who calls this, or what it calls | `graphify callers NAME`, `graphify callees NAME` |
| Where something is defined | `graphify def NAME` |
| What a file contains | `graphify outline FILE` |
| How two parts are connected | `graphify path "A" "B"` |
| How a feature is spread over files | `graphify query "QUESTION"` |

- When a name is "ambiguous", use the class too: `graphify callers Order.save`.
- **Always read the `graph-miss` lines** at the end of a `callers` result. The map often misses
  calls through another object, such as `order.save()`, and lists them there.
- Use your normal search for exact text, error messages, settings and documents.
- **The map is a pointer, not proof.** Read the lines that it names before you rely on them.
  A `query` result can be cut off, and says so.
- The skill says to use the map for every question about the code. This page wins.

## Keep the map current

An old map is worse than none, because it points to code that is gone. It reads only changed
files, needs no AI model, and took 2 seconds for 200 files and 20 seconds for 2,900.

| When | Run |
|---|---|
| Before the first lookup of a task, and again after you changed code | `graphify update .` |
| After a pull, a merge or another branch | The same |
| After a large refactor, when names that are gone still show up, or the update refuses | `graphify update . --force` |
| In a new worktree, which has no map | `graphify extract . --code-only` |
| After an update of the program | `uv tool upgrade graphifyy`, then the second command of "After a yes", then `graphify update . --force` |

When a lookup says that the search found lines which the map does not have, trust the search
and update the map.

**Git hooks are the user's choice.** `graphify hook install` updates the map in the
background after each commit, pull and branch change. Do not run it on your own. Offer it
only when updates take so long that they disturb the work, and say what it does: it writes
four hook files and a line in `.gitattributes`. Check `git config core.hooksPath` first. When
the project keeps its hooks in the repo, those files would go into Git for everyone. The
hooks also skip worktrees, and a lookup right after a commit can still see the old map.

**To remove it,** delete `.agents/skills/graphify` and `graphify-out`, then run
`uv tool uninstall graphifyy` if no other project uses it.
