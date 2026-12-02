"""本地预览：python3 server.py（默认 http://127.0.0.1:8000）。"""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
ROUTES = {
    "/": "/first_page/index.html",
    "/hobby": "/hobby_page/index.html",
    "/hobby/": "/hobby_page/index.html",
    "/hobby/writing": "/hobby_page/writing/index.html",
    "/hobby/writing/": "/hobby_page/writing/index.html",
    "/project": "/project_page/index.html",
    "/project/": "/project_page/index.html",
}
for asset in (
    "homepage.css",
    "homepage.js",
    "homepage.config.js",
    "piano-keys.js",
    "piano-audio.js",
):
    ROUTES[f"/{asset}"] = f"/first_page/{asset}"


class PageHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        route = urlsplit(path).path
        return super().translate_path(ROUTES.get(route, path))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="个人主页本地预览")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), PageHandler) as server:
        print(f"Local: http://127.0.0.1:{args.port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
