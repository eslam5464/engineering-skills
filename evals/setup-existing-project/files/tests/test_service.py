from datetime import UTC, datetime, timedelta
from sqlite3 import connect
from unittest import TestCase

from booking.service import book, cancel_fee
from booking.store import Store

NOW = datetime(2026, 12, 1, 12, tzinfo=UTC)


class BookingTest(TestCase):
    def test_full_class_is_refused(self) -> None:
        store = Store(connect(":memory:"))
        store.conn.execute("INSERT INTO classes VALUES ('c1', 1, '2026-12-02', 100)")
        self.assertTrue(book(store, "c1", "m1"))
        self.assertFalse(book(store, "c1", "m2"))

    def test_cancelling_13_hours_before_is_free(self) -> None:
        self.assertEqual(cancel_fee(100, NOW + timedelta(hours=13), NOW), 0)
