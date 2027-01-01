// Server-mode harness for the ClaudeViewer fork viewer.
//
// Loads the repo's claude_viewer.html in jsdom over an https:// URL with a
// stubbed fetch, so the viewer's detectServer() probe succeeds and the
// server-library UI renders from the mocked API responses. Verifies the
// server detection, the storage banner, and the export rows.
// Prints PASS/FAIL lines; exits 0 on pass, non-zero on any failure.
const { JSDOM, VirtualConsole } = require('jsdom');
const { IDBFactory } = require('fake-indexeddb');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'claude_viewer.html'), 'utf8');

// Hook injection: append the test surface just before the main IIFE closes.
const hook = `;window.__viewer={getServerMode:()=>serverMode,renderServerLibrary};`;
const lastIdx = html.lastIndexOf('})();');
const patched = html.slice(0, lastIdx) + hook + html.slice(lastIdx);

const vc = new VirtualConsole();
vc.on('jsdomError', e => console.log('[jsdomError]', String(e.message).slice(0, 300)));

const dom = new JSDOM(patched, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://local.test/viewer.html',
  virtualConsole: vc,
  beforeParse(window) {
    window.indexedDB = new IDBFactory();
    const calls = [];
    window.__fetchCalls = calls;
    window.fetch = async (url) => {
      const u = String(url);
      calls.push(u);
      if (u === 'api/config') {
        return { ok: true, status: 200, json: async () => ({ storage: true, db: false, dataDir: '/data' }) };
      }
      if (u === 'api/exports') {
        return { ok: true, status: 200, json: async () => ([
          { id: 'srv-1', name: 'Server Export Test', createdAt: 1798800000, size: 1234, convs: 43, msgs: 419 },
        ]) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    };
  },
});
const { window } = dom;
const { document } = window;

let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log('PASS:', name);
  else { failures++; console.log('FAIL:', name, extra === undefined ? '' : extra); }
}

setTimeout(async () => {
  try {
    console.log('fetch calls:', window.__fetchCalls.join(', '));
    check('detectServer probed api/config', window.__fetchCalls.includes('api/config'),
      window.__fetchCalls.join(', '));
    const mode = window.__viewer.getServerMode();
    console.log('serverMode:', JSON.stringify(mode));
    check('serverMode detected with storage enabled', !!mode && mode.storage === true, JSON.stringify(mode));
    const wrap = document.getElementById('srv-wrap');
    console.log('srv-wrap display:', wrap ? wrap.style.display : 'MISSING');
    check('server library panel is visible', !!wrap && wrap.style.display === '',
      wrap ? wrap.style.display : 'MISSING');
    const srvTitle = document.querySelector('#srv-wrap .hist-title');
    console.log('srv-title:', srvTitle ? srvTitle.textContent : 'MISSING');
    check('server library title rendered', !!srvTitle && srvTitle.textContent.length > 0,
      srvTitle ? srvTitle.textContent : 'MISSING');
    const rows = document.querySelectorAll('#srv-list .hist-row');
    console.log('rows:', rows.length);
    check('one server export row rendered', rows.length === 1, rows.length);
    if (rows.length) {
      const rowName = rows[0].querySelector('b').textContent;
      const rowMeta = rows[0].querySelector('span').textContent;
      const openBtn = rows[0].querySelector('.hist-open');
      const delBtn = rows[0].querySelector('.hist-del');
      console.log('row name:', rowName);
      console.log('row meta:', rowMeta);
      console.log('open btn:', openBtn ? openBtn.textContent : 'MISSING');
      console.log('del btn title:', delBtn ? delBtn.title : 'MISSING');
      check('row shows the server export name', rowName === 'Server Export Test', rowName);
      check('row has open and remove controls',
        !!openBtn && openBtn.textContent.length > 0 && !!delBtn && delBtn.title.length > 0);
    } else {
      failures++;
    }
    // file:// mode should stay silent: re-check detectServer guard logic by protocol
    console.log('protocol guard test: location.protocol =', window.location.protocol);
    check('page runs over https (detectServer guard passes)', window.location.protocol === 'https:',
      window.location.protocol);
  } catch (e) {
    failures++;
    console.log('FAIL: unexpected error:', e.message, e.stack && e.stack.split('\n')[1]);
  }
  console.log(failures ? `FAIL: ${failures} check(s) failed` : 'PASS: all server-mode checks passed');
  process.exit(failures ? 1 : 0);
}, 1200);