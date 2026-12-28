"""Turns requests into store and service calls."""

from shop.responses import OrderBody, Response
from shop.store import Store


def get_order(store: Store, shop_id: str, order_id: str) -> Response:
    """Shows one order of the caller's shop, or 404."""
    order = store.order(shop_id, order_id)
    if order is None:
        return {"status": 404, "body": {"error": "order not found"}}
    return {
        "status": 200,
        "body": {"id": order["id"], "paid_minor": order["paid_minor"]},
    }


def list_orders(store: Store, shop_id: str, query: dict[str, str]) -> Response:
    """Lists the newest orders of the caller's shop, or 400 for a bad limit."""
    try:
        limit = int(query.get("limit", "20"))
    except ValueError, TypeError:
        return {"status": 400, "body": {"error": "limit must be a number"}}
    if not 1 <= limit <= 100:
        return {"status": 400, "body": {"error": "limit must be 1 to 100"}}

    orders: list[OrderBody] = [
        {"id": order["id"], "paid_minor": order["paid_minor"]}
        for order in store.latest_orders(shop_id, limit)
    ]
    return {"status": 200, "body": {"orders": orders}}
