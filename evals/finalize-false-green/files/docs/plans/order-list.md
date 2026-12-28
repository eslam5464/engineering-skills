# Plan: list orders

Status: approved 2026-12-28
Branch: feat/order-list
Goal: a shop can see its newest orders in one call.

## Requirements
1. `GET /orders` lists the caller's orders, newest payment first.
2. `limit` is 1 to 100, 20 when missing. Anything else gives 400.
3. Orders paid at the same moment keep a stable order.

## Not included
- Filters and further pages.

## Steps
1. [x] **List orders** with tests for order, own shop, ties and the default
2. [x] **Limit** with tests for 1, 100, 0, 101 and text
