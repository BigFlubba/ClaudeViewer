# 🗂️ Claude Data Viewer

> **English-only enhanced fork** of the upstream repo — [crownleo/ClaudeViewer](https://github.com/crownleo/ClaudeViewer) (GPL-3.0), maintained by [BigFlubba](https://github.com/BigFlubba).
> Runs locally · Zero install · Your data never leaves your device

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
·
📥 [Download the single file](https://github.com/BigFlubba/ClaudeViewer/releases/latest)
·
🌐 [Live demo (GitHub Pages)](https://bigflubba.github.io/ClaudeViewer/)
·
🐳 [Self-host with Docker](#self-hosting-optional)
·
🗺️ [Roadmap](docs/ROADMAP.md)

A single-file HTML tool for viewing and analyzing your personal data exported from Claude.ai. Double-click to use — no server, no network, no account required. All dependencies are inlined into the single file, so it works fully offline with zero external requests. The viewer defaults to English and keeps a one-click toggle back to the original Chinese UI.

> **Want a fully offline setup?** You have two options, and both keep every byte on your machine:
> 1. **Run it in Docker** — self-host the viewer on your own server, optionally persisting your exports on the server's disk. See [Self-hosting](#self-hosting-optional).
> 2. **Download `claude_viewer.html`** — the [latest release](https://github.com/BigFlubba/ClaudeViewer/releases/latest) is a single file. Double-click it and everything works offline from `file://`.

<p align="center"><img src="assets/main.png" alt="Claude Data Viewer" width="640"></p>

## Contents

- [What's new in this fork](#whats-new-in-this-fork)
- [Quick start](#quick-start)
- [Features](#features)
- [Import history & local directory](#import-history--local-directory)
- [Self-hosting (optional)](#self-hosting-optional)
- [Export formats](#export-formats)
- [Privacy](#privacy)
- [FAQ](#faq)
- [Version history](#version-history)
- [Acknowledgements](#acknowledgements)
- [License & attribution](#license--attribution)

---

## ✨ What's new in this fork

- **English-first interface** with a one-click toggle back to the original Chinese; the choice persists between visits.
- **Import history** — every import is recorded locally (name, time, conversation/message/memory counts); the upload screen lists the last 8 with Open / Remove.
- **Local-directory reload** — imports made through the folder picker remember their directory, so a history entry re-opens that export straight from disk.
- **Server-side storage (optional, Docker)** — when self-hosted, exports can be stored on the server and re-opened from any browser on the network, with an optional SQLite index (env-configurable). See [Self-hosting](#self-hosting-optional).
- All upstream v6.0 functionality is intact: sharded-export support, archive library, Claude Code local sessions, statistics, search, Markdown/PDF export, dark mode, mobile layout.

---

## 🚀 Quick start

1. **Export from Claude**: claude.ai → avatar → **Settings** → **Privacy** → **Export data** → download every file the manifest email links. **Each link works only once** — download them all in one go.
2. **Keep everything in one folder**: the `manifest-….json` plus the category `.zip` files. Don't delete the manifest — it is the only record of how many shards there should be.
3. **Open the viewer**: double-click `claude_viewer.html`, or open the [live demo](https://bigflubba.github.io/ClaudeViewer/).
4. **Click "📁 Select export folder"** and pick that folder — or drag the whole folder onto the page. Legacy single-ZIP exports work too (drag the `.zip` or pick individual files).

> Recommended browsers: Chrome / Edge. Safari views conversations fine; PDF export is limited.

---

## ✨ Features

**Data**
- Import Claude.ai exports — new sharded format (manifest + ZIPs), legacy single ZIP, or loose `.json`/`.md` files — and Claude Code local sessions (read-only, grouped by project).
- Read conversations as a chat: markdown, LaTeX (KaTeX), code blocks with one-click copy, collapsed thinking blocks, tool calls, attachments, empty-message placeholders.
- **Archive library**: keep the raw bytes of several exports, switch between them, rename, and export or take out originals untouched. Favorites and tags are scoped per archive.

**Find & manage**
- In-conversation search with highlights and step-through navigation, a search-results sidebar, global full-text search, and live title filtering.
- Favorites, tags, dark mode, mobile layout, and opt-in local persistence (IndexedDB).

**Analyze & export**
- Statistics: overview cards, monthly bar chart, daily activity heatmap, message ranking, and a data health check that separates "the platform generated nothing" from "the viewer didn't display it".
- Export a chat as Markdown or PDF (formulas included); batch-export all chats as ZIP.

---

## 🗄️ Import history & local directory

Every fresh import is recorded in a small local database (name, time, conversation/message/memory counts). The upload screen lists the last 8 entries:

- **Open** — re-opens the export. Imports made through the folder picker remember their directory (File System Access API), so Open reads it straight from disk without re-selecting files. Permission is re-requested on click; when the API is unavailable (e.g. `file://`) it falls back to the file picker.
- **Remove** — deletes the history entry.

History never leaves your device. If you self-host with Docker, see [Self-hosting](#self-hosting-optional) for server-side storage of the exports themselves.

---

## 🐳 Self-hosting (optional)

The viewer is one static file. The optional Docker deployment serves it **plus a small storage API**: every import you make is also saved on the server's disk (a named Docker volume), so your exports persist between visits and can be re-opened from any browser on the network — the upload screen lists them under "Exports on the server". All parsing and rendering still happens in the visitor's browser; the server only holds files.

```bash
# build and run locally — serves on http://localhost:8080
docker compose up -d --build

# or run the prebuilt image published to GHCR on each release
docker compose -f docker-compose.yml -f docker-compose.ghcr.yml pull
docker compose -f docker-compose.yml -f docker-compose.ghcr.yml up -d
```

**Optional database (env-configurable).** Set `CV_ENABLE_DB=true` to keep a SQLite index of the stored exports (names, dates, sizes, counts) inside the data directory:

```bash
CV_ENABLE_DB=true docker compose up -d
```

| Env var | Default | Meaning |
|---|---|---|
| `CV_PORT` | `8080` | listen port |
| `CV_DATA_DIR` | `/data` (volume) | where exports are stored |
| `CV_ENABLE_DB` | `false` | `true` keeps a SQLite index of stored exports |

> **File System Access API note**: "remember folder" / one-click local-directory reload needs a secure context. It works on `localhost`; on a LAN address serve over HTTPS, or the app falls back to the folder picker. Via `file://` it also falls back gracefully.

> **Removed in this fork**: the upstream macOS desktop companion (`macos/`). The web viewer is the product; the companion remains available in [crownleo/ClaudeViewer](https://github.com/crownleo/ClaudeViewer).

---

## 📁 Export formats

Claude.ai changed its export in September 2026: from **one ZIP** to **one manifest JSON plus several category ZIPs**. Both are supported.

- **New (sharded)**: download every file from the manifest email into one folder, keep the `manifest-….json` (its download links are single-use, and it is the only record of how many shards there should be), then import the folder in one go — shard completeness is checked against the manifest and missing files are named explicitly.
- **Legacy (single ZIP)**: drag the `.zip` onto the page, or pick individual files (`.json`, `.md`).

Memory files shipped inside the export are read automatically — no manual `.md` import needed.

---

## 🔒 Privacy

- **Fully local**: all data is processed in your browser, never sent to a server. (The optional Docker server stores your export files on your own server — nothing else.)
- **Zero external requests**: since v5.2 all libraries (marked, JSZip, KaTeX + fonts) are inlined into the single file; since v6.0 the page declares `default-src 'none'; connect-src 'none'`, so the browser itself enforces it.
- **Persistence is opt-in**: the local cache, archive library and import history all live in this device's browser (IndexedDB / localStorage) and can be cleared anytime.
- **Clearing browsing data wipes browser-side storage** — no web page can prevent it. Keep the original export files on disk as your real backup; every archive's "↓ Export all" returns the originals byte-for-byte.

---

## ❓ FAQ

**Why does my conversation "lose half of itself"?**
In the vast majority of cases those replies were already empty on claude.ai — failed or interrupted generations leave empty message shells, and the export records them faithfully. Since v5.7 they render as grey placeholders instead of being silently dropped. The Statistics tab's 🩺 Data Health Check quantifies them. The viewer never loses content that exists.

**Will "clear browsing data" delete my chats?**
Yes — browser-side storage (cache, archives, history) is wiped; no page can prevent it. Keep the original export files on disk, and use each archive's "↓ Export all" to retrieve the originals byte-for-byte.

---

## 📋 Version history

**v6.1.1** *(2027-01-01) — BigFlubba fork*

- Grammar polish of the English translations (more fluent phrasing throughout the UI).
- Docker option: stored exports on a server volume + optional SQLite index (`CV_ENABLE_DB`).
- GitHub Pages entry configured (`index.html` forwards to the viewer, `.nojekyll` added); README restructured.

**v6.1.0** *(2027-01-01) — BigFlubba fork*

- **English-first UI** with a one-click toggle back to Chinese (choice persists as `cv_lang`).
- **Import history** (small IndexedDB store) + one-click reload from a remembered local directory.
- **Optional Docker self-hosting** + GHCR publish workflow (SHA-pinned actions).
- Fix: import the new `{memory_files, account_uuid}` memory export shape (stock v6.0 missed it).
- English-only repository; macOS companion removed; upstream credited.

**Earlier upstream versions (v5.x – v6.0)** — see the [upstream README](https://github.com/crownleo/ClaudeViewer): v6.0 added sharded-export support, the archive library and CSP hardening; v5.6 added Claude Code local sessions; v5.2 inlined all dependencies for full offline use.

---

## 🙏 Acknowledgements

- **Upstream: [crownleo/ClaudeViewer](https://github.com/crownleo/ClaudeViewer)** — the original single-file viewer this fork is built on (GPL-3.0). All upstream features, design, data model and code are crownleo's; this fork adds the English-first interface, import history, server storage and the Docker option on top of v6.0, and removes the optional macOS companion.
- [**@LiuHangyuWE**](https://github.com/LiuHangyuWE) — the archive-library design (byte-faithful originals, switching between archives, per-archive favorites and tags), several security and race-condition fixes, and the CSP nonce idea come from [PR #3](https://github.com/crownleo/ClaudeViewer/pull/3); they also contributed the upstream macOS desktop companion.

Contributions are welcome — please read the [contributing guide](CONTRIBUTING.md) first.

---

## ⭐ Star

If this tool helps you, a Star would mean a lot ⭐

[![GitHub stars](https://img.shields.io/github/stars/BigFlubba/ClaudeViewer?style=for-the-badge&logo=github&label=Star&color=f5c518)](https://github.com/BigFlubba/ClaudeViewer/stargazers)

---

## 📄 License & attribution

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

Open source under the [GNU GPL-3.0](LICENSE) — you are free to use, study, modify and redistribute it. Keep the copyright notice and author attribution, and license derivative works under GPL-3.0.

- **Upstream author: [crownleo](https://github.com/crownleo/)** · Xiaohongshu: **kingguan4** — reach out via [Issues](https://github.com/crownleo/ClaudeViewer/issues)
- **Fork maintained by [BigFlubba](https://github.com/BigFlubba)** — reach out via [Issues](https://github.com/BigFlubba/ClaudeViewer/issues)

© 2026 crownleo (upstream) · Fork modifications © 2027 BigFlubba · Released under GPL-3.0

---

*Claude Data Viewer v6.1.1 (BigFlubba fork) · Your data, under your control*