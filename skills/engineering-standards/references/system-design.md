# System design checks

Use this when a change crosses a process, a network or a data store. Skip the
rows that do not apply. Do not add infrastructure to answer a question nobody
has: a queue, a cache or a replica needs a number or a failure that justifies it.

| Question | A good answer names |
|---|---|
| What happens when the other side is slow or down? | A timeout, and what the user sees |
| What happens when the call is repeated? | An idempotency key or a natural unique rule |
| Is it safe to retry? | Which errors are retried, how many times, with growing waits and jitter |
| What must commit together? | One transaction, or an outbox when a message must follow a commit |
| Who owns each piece of data? | One writer per kind of record |
| How stale can a read be? | A limit, and where the age is shown |
| What do two users doing this at once get? | A lock, a version check or a unique constraint |
| What grows without limit? | Paging, a retention rule, or a queue limit |
| How does old code meet new data during a release? | Expand, migrate, then contract |
| Who may do this? | A check on the server, for this record and this tenant |
| How will we know it broke? | One log line, metric or alert that a person will see |

## Common mistakes

- Sending a message or calling an API inside a database transaction. The commit
  can fail after the message left.
- Check, then act, without a constraint. Two requests both pass the check.
- Caching without saying what clears the entry.
- Retrying a payment or an email with no idempotency key.
- Trusting a tenant or user ID that came from the request body.
- Estimating load without writing down the estimate.
