"""Turns requests into service calls."""

from shop.errors import NotFoundError
from shop.store import Store


def get_order(store: Store, shop_id: str, order_id: str) -> tuple[int, dict]:
    row = store.order(shop_id, order_id)
    if row is None:
        return 404, {"error": "order not found"}
    return 200, {"id": row["id"], "paid_minor": row["paid_minor"]}
