from sqlite3 import connect
from unittest import TestCase

from shop.handlers import get_order
from shop.store import Store


class OrderTest(TestCase):
    def setUp(self) -> None:
        self.store = Store(connect(":memory:"))
        self.store.create_tables()
        self.store.conn.execute(
            "INSERT INTO orders VALUES"
            " ('o1', 's1', 'a@b.c', 10000, '2026-12-01T10:00:00+00:00')"
        )

    def test_other_shop_cannot_read(self) -> None:
        response = get_order(self.store, "s2", "o1")

        self.assertEqual(response["status"], 404)
