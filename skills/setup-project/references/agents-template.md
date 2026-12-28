# Template for AGENTS.md

Delete every section that has nothing real to say. Replace every `<...>`.

```markdown
# <Project name>

<What it does and for whom, in one or two sentences.>

## Where things are
| Path | Contents |
|---|---|
| `<path>` | <what lives here, and what must not> |

## Commands
<Only commands that were run and worked.>
- Install: `<command>`
- Check everything before a commit: `<command>`
- Start: `<command>`

## Rules
- <A rule that a newcomer would break. Name the tool that enforces it, or say that
  nothing does.>

## Known traps
- <Something that looks wrong but is right, or looks safe but is not.>

## Always ask first
- <Risky actions in this project: shared data, public API, sign-in, paid services.>

## Documents
<Only the ones that exist. Read the matching one before changing that area.>
| Document | What it settles |
|---|---|
| `GLOSSARY.md` | Terms, for names in code and on screens |
| `docs/spec.md` | <numbered requirements> |
| `docs/adr/` | Decisions that are hard to reverse, and why |
| `docs/plans/` | Plans of single tasks |

<!-- The script writes the marked section with the shared rules below this line. -->
```

## Examples

| Weak line | Useful line |
|---|---|
| Write clean code | Leave it out |
| Use Python | Leave it out, `pyproject.toml` shows it |
| Be careful with money | Amounts are integer piasters in `*_minor` columns. Never use `float`. Nothing enforces this |
| Run the tests | `uv run pytest -m "not slow"` before a commit. The full set needs Docker |
