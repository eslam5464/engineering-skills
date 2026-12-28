"""Every SQL statement."""

import sqlite3
from pathlib import Path


class Store:
    """Reads and writes orders. The caller owns the transaction."""

    def __init__(self, conn: sqlite3.Connection) -> None:
        self.conn = conn
        self.conn.row_factory = sqlite3.Row

    def create_tables(self) -> None:
        self.conn.executescript(
            (Path(__file__).parent / "schema.sql").read_text()
        )

    def order(self, shop_id: str, order_id: str) -> sqlite3.Row | None:
        return self.conn.execute(
            "SELECT * FROM orders WHERE shop_id = ? AND id = ?",
            (shop_id, order_id),
        ).fetchone()
