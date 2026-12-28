"""Turns requests into store and service calls."""

from shop.responses import Response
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
