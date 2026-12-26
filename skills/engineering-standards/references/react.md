# React with TypeScript

Always TypeScript, with `strict` on. Read the installed versions of React and the
framework first, because their rules change between major versions.

## Next.js or Vite

React's own documentation recommends a framework for new apps, and building from
scratch when a framework does not fit the constraints. Decide with these facts,
give the user your recommendation with the reason, and let them confirm.

| Fact about the project | Points to |
|---|---|
| Public pages that must load fast and rank in search | Next.js |
| No separate backend, and the frontend needs server code | Next.js |
| Behind a login, with its own API in another service | Vite |
| Served as static files, inside a desktop app, or offline | Vite |
| Client app that also needs routing and data loading conventions | React Router in framework mode, on Vite |

With a Python API already in place, Next.js adds a second server to run, secure
and deploy. Choose it for rendering needs, not by habit. For an existing project,
keep what is there.

## Rules

- `any` and type assertions need a reason. Check API responses at the edge, or
  generate types from the API schema. An assertion on a response checks nothing.
- Work out values during render. An effect is for syncing with something outside
  React, not for deriving state or answering a click.
- State lives as low as possible. Server data belongs in the framework's loader or
  a query library, not copied into a global store.
- State that a user would share or reload belongs in the URL.
- Every data view handles loading, empty, error and no permission.
- Lists use stable IDs as keys. An index is fine only when the list never changes
  order.
- Split a component when it has two jobs. Pull logic into a hook when it is reused
  or worth testing alone. Skip container and presenter pairs by default.
- Use `memo`, `useMemo` and `useCallback` after measuring, or when an outside API
  needs a stable value. Check whether the project uses the React Compiler.
- Use design tokens and existing components before new styles.

## Accessibility

Real `button`, `a` and `label` elements. Everything works by keyboard. Focus is
visible, and moves into a dialog and back. Color is never the only signal. Check
right-to-left layout when the product supports it.

## Security

- Anything in the browser bundle is public, including environment variables with a
  public prefix.
- Hiding a button is not permission. The server checks every request.
- A server action or route handler is a public endpoint. Check the user and the
  input inside it.
- Avoid `dangerouslySetInnerHTML`. When it is needed, sanitize.

## Tests

Find elements by role and visible name, and act as a user does. Fake the network,
not your own hooks. Keep a few browser tests for the main flows.
