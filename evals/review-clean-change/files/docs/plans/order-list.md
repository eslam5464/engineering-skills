# Plan: list orders
Status: approved.
1. `GET /orders` lists the caller's orders, newest payment first.
2. `limit` is 1 to 100, 20 when missing. Anything else gives 400.
3. Orders paid at the same moment keep a stable order.
Not included: filters, further pages.
