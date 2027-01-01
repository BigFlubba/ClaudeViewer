#!/usr/bin/env python3
# ClaudeViewer (BigFlubba fork) — optional self-host server.
#
# Serves the single-file viewer (claude_viewer.html) plus a small JSON API
# that stores complete exports on the server's disk, so an import survives
# between visits and can be re-opened from any browser on the network.
# All parsing and rendering still happens in the visitor's browser — the
# server only holds files. Optional SQLite index via CV_ENABLE_DB.
#
# Env:
#   CV_PORT       listen port (default 8080)
#   CV_DATA_DIR   storage directory (default ./data next to this file)
#   CV_ENABLE_DB  "true" keeps a SQLite index of exports (default false)
#
# Stdlib only — no pip dependencies.
import json
import os
import shutil
import sqlite3
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VIEWER = os.path.join(ROOT, "claude_viewer.html")

PORT = int(os.environ.get("CV_PORT", "8080"))
DATA_DIR = os.environ.get("CV_DATA_DIR", os.path.join(HERE, "data"))
EXPORTS_DIR = os.path.join(DATA_DIR, "exports")
DB_ENABLED = os.environ.get("CV_ENABLE_DB", "").strip().lower() in ("1", "true", "yes", "on")
DB_PATH = os.path.join(DATA_DIR, "claudeviewer.db")

os.makedirs(EXPORTS_DIR, exist_ok=True)


def db_connect():
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS exports ("
        "id TEXT PRIMARY KEY, name TEXT, created_at REAL, size INTEGER, "
        "convs INTEGER, msgs INTEGER)"
    )
    conn.commit()
    return conn


def list_exports():
    if DB_ENABLED:
        conn = db_connect()
        rows = conn.execute(
            "SELECT id, name, created_at, size, convs, msgs FROM exports "
            "ORDER BY created_at DESC"
        ).fetchall()
        conn.close()
        return [
            {"id": r[0], "name": r[1], "createdAt": r[2], "size": r[3],
             "convs": r[4], "msgs": r[5]}
            for r in rows
        ]
    out = []
    if os.path.isdir(EXPORTS_DIR):
        for name in os.listdir(EXPORTS_DIR):
            meta_path = os.path.join(EXPORTS_DIR, name, "meta.json")
            if not os.path.isfile(meta_path):
                continue
            try:
                with open(meta_path, encoding="utf-8") as f:
                    out.append(json.load(f))
            except Exception:
                continue
    out.sort(key=lambda m: m.get("createdAt", 0), reverse=True)
    return out


