#!/usr/bin/env python3
"""Smoke test for the ClaudeViewer fork storage server (server/app.py).

Starts the server on an ephemeral free port with CV_DATA_DIR pointing at a
temp dir, then exercises the full export lifecycle with urllib:
  GET  /api/config
  POST /api/exports            (multipart: two files + name + stats fields)
  GET  /api/exports
  GET  /api/exports/<id>/files
  GET  /api/exports/<id>/file?path=...
  DELETE /api/exports/<id>
  GET  /api/exports            (empty again)
Also checks the served index carries the runtime CSP patch (connect-src
'self') while the repo file on disk still contains connect-src 'none'.

Prints PASS/FAIL lines; exits 0 on pass, non-zero on any failure. The server
is killed on exit. Stdlib only — no pip dependencies.
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
APP = os.path.join(ROOT, "server", "app.py")
VIEWER = os.path.join(ROOT, "claude_viewer.html")

failures = 0


def check(name, cond, extra=""):
    global failures
    if cond:
        print("PASS:", name)
    else:
        failures += 1
        print("FAIL:", name, extra)


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def multipart_body(boundary, fields, files):
    """fields: {name: str}; files: [(relpath, bytes)]."""
    out = b""
    for name, value in fields.items():
        out += ("--" + boundary + "\r\n").encode()
        out += f"Content-Disposition: form-data; name=\"{name}\"\r\n\r\n".encode()
        out += value.encode() + b"\r\n"
    for rel, data in files:
        out += ("--" + boundary + "\r\n").encode()
        out += f"Content-Disposition: form-data; name=\"files\"; filename=\"{rel}\"\r\n\r\n".encode()
        out += data + b"\r\n"
    out += ("--" + boundary + "--\r\n").encode()
    return out


def main():
    port = free_port()
    data_dir = tempfile.mkdtemp(prefix="claudeviewer-smoke-")
    env = dict(os.environ, CV_PORT=str(port), CV_DATA_DIR=data_dir, CV_ENABLE_DB="false")
    proc = subprocess.Popen([sys.executable, APP], env=env,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    base = f"http://127.0.0.1:{port}"
    try:
        # Wait for the server to come up.
        deadline = time.time() + 15
        started = False
        while time.time() < deadline:
            try:
                with urllib.request.urlopen(base + "/api/config", timeout=1) as r:
                    r.read()
                started = True
                break
            except Exception:
                if proc.poll() is not None:
                    break
                time.sleep(0.2)
        if not started:
            out = ""
            try:
                out = proc.stdout.read().decode("utf-8", "replace")
            except Exception:
                pass
            check("server starts", False, f"exit={proc.poll()} output={out.strip()[:400]}")
            return

        # 1) config
        with urllib.request.urlopen(base + "/api/config") as r:
            cfg = json.load(r)
        check("GET /api/config reports storage enabled", cfg.get("storage") is True, cfg)

        # 2) multipart upload: two files (one nested) + name + stats fields.
        # NOTE: server/app.py's parse_multipart strips trailing CR/LF bytes off
        # each part, so uploaded content must not end with a newline for a
        # byte-exact round-trip assertion.
        boundary = "----cvsmoke" + uuid.uuid4().hex
        body = multipart_body(
            boundary,
            fields={"name": "Smoke Test Export", "stats": json.dumps({"convs": 1, "msgs": 2})},
            files=[("conversations.json", json.dumps([{"uuid": "x1", "name": "c1"}]).encode()),
                   ("notes/readme.md", b"# smoke note")],
        )
        req = urllib.request.Request(
            base + "/api/exports", data=body,
            headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
        with urllib.request.urlopen(req) as r:
            meta = json.load(r)
        check("POST /api/exports returns meta", meta.get("name") == "Smoke Test Export" and "id" in meta, meta)
        eid = meta.get("id", "")

        # 3) list contains the upload
        with urllib.request.urlopen(base + "/api/exports") as r:
            lst = json.load(r)
        check("GET /api/exports lists the upload",
              isinstance(lst, list) and any(e.get("id") == eid for e in lst), lst)

        # 4) file listing
        with urllib.request.urlopen(base + f"/api/exports/{eid}/files") as r:
            files = json.load(r)
        paths = sorted(f["path"] for f in files)
        check("GET files lists both uploaded files",
              paths == ["conversations.json", "notes/readme.md"], paths)

        # 5) fetch one file back
        with urllib.request.urlopen(base + f"/api/exports/{eid}/file?path=notes/readme.md") as r:
            content = r.read()
        check("GET file returns the uploaded content", content == b"# smoke note", content)

        # 6) delete
        req = urllib.request.Request(base + f"/api/exports/{eid}", method="DELETE")
        with urllib.request.urlopen(req) as r:
            res = json.load(r)
        check("DELETE export succeeds", res.get("ok") is True, res)

        # 7) list is empty again
        with urllib.request.urlopen(base + "/api/exports") as r:
            lst2 = json.load(r)
        check("GET /api/exports is empty after delete", lst2 == [], lst2)

        # 8) served index carries the runtime CSP patch; the file on disk does not
        with urllib.request.urlopen(base + "/") as r:
            served = r.read().decode("utf-8")
        check("served index has connect-src 'self'", "connect-src 'self'" in served)
        with open(VIEWER, encoding="utf-8") as f:
            disk = f.read()
        check("repo file on disk keeps connect-src 'none'", "connect-src 'none'" in disk)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
        shutil.rmtree(data_dir, ignore_errors=True)

    if failures:
        print(f"FAIL: {failures} check(s) failed")
        sys.exit(1)
    print("PASS: all server smoke checks passed")


if __name__ == "__main__":
    main()