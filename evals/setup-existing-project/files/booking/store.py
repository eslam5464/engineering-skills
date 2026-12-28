"""Reads and writes gym data."""

from sqlite3 import Connection

SCHEMA = """
CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY, places INTEGER NOT NULL, starts_at TEXT NOT NULL,
    price REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
    class_id TEXT NOT NULL, member_id TEXT NOT NULL,
    PRIMARY KEY (class_id, member_id)
);
"""


class Store:
    """Access to one gym database."""

    def __init__(self, conn: Connection) -> None:
        self.conn = conn
        self.conn.executescript(SCHEMA)

    def places_left(self, class_id: str) -> int:
        """Counts the places nobody has booked yet."""
        row = self.conn.execute(
            "SELECT places - (SELECT count(*) FROM bookings WHERE class_id = id)"
            " FROM classes WHERE id = ?",
            (class_id,),
        ).fetchone()
        return row[0] if row else 0

    def add_booking(self, class_id: str, member_id: str) -> None:
        """Saves a booking."""
        with self.conn:
            self.conn.execute(
                "INSERT INTO bookings VALUES (?, ?)", (class_id, member_id)
            )
