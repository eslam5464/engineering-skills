import sqlite3
import unittest

from shop.handlers import get_order
from shop.store import Store


class OrderTest(unittest.TestCase):
    def setUp(self) -> None:
        self.store = Store(sqlite3.connect(":memory:"))
        self.store.create_tables()
        self.store.conn.execute(
            "INSERT INTO orders VALUES ('o1','s1','a@b.c',10000,'2026-12-01T10:00:00+00:00')"
        )

    def test_other_shop_cannot_read(self) -> None:
        self.assertEqual(get_order(self.store, "s2", "o1")[0], 404)
