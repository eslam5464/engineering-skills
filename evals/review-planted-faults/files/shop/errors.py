"""Errors that a caller can act on."""


class NotFoundError(Exception):
    """No such record for this shop."""


class RefusedError(Exception):
    """A business rule refused the request."""
