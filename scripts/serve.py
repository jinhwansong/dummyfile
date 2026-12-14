"""Serve the static SampleDeck build for local browser testing."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class PreviewServer(ThreadingHTTPServer):
    # A gallery may request many thumbnails across multiple tabs at once.
    request_queue_size = 128


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.split("?", 1)[0].endswith(("/", ".html", ".css", ".mjs", ".svg")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(PreviewHandler, directory=str(root))
    with PreviewServer(("127.0.0.1", 8010), handler) as server:
        print("SampleDeck http://127.0.0.1:8010/", flush=True)
        server.serve_forever()
