"""Mở game trên máy: python3 gundam/game/serve.py   rồi vào http://localhost:8795"""
import http.server, os, sys
class S(http.server.ThreadingHTTPServer): request_queue_size = 128; daemon_threads = True
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".webp": "image/webp", ".glb": "model/gltf-binary"}
os.chdir(os.path.dirname(os.path.abspath(__file__))); port = int(sys.argv[1]) if len(sys.argv) > 1 else 8795; print(f"Mở http://localhost:{port}"); S(("127.0.0.1", port), H).serve_forever()
