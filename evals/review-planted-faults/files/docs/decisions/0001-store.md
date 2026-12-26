# 0001: No interface for the store
Status: accepted. We have one database. `Store` is a concrete class and tests use
a real in-memory sqlite file. Do not add a Protocol for it.
