# Python

Read the supported Python version in `pyproject.toml` first. Then follow the
project's formatter, linter and type checker settings over anything here.

## Defaults for a new project

`uv` for packages and the lock file, `ruff` for format and lint, `mypy` strict or
the project's checker, `pytest`, and `import-linter` or `tach` once there are
layers. Check current versions before adding any of them. Use the newest stable
Python that every dependency supports.

## Style

Follow the [Google Python Style Guide](https://google.github.io/styleguide/pyguide.html)
for comments, docstrings, naming and 80 columns. **Imports are the exception:**
Google imports modules, we import names.

**Imports.** Import each name from its full path, from our code and from
libraries. No relative imports, and no `import module` followed by `module.name`.

```python
# Yes
from sqlite3 import connect
from unittest import TestCase

from shop.handlers import get_order

# No
import sqlite3
import unittest

from . import handlers
```

This has no exceptions. When a bare name would clash or mislead, give it a clear
alias: `from json import dumps as json_dumps`, `from sys import exit as sys_exit`.
Never use `import *`.

**Names.** Every name we choose follows this table:

| What | Style | Example |
|---|---|---|
| Functions, methods, variables, parameters, modules, packages | `snake_case` | `list_orders` |
| Classes, exceptions, type aliases | `CapWords` | `OrderNotFoundError` |
| Constants | `UPPER_SNAKE_CASE` | `MAX_PAGE_SIZE` |
| Internal to a module or class | One leading underscore | `_send` |

Use whole words, and a verb for a function. The only exception is a name that a
library looks up itself, such as `do_GET` in `http.server`, `setUp` in `unittest` or
`visit_Name` in `ast`. Renaming one breaks the program, often without an error at
startup. For such a name:

- First ask whether another tool fits better. In a real web service, use the
  project's web framework, where handlers have normal names. `http.server` is not
  meant for production.
- Keep the exact name, and say in a comment that the library requires it.
- Keep the method short, and call a `snake_case` function that does the work.
- If the linter complains, add `@override` when the parent class defines the method.
  Otherwise use `# noqa: N802` on that line. Never turn the rule off for the project.

**Newest syntax.** Use everything the lowest version in `requires-python` allows,
and nothing newer. For example: `X | None`, `list[str]`, `class Box[T]`,
`type Name = ...`, `match` for shapes, `@override`. From 3.15 also `lazy from` for
slow imports, and `TypedDict` with `closed=True`. Remove `from __future__ import
annotations` once 3.14 is the lowest version.

**Data shapes.** The reader should see a name for every value.

| Data | Use |
|---|---|
| Known keys: rows, JSON, responses, options, several return values | `TypedDict`. This is the default |
| Needs methods, a rule it must keep, or must not change | Frozen dataclass with `slots=True` |
| Comes from outside: requests, files, other services | Pydantic or the framework's own tool, once, where it enters |
| Keys are data, such as totals by currency | `dict[str, int]` |
| Many items of one kind | `list[T]`, or `tuple[T, ...]` when it must not change |

- A `TypedDict` is only checked by the type checker, never at run time. Do not
  trust one that was filled from outside data.
- Do not return or pass a tuple whose positions mean different things, such as
  `tuple[int, dict]`. Use a `TypedDict` with named keys.

```python
class Response(TypedDict):
    """What a handler sends back."""

    status: int
    body: OrderBody | ErrorBody
```

**Docstrings.** Google format, and stricter than Google, which lets short functions
skip the sections. Every module, class, function and method has one, including private
ones and `__init__`. After the one-line summary:

- `Args:` describes every parameter. `*args` and `**kwargs` keep their asterisks.
- `Returns:` or `Yields:` describes every value given back.
- `Raises:` lists each exception and when it happens.
- `Attributes:` describes the public attributes of a class.

Leave out a section only when there is nothing to put in it. Do not repeat the type,
because the signature has it. Say what the type cannot: the unit, the range, what
`None` means. Test functions need no docstring, because their names explain them.
Update the docstring in the same change as the function.

```python
def add_sale(store: Store, *lines: SaleLine, **labels: str) -> int:
    """Saves one sale with all its lines.

    Args:
        store: Where the sale is saved.
        *lines: What was sold, at least one.
        **labels: Extra text for the receipt, by label name.

    Returns:
        The total in piasters.

    Raises:
        EmptySaleError: No lines were given.
    """
```

**Comments.** Put a short one above a business rule, a tricky step or a surprising
line, saying why it is there. Do not repeat what the code says.

**Easy to debug.** One step per line, with a named value for each step, rather
than nested calls or a long comprehension. Return early instead of nesting. Error
messages carry the values that explain them, but never secrets.

## Rules

- Type hints on every function. `Any` needs a reason.
- Money is `Decimal` or integer minor units with a currency. Never `float`.
- Datetimes carry a time zone. Store UTC. Take the clock as an argument when
  logic depends on it.
- Raise specific exceptions. The domain does not raise HTTP errors, and the entry
  point translates them.
- `Protocol` for a real boundary. Skip abstract base classes with one child.
- Keep imports free of side effects such as connections or file reads.

## Enforce it

```toml
[tool.ruff]
line-length = 80

[tool.ruff.lint]
select = ["ANN", "B", "C4", "D", "DTZ", "E", "F", "I", "N", "RUF", "S", "SIM", "TID", "UP", "W"]

[tool.ruff.lint.per-file-ignores]
"**/tests/**" = ["D", "S101"]

[tool.ruff.lint.pydocstyle]
convention = "google"

[tool.ruff.lint.flake8-tidy-imports]
ban-relative-imports = "all"

[tool.pydoclint]
style = "google"
arg-type-hints-in-docstring = false
check-return-types = false
skip-checking-short-docstrings = false
allow-init-docstring = true
```

Run `pydoclint` on the source folders, not on the tests. Ruff alone does not report a
function that has no `Args:` section at all.

`UP` keeps the syntax new, `D` checks docstrings and `N` checks names. Ruff has no rule for the import
style, so add this check to CI. It must print nothing:

```bash
git grep -nE '^[[:space:]]*(lazy )?import ' -- '*.py'
```

No tool finds confusing tuples, so look for those in review. For an existing project, add these rules as a separate task.

## Async

- No blocking call inside `async def`: `requests`, `time.sleep`, sync database
  drivers, heavy computation. Use an async client or a thread.
- One database session per request or task. Never share one across `gather`.
- Keep a reference to a background task, and handle its error. A lost task fails
  silently.

## SQLAlchemy and databases

- The service owns the transaction. A repository does not commit unless the
  project says so, and then every deferred commit needs a matching one.
- Load relationships on purpose. A lazy load in a loop is one query per row.
- Enforce uniqueness and references in the database too, not only in code.
- Bind parameters. Never build SQL from strings with outside data.
- Changing a model means a migration in the same change.

## Tests

- Test behavior through a public function. Expected values are literals from the
  requirement, not the same formula again.
- Use the real database engine for storage tests when it is cheap to run.
- Replace only what you do not own or cannot control: network, clock, randomness.

## Do not report these as errors

- From Python 3.14, `except A, B:` without parentheses is valid when there is no
  `as`. In older versions it is a syntax error.
  `mypy` still calls it a syntax error when `mypy` itself runs on an older Python.
  Run it on the version the project uses.
- From Python 3.14, annotations are evaluated lazily, so a forward reference does
  not need quotes.
