# When a change affects what the user sees

This covers new screens, redesigns, and new or moved parts on a screen. It does not cover
a text fix, or a change behind the screen that looks the same afterward.

Load the `frontend-design` skill by name. If it is missing, follow
[missing-skills.md](missing-skills.md).

## Whose look wins

| The project | What to do |
|---|---|
| Has a look: a design system, theme, style guide, `docs/screens.md`, or screens that already share one | **The project wins.** Keep its colors, fonts, spacing and components. Use `frontend-design` only for layout, wording, empty and error states, and judging the result |
| Has no look yet, or the user asked for a new one | Follow `frontend-design` fully, and agree on the direction before building |

`frontend-design` asks for bold and unusual choices. On one new button in a finished app,
that is a mistake. If the existing look has a real problem, such as text that cannot be
read, report it and leave the look alone.

## Before code: agree on it

For a new screen or a redesign, the plan holds:

- **The look in words:** four to six colors with their values, the fonts and their roles,
  the layout, and the one thing that makes it memorable. For a project with a look, name
  the existing components instead.
- **One mockup:** a single HTML file next to the plan, `<plan-name>-mockup.html`. It opens
  without a server and without the network, uses invented but realistic content, and
  shows the normal state and one empty or error state. It is a picture to decide from.
  Do not copy its code into the product.

Show both with the plan, and tell the user how to open the mockup. Approving the plan
approves the look. For a small change to an existing screen, one sentence about where it
goes and which component it uses is enough.

## While building

- Build to the approved look with the project's own components and tokens. A difference
  that the user would notice is a question, not a decision.
- Every state exists: loading, empty, error, long text, and no permission.
- It works by keyboard with a visible focus, at 320 px wide, with reduced motion, with
  enough contrast, and in every language and direction that the project supports.
- Look at a screenshot before you call the step done.

## In review

Take screenshots of the real result at phone and desktop width, and compare them with the
approved look, or with the neighboring screens when nothing was approved. A visible
difference from what was approved is a missed requirement. An idea for a better look is
optional, and is only reported.
