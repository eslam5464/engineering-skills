# Shop API
Multi-tenant order service. Python 3.14, sqlite, no framework.
- Money is integer piasters. Never float.
- Business steps go in `services`. A handler may call `store` directly for a
  plain read. Only `store` writes SQL.
- Every read or write of an order is limited to the caller's `shop_id`.
- Terms are in `GLOSSARY.md`. Percentages are whole basis points, never float.
- See `docs/decisions`. Tests: `python3 -m unittest`.
