# Python docstrings, with every section

Google format. Use the sections in this order, and leave out only those that have
nothing to say.

| Section | Use it for |
|---|---|
| `Args:` | Every parameter, with `*args` and `**kwargs` written with their asterisks |
| `Returns:` | Every returned value. Not needed when the function returns nothing |
| `Yields:` | A generator or a context manager function, in place of `Returns:` |
| `Raises:` | Every exception a caller must expect, and what causes it |
| `Attributes:` | The public attributes of a class, or the keys of a `TypedDict` |
| `Example:` | How to call it, when the call or the result is not obvious |

Say what the type cannot: the unit, the range, the order, what `None` or an empty result
means. When a line gets long, continue it on the next line with four more spaces.

## All of them in one module

```python
"""Sales of one shop: saving, finding and exporting them."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import TypedDict


class EmptySaleError(ValueError):
    """A sale was saved without any lines."""


class SaleLine(TypedDict):
    """One product on a sale.

    Attributes:
        sku: The code on the shelf label.
        quantity: Pieces sold, at least 1.
        price_minor: Price of one piece, in piasters.
    """

    sku: str
    quantity: int
    price_minor: int


class SaleStore:
    """Keeps the sales of one shop in memory.

    Attributes:
        shop_id: The shop that owns every sale in this store.
    """

    shop_id: str

    def __init__(self, shop_id: str) -> None:
        """Starts with no sales.

        Args:
            shop_id: The shop that will own the sales.
        """
        self.shop_id = shop_id
        self._sales: dict[str, list[SaleLine]] = {}

    def save(self, sale_id: str, *lines: SaleLine, **labels: str) -> int:
        """Saves one sale with all its lines, or nothing at all.

        Args:
            sale_id: Unique in the shop.
            *lines: What was sold, at least one line.
            **labels: Extra text for the receipt, by label name.

        Returns:
            The total in piasters, before tax.

        Raises:
            EmptySaleError: No lines were given.
            KeyError: The shop already has a sale with this ID.

        Example:
            >>> store = SaleStore("s1")
            >>> tea = SaleLine(sku="tea", quantity=2, price_minor=1500)
            >>> store.save("sale-1", tea, cashier="Mona")
            3000
        """
        if not lines:
            raise EmptySaleError(sale_id)
        if sale_id in self._sales:
            raise KeyError(sale_id)

        self._sales[sale_id] = list(lines)
        return sum(line["quantity"] * line["price_minor"] for line in lines)

    def find(self, sale_id: str) -> list[SaleLine] | None:
        """Finds the lines of one sale.

        Args:
            sale_id: The sale to look for.

        Returns:
            The lines in the order they were scanned, or None when the shop has
            no such sale. For example:

            [{"sku": "tea", "quantity": 2, "price_minor": 1500}]
        """
        return self._sales.get(sale_id)

    def export(self) -> Iterator[str]:
        """Writes the sales as text, one at a time to save memory.

        Yields:
            One line per sale, oldest first, such as "sale-1: 3 lines".
        """
        for sale_id, lines in self._sales.items():
            yield f"{sale_id}: {len(lines)} lines"


@contextmanager
def open_store(shop_id: str) -> Iterator[SaleStore]:
    """Opens the store of one shop for a `with` block.

    Args:
        shop_id: The shop to open.

    Yields:
        The open store. Do not keep it after the block ends.
    """
    yield SaleStore(shop_id)
```

## Details

- A function that passes on an exception from another function lists it under `Raises:`
  when callers are expected to handle it.
- `Raises:` does not list errors that only a programming mistake can cause.
- A property is described like an attribute: "The total in piasters.", with no
  `Returns:`.
- A method marked `@override` needs a docstring only when it does something that the
  parent's docstring does not say.
- Keep an `Example:` short and correct. Use the `>>>` form, and run it with
  `python -m doctest`, or it will become wrong without anyone noticing.
