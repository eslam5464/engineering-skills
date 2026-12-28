"""Shapes of what handlers send back."""

from typing import TypedDict


class OrderBody(TypedDict):
    """An order as the caller sees it. Money is in piasters."""

    id: str
    paid_minor: int


class OrderListBody(TypedDict):
    """Orders, newest payment first."""

    orders: list[OrderBody]


class ErrorBody(TypedDict):
    """Why a request failed."""

    error: str


class Response(TypedDict):
    """An HTTP status with its body."""

    status: int
    body: OrderBody | OrderListBody | ErrorBody
