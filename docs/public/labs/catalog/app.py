"""Local teaching example. Run with Python 3.9 or later."""
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs, urlsplit

CATALOG = {
    "B1": "Night sky atlas",
    "B2": "Sky photography",
    "B3": "Garden birds",
}


def retrieve(query, k=2):
    terms = set(query.casefold().split())
    hits = []
    for book_id, title in CATALOG.items():
        score = len(terms.intersection(title.casefold().split()))
        if score:
            hits.append({"id": book_id, "text": title, "score": score})
    return sorted(hits, key=lambda hit: (-hit["score"], hit["id"]))[:k]


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/health":
            self.reply(200, {"status": "ok"})
        elif url.path == "/search":
            query = parse_qs(url.query).get("q", [""])[0].strip()
            if not query:
                self.reply(400, {"error": "Supply q"})
                return
            self.reply(200, retrieve(query))
        else:
            self.reply(404, {"error": "Unknown path"})

    def reply(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    try:
        port = int(os.environ.get("PORT", "8000"))
        if not 1 <= port <= 65535:
            raise ValueError
    except ValueError:
        sys.exit("PORT must be an integer from 1 to 65535")

    with HTTPServer(("127.0.0.1", port), Handler) as server:
        print(f"PID {os.getpid()} listening at http://127.0.0.1:{port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Stopping")


if __name__ == "__main__":
    main()
