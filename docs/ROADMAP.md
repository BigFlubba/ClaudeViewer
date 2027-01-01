# 🗺️ ClaudeViewer Roadmap

> Turn scattered Claude conversations, step by step, into **manageable, reusable local knowledge assets**.
> This document represents **direction, not commitment**; priorities shift with feedback.
> Two tiers: **committed direction** (stages 1–3) and **long-term exploration** (stage 4).
> Last updated: January 2027 · Current version **v6.1.0** (BigFlubba fork of [crownleo/ClaudeViewer](https://github.com/crownleo/ClaudeViewer) v6.0)

---

## 🧭 Design principles (the bottom line of every plan)

Every new feature must respect these; **features that violate them are not done**:

1. **Local-first** — data is processed only in your browser, never through a server.
2. **Single-file-first + optional companions** — the core viewer is **always one `claude_viewer.html`**, double-click to use, zero install. A few heavy features (semantic search, local summarization) become **optional upgrades** (PWA / small local tools) you install only if you want them; **"double-click to use" and privacy are never sacrificed for a feature**.
3. **Privacy above all** — no upload, no tracking, no telemetry. Your conversations are yours.

---

## 🪜 The four-stage value ladder

| Stage | Positioning | In one line | Status |
|------|------|--------|------|
| **1. Data viewer** | Opens and readable | Successfully open, search and export your own Claude data | ✅ Essentially done |
| **2. Local archiver** | Long-term management | Turn history into manageable personal archives | 🔜 In progress |
| **3. Local knowledge base** | Knowledge reuse | Turn scattered conversations into searchable, reusable, organized knowledge assets | 🌿 Goal |
| **4. AI memory hub** | Multi-source memory | Manage your history with all kinds of AI | 🔭 Long-term · not committed |

---

## ✅ Stage 1: Claude data viewer (essentially done)

**Core value**

| Feature | Problem it solves |
|------|-----------|
| Import Claude export files | Data won't open |
| View conversations | Hard to read |
| Search history | Find what you asked before |
| Export Markdown / PDF | Easy to save and reorganize |
| Statistics | See your own usage |

**Goal**: let users successfully open, search and export their own Claude data. → **Achieved**; ongoing small-step polish:

- [x] English interface / i18n — done in this fork (v6.1.0): English default with a one-click toggle back to Chinese
- [ ] Keyboard shortcuts (`⌘/Ctrl+F` focus search, `↑↓` cycle results, `Esc` close panels)
- [x] Mobile / responsive (v5.4 single-column master-detail layout)

---

## 🔜 Stage 2: Claude local archiver (in progress)

Not "open once" but **long-term management**.

**Goal**: turn Claude history into manageable personal archives.

**Headline features (priority)**

- [x] **Conversation deduplication** — `finalizeData()` dedupes by `uuid` (v6.0); batch / repeated imports no longer stack
- [x] **Archive library** — one archive = the raw bytes of one complete export; keep several backups, switch, rename, take originals back out; favorites and tags scoped per archive (v6.0)
  > Design idea from [@LiuHangyuWE](https://github.com/LiuHangyuWE)'s PR #3; because Claude's export became sharded, the granularity was changed from "one ZIP" to "one export".
- [x] **Import history + local-directory reload** — fork addition (v6.1.0): every import is recorded (name, time, counts) and folder-picker imports remember their directory, so a history entry re-opens the export straight from disk
- [ ] **Incremental import** — merge a new export into an existing archive, adding only the delta instead of replacing everything

**Other features**

- [ ] **Tag enhancements** — tag conversations ("coding", "English", "papers", "resume"), batch operations, renaming
- [ ] **Favorite grouping** — mark and group important conversations
- [ ] **Project / topic classification** — organize by Claude Projects or topic
- [ ] **Timeline** — browse history by date
- [ ] **Advanced filtering** — combine time, keyword, attachment, model and project filters

**🏗 Architecture note (lay the seams early)**
This stage should also introduce a **unified conversation data model + pluggable import layer**. Today the parsing code hardcodes the Claude export format (`classifyJson` hardcodes filenames; `chat_messages` / `content[].type` run through everything). Extracting the normalization layer while the data is still small means stage 4's multi-source support won't require a rewrite. **A one-off, low-cost investment; the payoff comes later.**

> **The v6.0 lesson**: in September 2026 Claude changed the export to `manifest` + multiple ZIPs; three hardcoded filenames in `classifyJson` broke at once and memory data was silently dropped for a whole release cycle. Exactly the situation the note above warns about — **the normalization layer needs extracting**. v6.0 survived by adding branches, but before the next format change the "source → normalized object" layer should be truly independent (`ccToConv()` is a working template).

---

## 🌿 Stage 3: Local knowledge base (goal)

The core is not "storing conversations" but: **turning scattered Claude conversations into searchable, reusable, organized knowledge assets.**

Two sub-tracks by architecture — first what fits in the single file; AI capability goes through optional companions.

**(A) Implementable inside the single file (low risk, priority)**

- [ ] **Markdown knowledge-base export** — export to Obsidian / Notion / Typora (pure formatting, no AI, no privacy risk, plugs into tools you already use)
- [ ] **Automatic title improvement** — rules / heuristics that generate clearer titles for old conversations
- [ ] **Backlinks / references** — link conversations to each other
- [ ] **Faster full-text index** — a browser-local index so searching all history is faster

**(B) AI capabilities needing an "optional companion" (opt-in, never required)**

- [ ] **Local summarization** — summarize long conversations
- [ ] **Topic clustering** — automatically identify "coding / English / interview / papers / tools" topics
- [ ] **Knowledge-card extraction** — pull conclusions, steps, code and checklists out of conversations
- [ ] **Semantic search** — find relevant content without remembering the exact words

> **🔒 The privacy boundary must not break.** Local, private, no-upload is this project's biggest selling point. The AI capabilities above may only be implemented through:
> - local models (Ollama / LM Studio)
> - browser-local indexing
> - a user-chosen API key (BYO Key)
> - **no data uploaded by default**
>
> **Never quietly wire up a cloud API** — that would destroy the trust the project is built on.

---

## 🔭 Stage 4: Personal AI memory hub (long-term · not committed)

Further out, ClaudeViewer might become a **Personal AI Conversation Memory Hub** — managing your history with all kinds of AI.

**The point is not "support every platform" but "a good data model + pluggable importers"** (exactly the seams laid in stage 2). With Claude modeled properly, adding a source is just adding an importer.

| Data source | Verdict |
|--------|------|
| **Claude** | Current core |
| ChatGPT export | Possible mid-term |
| Gemini export | Possible mid-term |
| Markdown folders | Very suitable |
| Obsidian vault | Very suitable |
| Cursor / Codex / Claude Code history | Promising |
| WeChat chat records | ❌ Not doing (privacy and compliance too complex) |
| Email / cloud drives | ❌ Not now (too heavy) |

> **Discipline**: go deep on Claude first (stages 1–3), then talk multi-source. Starting as a "grand unified AI chat manager" easily becomes a stalled hodgepodge.

---

## 🚫 Explicitly not doing (guarding the product philosophy)

- ❌ Uploading data to any server / cloud
- ❌ Accounts, login, cloud sync
- ❌ Any feature that needs a backend to run
- ❌ User-behavior tracking, analytics telemetry, ads
- ❌ WeChat / email / cloud-drive import (privacy and compliance burden too heavy)
- ❌ **Quietly wiring up a cloud API** (would directly destroy project trust)

---

## 💬 Participation and feedback

This project gets better through use and feedback:

- **Requests / bug reports** — welcome in [GitHub Issues](https://github.com/BigFlubba/ClaudeViewer/issues)
- **Code contributions** — PRs welcome; open an Issue first to discuss direction and avoid conflicting with existing implementations
- **A Star** ⭐ — if this tool helped you

> Version history and release notes: [Releases](https://github.com/BigFlubba/ClaudeViewer/releases).