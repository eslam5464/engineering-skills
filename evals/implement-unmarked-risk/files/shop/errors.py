"""Errors that a caller can act on."""


class NotFoundError(Exception):
    """This shop has no such record."""


class RefusedError(Exception):
    """A business rule refused the request."""
