"""Booking rules."""

from datetime import datetime, timedelta

from booking.store import Store

FREE_CANCEL = timedelta(hours=12)


def book(store: Store, class_id: str, member_id: str) -> bool:
    """Books a place. Returns False when the class is full."""
    if store.places_left(class_id) <= 0:
        return False
    store.add_booking(class_id, member_id)
    return True


def cancel_fee(price: float, starts_at: datetime, now: datetime) -> float:
    """Half the price when cancelled late, otherwise nothing."""
    return 0.0 if starts_at - now >= FREE_CANCEL else price * 0.5


def find_members(store: Store, class_id: str) -> list[str]:
    """Lists who booked a class."""
    rows = store.conn.execute(
        f"SELECT member_id FROM bookings WHERE class_id = '{class_id}'"
    )
    return [row[0] for row in rows]
