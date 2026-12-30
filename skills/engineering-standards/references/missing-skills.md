# When a skill is missing

Another skill told you to load one of these, and it is not installed. Never install it
on your own, because a skill is other people's text that runs with your permissions.
Never carry on in silence either.

**Ask once in this task,** before the step that needs it, as described in
[questions.md](questions.md):

> `tdd` from mattpocock/skills is not installed. `implement-task` uses it to write tests
> before code. Install it? I recommend yes. Without it I follow the short rules in
> `implement-task`.

Several missing skills are one question. It counts toward the three questions of a round.

| Skill | Source | Used for |
|---|---|---|
| `tdd` | mattpocock/skills | Tests before code |
| `grilling` | mattpocock/skills | The method for interviews |
| `domain-modeling` | mattpocock/skills | Clear terms and the glossary |
| `grill-with-docs` | mattpocock/skills | Only when the user calls it |
| `diagnosing-bugs` | mattpocock/skills | The cause before the fix |
| `handoff` | mattpocock/skills | Only when the user calls it |
| `thermo-nuclear-code-quality-review` | cursor/plugins | Only when the user calls it |
| `frontend-design` | anthropics/skills | Design of screens |
| `caveman` | juliusbrussee/caveman | Short chat replies |
| `eli5` | dreambigou/eli5 | Explaining to anyone |

Offer only what is in this table. The one exception is `graphify`, when searching takes too
much. [code-map.md](code-map.md) says when to offer it and how to install it. If one of our own skills is missing, ask the user to
run `npx skills add eslam5464/engineering-skills`.

**After a yes,** install that skill and nothing else:

```bash
npx -y skills@1.12.2 add <source> -y --copy --agent universal --skill <skill>
```

- Run it in the project's top folder. It writes to `.agents/skills`, the only real copy.
- Add `-g` when `engineering-standards` is installed for the whole computer, in
  `~/.agents/skills`.
- Codex and OpenCode find it there. For Claude Code, run
  `node .agents/skills/setup-project/scripts/link.mjs`, or the same file below `~` with `~` as
  its last argument.
- Then read the new `SKILL.md` from that folder yourself. A running session may not list
  it yet.
- If the install fails, show the error and continue as after a no.

**After a no, or when nobody can answer,** work without it. Follow the rules of the skill
that you are in, and write in the report which skill was missing and what you did
instead. Do not ask again in this task. In the next task that needs it, ask again.
