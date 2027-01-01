# Changelog

## [1.1.0](https://github.com/BigFlubba/ClaudeViewer/compare/v1.0.0...v1.1.0) (2027-01-01)


### Features

* **docker:** optional self-hosted deployment + GHCR publish workflow ([528b720](https://github.com/BigFlubba/ClaudeViewer/commit/528b7202649089df187d963e564905b80e5bb866))
* **history:** import history DB + one-click reload from local dir ([ea37fc5](https://github.com/BigFlubba/ClaudeViewer/commit/ea37fc581c022744020d8c44ffab687794d79724))
* **i18n:** English-default UI with toggle back to Chinese ([e818093](https://github.com/BigFlubba/ClaudeViewer/commit/e818093372fd78e4764d066265d7ae08fc745059))
* **v6.1.1:** Docker stored exports + optional DB index, README restructure, grammar polish ([ea92fc6](https://github.com/BigFlubba/ClaudeViewer/commit/ea92fc64a89e6b8e008f3ebd663ef43ce993bdd7))


### Bug Fixes

* **export:** import memories from the new {memory_files, account_uuid} shape ([5909327](https://github.com/BigFlubba/ClaudeViewer/commit/59093275863101b14ec238dc1dafd8f3b2a0f835))

## 1.0.0 (2027-01-01) — BigFlubba fork baseline

Version history restarts here: fork releases are numbered from the fork's own
commits, beginning at 1.0.0. The upstream base is crownleo/ClaudeViewer v6.0
(commit `336fe39`); the interim v6.1.0 / v6.1.1 numbering was retired by this
reset.

### Milestones

- Fixed import of the new `{memory_files, account_uuid}` memory export shape
  that stock v6.0 missed (`5909327`).
- English-first UI with a one-click toggle back to the original Chinese; the
  choice persists (`e818093`).
- Import history (IndexedDB) + one-click reload from a remembered local
  directory (`ea37fc5`).
- Optional Docker self-hosting + GHCR publish workflow (`528b720`).
- English-only repository; macOS companion removed; upstream credited
  (`2974893`).
- Docker stored exports on a volume, optional SQLite index (`CV_ENABLE_DB`),
  GitHub Pages entry, grammar polish (`ea92fc6`).

Upstream credit: crownleo (upstream author, GPL-3.0) and @LiuHangyuWE (PR #3
archive design).
