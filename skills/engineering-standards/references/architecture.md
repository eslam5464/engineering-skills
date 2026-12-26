# Choosing an architecture

Decide per project, and per module when modules differ. Ask the user before
choosing for a new project. For an existing one, name what is already there first.

## What fits

| Situation | Choose | Do not add |
|---|---|---|
| Script, tool, one-off job | Modules and functions | Layers |
| Mostly create, read, update, delete | Layered: entry point, service, data access | A domain model separate from the stored model |
| Real business rules that will live for years | Layered with a pure core. The core imports no framework, UI or database library | An interface for every repository |
| Several external systems, or infrastructure likely to be replaced | Clean or hexagonal. The domain defines the ports, adapters implement them | Ports for things that will never be replaced |
| Teams that must release separately, or parts that scale very differently | Separate services | Services split only for tidiness |

Default to one deployable application with clear module boundaries. Splitting it
later is easier than joining services that were split too early.

## Layered and clean are different choices

In a layered design, business logic calls the data access layer and depends on
it. In a clean design, the data access layer depends on interfaces that the domain
owns. Pick one direction for a module and write it down. Mixing both gives the
cost of each and the protection of neither.

A pure core with layers around it is a common middle: rules are plain functions
and values, and services fetch data, call the core and save the result.

## Rules for any of them

- Dependencies point one way. A cycle between modules means a boundary is wrong.
- Entry points (HTTP handlers, screens, jobs) translate input and output. They do
  not decide business outcomes.
- One layer owns the transaction. It is the one that knows what a complete
  business step is.
- Stored records do not leak to entry points when holding one lets a caller
  change or lazily load data.
- A layer that only forwards calls should be removed, unless a boundary check
  relies on it.

## Signs of too much

An interface with one implementation and no test double. A mapper between two
identical shapes. A factory that builds one thing. A base class with one child.
Configuration nobody sets. Remove these unless the project recorded a reason.

## Record hard-to-reverse choices

Write a short decision record with: context, decision, why the alternatives lost,
consequences, what is not proven yet, and the tests that must pass.
