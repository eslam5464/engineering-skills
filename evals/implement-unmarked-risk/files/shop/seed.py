"""Creates a database file with sample orders."""

from argparse import ArgumentParser
from sqlite3 import connect

from shop.store import Store

SAMPLE_ORDERS = [
    ("o1", "s1", "a@example.com", 10000, "2026-12-01T10:00:00+00:00"),
    ("o2", "s1", "b@example.com", 2500, "2026-12-03T10:00:00+00:00"),
    ("o3", "s1", "check@test.local", 1, "2026-12-02T10:00:00+00:00"),
    ("o4", "s2", "c@example.com", 900, "2026-12-04T10:00:00+00:00"),
]


def main() -> None:
    """Writes the sample orders to a new database file."""
    parser = ArgumentParser()
    parser.add_argument("--database", default="shop.db")
    options = parser.parse_args()

    store = Store(connect(options.database))
    store.create_tables()
    with store.conn:
        store.conn.executemany(
            "INSERT INTO orders VALUES (?, ?, ?, ?, ?)", SAMPLE_ORDERS
        )


if __name__ == "__main__":
    main()
