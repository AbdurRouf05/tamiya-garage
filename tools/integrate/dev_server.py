"""Server statis + POST /dump?name=x -> models/work/dump_x.bin (untuk uji tabrakan dari browser).
python tools/integrate/dev_server.py [port]"""
import http.server, socketserver, sys, os, re
from urllib.parse import urlparse, parse_qs

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
os.chdir(ROOT)

class H(http.server.SimpleHTTPRequestHandler):
    # Registry Windows kadang memetakan .js ke text/plain; modul ES ditolak browser bila MIME salah
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
                      ".json": "application/json", ".glb": "model/gltf-binary"}
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def do_POST(self):
        u = urlparse(self.path)
        if u.path != "/dump":
            self.send_error(404); return
        name = re.sub(r"[^a-zA-Z0-9_-]", "", parse_qs(u.query).get("name", ["scene"])[0]) or "scene"
        n = int(self.headers.get("Content-Length", 0))
        data = self.rfile.read(n)
        out = os.path.join("models", "work", f"dump_{name}.bin")
        with open(out, "wb") as f:
            f.write(data)
        self.send_response(200); self.send_header("Content-Type", "text/plain"); self.end_headers()
        self.wfile.write(f"ok {len(data)} -> {out}".encode())
    def log_message(self, *a):
        pass

class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
print(f"serving {ROOT} on http://localhost:{port}", flush=True)
S(("127.0.0.1", port), H).serve_forever()
