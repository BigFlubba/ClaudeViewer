# ClaudeViewer tests

Headless harnesses for the single-file viewer (jsdom + fake-indexeddb) and the optional storage server (stdlib Python). The Node harnesses run against `../claude_viewer.html` and use a bundled fixture export when no real Claude export folder is present.

- Node harnesses — run from this directory: `npm ci` then `node syntax_check.js && node test_i18n.js && node test_history.js && node test_server.js` (exit 0 = pass).
- Server smoke test — run from the repo root: `python tests/server_smoke.py` (exit 0 = pass; starts `server/app.py` on an ephemeral port and kills it on exit).