def get_meta(eid):
    if DB_ENABLED:
        conn = db_connect()
        row = conn.execute(
            "SELECT id, name, created_at, size, convs, msgs FROM exports WHERE id=?",
            (eid,),
        ).fetchone()
        conn.close()
        if row:
            return {"id": row[0], "name": row[1], "createdAt": row[2],
                    "size": row[3], "convs": row[4], "msgs": row[5]}
    meta_path = os.path.join(EXPORTS_DIR, eid, "meta.json")
    if os.path.isfile(meta_path):
        try:
            with open(meta_path, encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return None


def safe_export_path(eid, rel=""):
    base = os.path.realpath(os.path.join(EXPORTS_DIR, eid))
    if not base.startswith(os.path.realpath(EXPORTS_DIR)):
        return None
    target = os.path.realpath(os.path.join(base, os.path.normpath(rel))) if rel else base
    if not target.startswith(base):
        return None
    return target


def parse_multipart(body, boundary):
    """Return (fields, files): fields = {name: value}, files = [(relpath, bytes)]."""
    delim = b"--" + boundary
    parts = body.split(delim)
    fields, files = {}, []
    for part in parts:
        part = part.strip(b"\r\n")
        if not part or part == b"--":
            continue
        head, _, data = part.partition(b"\r\n\r\n")
        headers = {}
        for line in head.decode("utf-8", "replace").splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                headers[k.strip().lower()] = v.strip()
        cd = headers.get("content-disposition", "")
        name = None
        filename = None
        for token in cd.split(";"):
            token = token.strip()
            if token.startswith("name="):
                name = token[5:].strip('"')
            elif token.startswith("filename="):
                filename = token[9:].strip('"')
        if name is None:
            continue
        if filename is not None:
            rel = filename.replace("\\", "/").lstrip("/")
            rel = os.path.normpath(rel)
            if rel and not rel.startswith(".."):
                files.append((rel, data))
        else:
            fields[name] = data.decode("utf-8", "replace")
    return fields, files


class Handler(BaseHTTPRequestHandler):
    server_version = "ClaudeViewerFork/6.1"

    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, path, ctype):
        with open(path, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, fmt, *args):
        pass  # quiet

    # ---- routing -------------------------------------------------
    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        if path in ("/", "/index.html", "/claude_viewer.html"):
            self._serve_viewer()
            return
        if path == "/api/config":
            self._send(200, json.dumps({
                "storage": True,
                "db": DB_ENABLED,
                "dataDir": DATA_DIR,
            }))
            return
        if path == "/api/exports":
            self._send(200, json.dumps(list_exports()))
            return
        if path.startswith("/api/exports/"):
            rest = path[len("/api/exports/"):].strip("/")
            eid, _, sub = rest.partition("/")
            if not eid:
                self._send(404, json.dumps({"error": "not found"}))
                return
            if sub == "files":
                base = safe_export_path(eid)
                if not base or not os.path.isdir(base):
                    self._send(404, json.dumps({"error": "not found"}))
                    return
                items = []
                for root, _dirs, fnames in os.walk(base):
                    for fn in fnames:
                        if fn == "meta.json":
                            continue
                        full = os.path.join(root, fn)
                        rel = os.path.relpath(full, base).replace(os.sep, "/")
                        items.append({"path": rel, "size": os.path.getsize(full)})
                items.sort(key=lambda x: x["path"])
                self._send(200, json.dumps(items))
                return
            if sub == "file":
                rel = (query.get("path") or [""])[0]
                target = safe_export_path(eid, rel)
                if not target or not os.path.isfile(target):
                    self._send(404, json.dumps({"error": "not found"}))
                    return
                ctype = "application/octet-stream"
                if rel.lower().endswith(".json"):
                    ctype = "application/json"
                elif rel.lower().endswith(".md"):
                    ctype = "text/markdown; charset=utf-8"
                self._send_file(target, ctype)
                return
            meta = get_meta(eid)
            if meta:
                self._send(200, json.dumps(meta))
            else:
                self._send(404, json.dumps({"error": "not found"}))
            return
        self._send(404, json.dumps({"error": "not found"}))

    def _serve_viewer(self):
        try:
            with open(VIEWER, encoding="utf-8") as f:
                html = f.read()
        except OSError:
            self._send(404, json.dumps({"error": "viewer not found"}))
            return
        # Allow same-origin API calls from the served copy (the file:// copy
        # keeps its strict connect-src 'none' — this patch is runtime-only).
        html = html.replace("connect-src 'none'", "connect-src 'self'")
        self._send(200, html, "text/html; charset=utf-8")

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/exports":
            self._send(404, json.dumps({"error": "not found"}))
            return
        ctype = self.headers.get("Content-Type", "")
        if "multipart/form-data" not in ctype or "boundary=" not in ctype:
            self._send(400, json.dumps({"error": "expected multipart/form-data"}))
            return
        boundary = ctype.split("boundary=", 1)[1].strip().strip('"')
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length)
        fields, files = parse_multipart(body, boundary.encode())
        if not files:
            self._send(400, json.dumps({"error": "no files uploaded"}))
            return
        name = (fields.get("name") or "").strip() or "export"
        stats = {}
        try:
            stats = json.loads(fields.get("stats") or "{}")
        except Exception:
            stats = {}
        eid = time.strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:8]
        base = os.path.join(EXPORTS_DIR, eid)
        os.makedirs(base, exist_ok=True)
        total = 0
        for rel, data in files:
            target = os.path.join(base, rel)
            os.makedirs(os.path.dirname(target) or base, exist_ok=True)
            with open(target, "wb") as f:
                f.write(data)
            total += len(data)
        meta = {
            "id": eid,
            "name": name[:200],
            "createdAt": time.time(),
            "size": total,
            "convs": int(stats.get("convs") or 0),
            "msgs": int(stats.get("msgs") or 0),
        }
        with open(os.path.join(base, "meta.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False)
        if DB_ENABLED:
            conn = db_connect()
            conn.execute(
                "INSERT OR REPLACE INTO exports (id, name, created_at, size, "
                "convs, msgs) VALUES (?,?,?,?,?,?)",
                (meta["id"], meta["name"], meta["createdAt"], meta["size"],
                 meta["convs"], meta["msgs"]),
            )
            conn.commit()
            conn.close()
        self._send(200, json.dumps(meta))

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if not parsed.path.startswith("/api/exports/"):
            self._send(404, json.dumps({"error": "not found"}))
            return
        eid = parsed.path[len("/api/exports/"):].strip("/")
        base = safe_export_path(eid)
        if not base or not os.path.isdir(base):
            self._send(404, json.dumps({"error": "not found"}))
            return
        shutil.rmtree(base)
        if DB_ENABLED:
            conn = db_connect()
            conn.execute("DELETE FROM exports WHERE id=?", (eid,))
            conn.commit()
            conn.close()
        self._send(200, json.dumps({"ok": True, "id": eid}))


def main():
    httpd = ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"ClaudeViewer fork server on http://0.0.0.0:{PORT}")
    print(f"  data dir: {DATA_DIR} (db index: {DB_ENABLED})")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()