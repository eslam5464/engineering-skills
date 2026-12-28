"""The HTTP entrance of the service."""

from argparse import ArgumentParser
from http.server import BaseHTTPRequestHandler, HTTPServer
from json import dumps as json_dumps
from sqlite3 import connect

from shop.handlers import get_order
from shop.responses import Response
from shop.store import Store


class RequestHandler(BaseHTTPRequestHandler):
    """Routes requests. The gateway in front sets the shop header.

    Attributes:
        store: Where orders are read. Set once, before the server starts.
    """

    store: Store

    # http.server finds this method by its exact name, so it is not snake_case.
    def do_GET(self) -> None:
        """Answers GET /orders/{id}."""
        shop_id = self.headers.get("X-Shop-Id", "")
        prefix, _, order_id = self.path.rpartition("/")
        if prefix == "/orders" and order_id:
            self._send(get_order(self.store, shop_id, order_id))
            return
        self._send({"status": 404, "body": {"error": "no such address"}})

    def _send(self, response: Response) -> None:
        """Writes the response as JSON.

        Args:
            response: The status and body to send.
        """
        payload = json_dumps(response["body"]).encode()
        self.send_response(response["status"])
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def main() -> None:
    """Serves one database file until stopped."""
    parser = ArgumentParser()
    parser.add_argument("--database", default="shop.db")
    parser.add_argument("--port", type=int, default=8000)
    options = parser.parse_args()

    RequestHandler.store = Store(connect(options.database))
    HTTPServer(("127.0.0.1", options.port), RequestHandler).serve_forever()


if __name__ == "__main__":
    main()
