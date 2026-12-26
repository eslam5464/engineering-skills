# Python

Read the supported Python version in `pyproject.toml` first. Then follow the
project's formatter, linter and type checker settings over anything here.

## Defaults for a new project

`uv` for packages and the lock file, `ruff` for format and lint, `mypy` strict or
the project's checker, `pytest`, and `import-linter` or `tach` once there are
layers. Check current versions before adding any of them.

## Rules

- Type hints on every function. `Any` needs a reason.
- Values are frozen dataclasses. Outside data is checked where it enters, with
  Pydantic or the framework's own tool. Do not use Pydantic for every internal
  value.
- Money is `Decimal` or integer minor units with a currency. Never `float`.
- Datetimes carry a time zone. Store UTC. Take the clock as an argument when
  logic depends on it.
- Raise specific exceptions. The domain does not raise HTTP errors, and the entry
  point translates them.
- `Protocol` for a real boundary. Skip abstract base classes with one child.
- Keep imports free of side effects such as connections or file reads.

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
- From Python 3.14, annotations are evaluated lazily, so a forward reference does
  not need quotes.
