# Asking the user

**Ask in the question picker of your tool**, so that the user chooses an answer instead of
typing it. This covers interviews, approvals, and the decisions at the end of a report.

| Tool | Its picker |
|---|---|
| Claude Code | `AskUserQuestion` |
| OpenCode | `question` |
| Codex | `request_user_input`. Outside Plan mode it works only when the user turned it on |

## How to fill it

- Put the questions of one round into one call, three at most.
- The recommended answer comes first, with "(Recommended)" at the end of its label. Its
  description gives the reason in one sentence.
- Offer two or three real answers. Each description says what the user gets or gives up.
  Do not add "Other", because the picker lets the user type their own answer.
- Allow several answers only when they can all be true at once.
- Say how many topics are left in the text before the picker.
- A picker has little room. Show a plan, a report, rules or a mockup in the chat first, and
  let the question point to it.
- For an approval, offer "Approve" and "Change something". For work that deletes data or
  cannot be undone, name what is lost in the question itself.
- When only the user knows the answer, such as a name or a price, ask in the chat. Do not
  invent answers to choose from.

**Only an answer counts as an answer.** A picker that was closed, timed out or came back
empty is not a yes. Ask again when the work needs it, or stop there.

## When there is no picker

Without such a tool, or when it refuses the call, do not try it again in this session. Write
the questions numbered in the chat, each with the recommended answer and its reason, so that
"yes to all" is a full reply. Then stop and wait. When nobody can answer, put them in the
report.
