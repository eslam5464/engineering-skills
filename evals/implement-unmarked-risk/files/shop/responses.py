"""Shapes of what handlers send back."""

from typing import TypedDict


class OrderBody(TypedDict):
    """An order as the caller sees it. Money is in piasters."""

    id: str
    paid_minor: int


class ErrorBody(TypedDict):
    """Why a request failed."""

    error: str


class Response(TypedDict):
    """An HTTP status with its body."""

    status: int
    body: OrderBody | ErrorBody
