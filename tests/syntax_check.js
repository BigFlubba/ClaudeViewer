// Syntax gate for the ClaudeViewer fork viewer.
//
// Extracts the main <script> block (the one defining APP_VERSION with
// 'use strict') from ../claude_viewer.html, writes it to a temp file, and
// runs `node --check` on it. Exits non-zero on failure.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const html = fs.readFileSync(path.join(__dirname, '..', 'claude_viewer.html'), 'utf8');

// Slice out every <script>...</script> block. Sequential indexOf scanning
// (not a regex) matches how an HTML parser terminates script elements, so a
// "</script>" inside a JS string cannot split a block incorrectly.
function scriptBlocks(text) {
  const blocks = [];
  let i = 0;
  for (;;) {
    const open = text.indexOf('<script', i);
    if (open === -1) break;
    const openEnd = text.indexOf('>', open);
    const close = text.indexOf('</script>', open === -1 ? 0 : openEnd);
    if (openEnd === -1 || close === -1) break;
    blocks.push(text.slice(openEnd + 1, close));
    i = close + '</script>'.length;
  }
  return blocks;
}

const blocks = scriptBlocks(html);
const main = blocks.find(b => b.includes('APP_VERSION') && b.includes("'use strict'"));
if (!main) {
  console.error('FAIL: no <script> block containing APP_VERSION + \'use strict\' found');
  process.exit(1);
}

const tmp = path.join(os.tmpdir(), `claudeviewer-syntax-check-${process.pid}.js`);
fs.writeFileSync(tmp, main);
try {
  execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
  console.log(`PASS: main script block (${main.length} chars) passes node --check`);
} catch (e) {
  console.error('FAIL: node --check failed:\n' + (e.stderr ? String(e.stderr) : e.message));
  process.exit(1);
} finally {
  fs.rmSync(tmp, { force: true });
}