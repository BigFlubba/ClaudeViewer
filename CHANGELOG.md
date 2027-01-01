# Changelog

## [1.1.0](https://github.com/BigFlubba/ClaudeViewer/compare/v1.0.0...v1.1.0) (2027-01-01)


### Features

* **ui:** dark mode by default + conversation width option ([#5](https://github.com/BigFlubba/ClaudeViewer/issues/5)) ([545a182](https://github.com/BigFlubba/ClaudeViewer/commit/545a1827ab1d815b857d3e77f12d1c46bf0abce4))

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
