// History harness for the ClaudeViewer fork viewer.
//
// Loads an export folder in jsdom with a fake IndexedDB, then verifies the
// import-history feature end to end: one record is stored after import, the
// upload screen renders the history UI, and histRemove clears the record.
// Prints PASS/FAIL lines; exits 0 on pass, non-zero on any failure.
const { JSDOM, VirtualConsole } = require('jsdom');
const { IDBFactory } = require('fake-indexeddb');
const fs = require('fs');
const path = require('path');

// The original harness loaded a real Claude export from this machine. The
// bundled fixture keeps the test runnable on CI and on machines without it.
const REAL_EXPORT = 'A:\\MyFiles\\Other\\Claude Export 12-31-2026';
const EXPORT = fs.existsSync(REAL_EXPORT) ? REAL_EXPORT : path.join(__dirname, 'fixtures', 'sample-export');

const html = fs.readFileSync(path.join(__dirname, '..', 'claude_viewer.html'), 'utf8');

// Hook injection: append the test surface just before the main IIFE closes.
const hook = `;window.__viewer={loadExportFolder,showUpload,histList,renderHistory,getAppData:()=>appData,histRemove};`;
const lastIdx = html.lastIndexOf('})();');
const patched = html.slice(0, lastIdx) + hook + html.slice(lastIdx);

const vc = new VirtualConsole();
vc.on('jsdomError', e => console.log('[jsdomError]', String(e.message).slice(0, 300)));

const dom = new JSDOM(patched, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://local.test/viewer.html',
  virtualConsole: vc,
  beforeParse(window) { window.indexedDB = new IDBFactory(); },
});
const { window } = dom;
const { document } = window;

let failures = 0;
function check(name, cond, extra) {
  if (cond) console.log('PASS:', name);
  else { failures++; console.log('FAIL:', name, extra === undefined ? '' : extra); }
}

function walk(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), r));
    else out.push(r);
  }
  return out;
}

setTimeout(async () => {
  try {
    const rels = walk(EXPORT);
    const files = rels.map(rel => ({
      path: rel,
      name: path.basename(rel),
      file: new window.File([fs.readFileSync(path.join(EXPORT, rel))], path.basename(rel)),
    }));
    await window.__viewer.loadExportFolder({ files, name: 'Claude Export 12-31-2026' });
    await new Promise(r => setTimeout(r, 800));

    // history should now contain one record
    const recs = await window.__viewer.histList();
    console.log('history records:', recs.length);
    check('one history record after import', recs.length === 1, recs.length);
    if (recs.length) {
      const r = recs[0];
      console.log('record:', JSON.stringify({ name: r.name, convs: r.convs, msgs: r.msgs, memories: r.memories, hasTime: !!r.importedAt }));
      check('history record name matches the import name', r.name === 'Claude Export 12-31-2026', r.name);
      check('history record counts conversations and messages', r.convs >= 1 && r.msgs >= 1,
        JSON.stringify({ convs: r.convs, msgs: r.msgs }));
      check('history record has an import timestamp', !!r.importedAt, r.importedAt);
    } else {
      failures++;
    }

    // back to upload screen -> history UI should render (EN labels)
    window.__viewer.showUpload();
    await new Promise(r => setTimeout(r, 400));
    const wrap = document.getElementById('hist-wrap');
    console.log('hist-wrap display:', wrap.style.display);
    check('history UI visible on the upload screen', !!wrap && wrap.style.display !== 'none',
      wrap ? wrap.style.display : 'MISSING');
    const histTitle = document.querySelector('#hist-wrap .hist-title');
    console.log('hist-title:', histTitle ? histTitle.textContent : 'MISSING');
    check('history title rendered', !!histTitle && histTitle.textContent.length > 0,
      histTitle ? histTitle.textContent : 'MISSING');
    const rows = document.querySelectorAll('.hist-row');
    console.log('rows:', rows.length);
    check('one history row rendered', rows.length === 1, rows.length);
    if (rows.length) {
      const rowName = rows[0].querySelector('b').textContent;
      const rowMeta = rows[0].querySelector('span').textContent;
      const openBtn = rows[0].querySelector('.hist-open');
      const delBtn = rows[0].querySelector('.hist-del');
      console.log('row name:', rowName);
      console.log('row meta:', rowMeta);
      console.log('open btn:', openBtn ? openBtn.textContent : 'MISSING');
      console.log('del btn title:', delBtn ? delBtn.title : 'MISSING');
      check('row shows the import name', rowName === 'Claude Export 12-31-2026', rowName);
      check('row has open and remove controls',
        !!openBtn && openBtn.textContent.length > 0 && !!delBtn && delBtn.title.length > 0);
    } else {
      failures++;
    }

    // remove it
    if (recs.length) {
      await window.__viewer.histRemove(recs[0].id);
      await new Promise(r => setTimeout(r, 300));
      const after = await window.__viewer.histList();
      console.log('after remove:', after.length);
      check('history record removed', after.length === 0, after.length);
    } else {
      failures++;
    }
  } catch (e) {
    failures++;
    console.log('FAIL: unexpected error:', e.message, e.stack && e.stack.split('\n')[1]);
  }
  console.log(failures ? `FAIL: ${failures} check(s) failed` : 'PASS: all history checks passed');
  process.exit(failures ? 1 : 0);
}, 1500);