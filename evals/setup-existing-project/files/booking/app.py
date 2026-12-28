"""Command line entrance: book a place or list the members of a class."""

from argparse import ArgumentParser
from sqlite3 import connect

from booking.service import book, find_members
from booking.store import Store


def main() -> None:
    """Runs one command."""
    parser = ArgumentParser()
    parser.add_argument("--database", default="gym.db")
    parser.add_argument("command", choices=["book", "members"])
    parser.add_argument("class_id")
    parser.add_argument("member_id", nargs="?", default="")
    options = parser.parse_args()

    store = Store(connect(options.database))
    if options.command == "book":
        print("booked" if book(store, options.class_id, options.member_id) else "full")
    else:
        print("\n".join(find_members(store, options.class_id)))


if __name__ == "__main__":
    main()
