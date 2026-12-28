# When a skill is missing

Another skill told you to load one of these, and it is not installed. Never install it
on your own, because a skill is other people's text that runs with your permissions.
Never carry on in silence either.

**Ask once in this task,** before the step that needs it:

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
| `thermo-nuclear-code-quality-review` | cursor/plugins | The structure review |
| `frontend-design` | anthropics/skills | Design of screens |
| `caveman` | juliusbrussee/caveman | Short chat replies |
| `eli5` | dreambigou/eli5 | Explaining to anyone |

Offer only what is in this table. The one exception is `graphify`, which `setup-project`
offers for a very large codebase. If one of our own skills is missing, ask the user to
run `npx github:eslam5464/engineering-skills`.

**After a yes,** install that skill and nothing else:

```bash
npx -y skills@1.12.2 add <source> -y -g --skill <skill> --agent <tool>
```

- `<tool>` is `claude-code`, `codex` or `opencode`. Repeat `--agent` for every tool that
  already has `engineering-standards`.
- Leave out `-g` when `engineering-standards` is installed in this project only.
- Then read the new `SKILL.md` from the skills folder yourself. A running session may
  not list it yet.
- If the install fails, show the error and continue as after a no.

**After a no, or when nobody can answer,** work without it. Follow the rules of the skill
that you are in, and write in the report which skill was missing and what you did
instead. Do not ask again in this task. In the next task that needs it, ask again.
