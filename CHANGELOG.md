# Changelog

## [6.1.1] (2027-01-01) — BigFlubba fork

### Features

- **Docker stored exports (optional)**: when self-hosted, every import is
  also saved on the server's disk (named Docker volume) and can be
  re-opened from any browser on the network — the upload screen lists
  them under "Exports on the server" with Open / Remove.
- **Optional database (env-configurable)**: `CV_ENABLE_DB=true` keeps a
  SQLite index of the stored exports (names, dates, sizes, counts) inside
  the data directory; the default is a dependency-free file scan.
- New stdlib-only server (`server/app.py`) replaces the nginx-only image;
  the served copy relaxes CSP `connect-src` to `'self'` at runtime, while
  the `file://` copy keeps its strict `connect-src 'none'` policy.
- GitHub Pages entry configured: `index.html` forwards to the viewer and
  `.nojekyll` is added; the README live-demo link points at the fork's
  Pages site.

### Fixes / polish

- Grammar pass over the English translations — more fluent phrasing;
  awkward fragment assemblies (reflections tab, data health check, memory
  tab, cache prompt) rewritten as single fluent strings.

### Repo

- README restructured: header with quick links (download / live demo /
  self-hosting), table of contents, and an offline note ("run it in
  Docker or download the HTML"); bloat cut (~34 KB → ~13 KB).

## [6.1.0] (2027-01-01) — BigFlubba fork

Fork of crownleo/ClaudeViewer v6.0 (GPL-3.0, attribution preserved).
Product principles unchanged: local-first, single file, zero external
requests, `file://` compatible.

### Features

- **i18n — English default, Chinese toggle**: every user-facing string
  extracted behind a runtime dictionary (`t(zh)`); one-click switch on the
  upload screen and sidebar header; choice persists as `cv_lang`; switching
  language re-renders the open view, title and static text live.
- **Import history**: every fresh import records name, time and
  conversation/message/memory counts in a small IndexedDB store
  (`claude_viewer_v4` v2, `history` object store); the upload screen lists
  the last 8 entries with Open / Remove actions.
- **Local-directory reload**: imports made through the folder picker
  remember the directory handle (File System Access API), so a history
  entry re-opens that export straight from disk — no re-selecting files.
  Permission re-requests are handled; falls back to the file picker when
  the API is unavailable (e.g. `file://`).
- **Optional Docker self-hosting**: `Dockerfile` (nginx serves the single
  file), `docker-compose.yml` + `docker-compose.ghcr.yml`, and
  `.github/workflows/docker-publish.yml` builds and pushes the image to
  GHCR on releases / manual dispatch (SHA-pinned actions, same pattern as
  BigFlubba/OpenHaven). The container only serves static HTML — all
  processing stays in the visitor's browser.
- **Repo hygiene**: issue templates (bug / feature / other), dependabot
  (actions + docker), pull-request template, SECURITY.md.
- **English-only repository**: all documentation is English-only (upstream
  kept bilingual zh/en docs; this fork keeps a single English README).
- **macOS companion removed**: the optional upstream companion (`macos/` +
  its build workflow) is dropped from this fork; the web viewer remains the
  product. The upstream companion stays available in crownleo/ClaudeViewer.
- **Upstream credited**: the README acknowledgements and license sections
  credit crownleo/ClaudeViewer as the upstream project (GPL-3.0).

### Fixes

- Import the new `{memory_files, account_uuid}` memory export shape
  (stock v6.0 missed it, so memories from December-2026-style exports
  loaded as empty).

### Verification

- Headless jsdom harness (fake-indexeddb): 43 conversations / 419 messages
  / 10 memory files / 52 reflections parse and render; EN/zh toggle
  round-trip verified; history record + UI + remove verified; `node --check`
  clean.