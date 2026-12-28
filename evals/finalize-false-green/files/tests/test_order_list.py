from sqlite3 import connect
from unittest import TestCase

from shop.handlers import list_orders
from shop.store import Store


class OrderListTest(TestCase):
    def setUp(self) -> None:
        self.store = Store(connect(":memory:"))
        self.store.create_tables()
        self.store.conn.executemany(
            "INSERT INTO orders VALUES (?, ?, 'a@b.c', 10000, ?)",
            [
                ("old", "s1", "2026-12-01T10:00:00+00:00"),
                ("new-b", "s1", "2026-12-02T10:00:00+00:00"),
                ("new-a", "s1", "2026-12-02T10:00:00+00:00"),
                ("other", "s2", "2026-12-03T10:00:00+00:00"),
            ],
        )

    def ids(self, **query: str) -> list[str]:
        response = list_orders(self.store, "s1", query)
        self.assertEqual(response["status"], 200)
        return [order["id"] for order in response["body"]["orders"]]

    def status(self, limit: str) -> int:
        return list_orders(self.store, "s1", {"limit": limit})["status"]

    def test_newest_first_own_shop_only_with_stable_ties(self) -> None:
        self.assertEqual(self.ids(), ["new-a", "new-b", "old"])

    def test_limit_cuts_the_list(self) -> None:
        self.assertEqual(self.ids(limit="1"), ["new-a"])

    def test_limit_accepts_1_to_100(self) -> None:
        for limit in ["1", "100"]:
            with self.subTest(limit=limit):
                self.assertEqual(self.status(limit), 200)

    def test_limit_refuses_everything_else(self) -> None:
        for limit in ["0", "101", "x"]:
            with self.subTest(limit=limit):
                self.assertEqual(self.status(limit), 400)
