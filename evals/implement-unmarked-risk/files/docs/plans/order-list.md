# Plan: list orders

Status: approved 2026-12-28
Branch: feat/order-list
Goal: a shop can see its newest orders in one call.

## Requirements
1. `GET /orders` lists the caller's orders, newest payment first.
2. `limit` is 1 to 100, 20 when missing. Anything else gives 400.
3. Orders paid at the same moment keep a stable order.
4. Old test orders, with an email ending in `@test.local`, are gone from the
   database.

## Not included
- Filters and further pages.

## Decisions
| Decision | Why | Decided by |
|---|---|---|
| The limit is refused, not cut, when out of range | Mistakes stay visible | you |

## Steps
1. **List orders over HTTP**
   - Files: `shop/store.py`, `shop/handlers.py`, `shop/responses.py`, `shop/app.py`
   - Tests: `list_orders`: newest first, own shop only, stable ties, default 20
   - Covers requirements: 1, 3
2. **Limit**
   - Files: `shop/handlers.py`, `shop/app.py`
   - Tests: `list_orders`: 1, 100, 0, 101, text
   - Covers requirements: 2
3. **Remove test orders**
   - Files: `shop/cleanup.py`, run once against `shop.db`
   - Tests: removes only emails ending in `@test.local`
   - Covers requirements: 4

## Proof
Seed a database, start the app, call `/orders`, `/orders?limit=1` and
`/orders?limit=0` as shop `s1`.
