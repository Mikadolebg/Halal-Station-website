"""python tools/serve.py: the page on http://127.0.0.1:8126, with the parts of files that films ask
for to go forward and back (python -m http.server does not give them)."""
import http.server
import re
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class Page(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        asked, path = re.match(r"bytes=(\d+)-(\d*)", self.headers.get("Range", "")), Path(self.translate_path(self.path))
        if not asked or not path.is_file():
            return super().do_GET()
        size = path.stat().st_size
        first, last = int(asked[1]), min(int(asked[2] or size - 1), size - 1)
        self.send_response(206)
        for name, value in {"Content-Type": self.guess_type(str(path)), "Accept-Ranges": "bytes",
                            "Content-Range": f"bytes {first}-{last}/{size}", "Content-Length": last - first + 1}.items():
            self.send_header(name, str(value))
        self.end_headers()
        with path.open("rb") as file:
            file.seek(first)
            left = last - first + 1
            while left > 0:
                piece = file.read(min(65536, left))
                self.wfile.write(piece)
                left -= len(piece)


class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, request, address):
        pass  # a film left before its end


if __name__ == "__main__":
    print("http://127.0.0.1:8126")
    Server(("127.0.0.1", 8126), partial(Page, directory=ROOT)).serve_forever()
