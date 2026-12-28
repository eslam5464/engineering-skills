"""Every SQL statement."""

from pathlib import Path
from sqlite3 import Connection, Row


class Store:
    """Reads and writes orders. The caller owns the transaction."""

    def __init__(self, conn: Connection) -> None:
        """Uses an open connection and makes its rows readable by name."""
        self.conn = conn
        self.conn.row_factory = Row

    def create_tables(self) -> None:
        """Creates every table in an empty database."""
        schema = Path(__file__).parent / "schema.sql"
        self.conn.executescript(schema.read_text(encoding="utf-8"))

    def order(self, shop_id: str, order_id: str) -> Row | None:
        """Finds one order of this shop, or None."""
        order: Row | None = self.conn.execute(
            "SELECT * FROM orders WHERE shop_id = ? AND id = ?",
            (shop_id, order_id),
        ).fetchone()
        return order

    def latest_orders(self, shop_id: str, limit: int) -> list[Row]:
        """Lists this shop's orders, newest payment first."""
        # paid_at is always UTC ISO text of one length, so text order is time
        # order.
        return self.conn.execute(
            "SELECT * FROM orders WHERE shop_id = ?"
            " ORDER BY paid_at DESC, id LIMIT ?",
            (shop_id, limit),
        ).fetchall()
