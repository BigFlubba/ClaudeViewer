// i18n harness for the ClaudeViewer fork viewer.
//
// Loads the repo's claude_viewer.html in jsdom (the fork defaults to English)
// and verifies: English is the default language, the English UI chrome is
// CJK-free, an export folder loads, a conversation opens, and switching to
// Chinese and back re-renders the chrome from the in-file I18N_EN dictionary.
// Prints PASS/FAIL lines; exits 0 on pass, non-zero on any failure.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');

// The original harness loaded a real Claude export from this machine. The
// bundled fixture keeps the test runnable on CI and on machines without it.
const REAL_EXPORT = 'A:\\MyFiles\\Other\\Claude Export 12-31-2026';
const EXPORT = fs.existsSync(REAL_EXPORT) ? REAL_EXPORT : path.join(__dirname, 'fixtures', 'sample-export');

const html = fs.readFileSync(path.join(__dirname, '..', 'claude_viewer.html'), 'utf8');

// Hook injection: append the test surface just before the main IIFE closes.
const hook = `;window.__viewer={loadExportFolder,openConv,getAppData:()=>appData,setLang,getLANG:()=>LANG,APP_VERSION};`;
const lastIdx = html.lastIndexOf('})();');
const patched = html.slice(0, lastIdx) + hook + html.slice(lastIdx);

const vc = new VirtualConsole();
vc.on('jsdomError', e => console.log('[jsdomError]', String(e.message).slice(0, 300)));
vc.on('error', (...a) => console.log('[console.error]', ...a));

const dom = new JSDOM(patched, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://local.test/viewer.html',
  virtualConsole: vc,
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

const CJK = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;

// The two language-toggle buttons deliberately display the language they
// switch TO (the "中文" button while the UI is English), so they are exempt
// from the CJK-free assertion. They live inside #upload-screen and
// #sidebar-header, so the exemption has to strip them from the cloned
// parents' text as well (querySelectorAll does not match the root element,
// hence the explicit standalone-button check below).
const LANG_BTNS = new Set(['#lang-btn-up', '#lang-btn-sb']);
function chromeText({ skipLangBtns = false } = {}) {
  // UI chrome only: upload screen, sidebar header/buttons, detail header, modal, loading
  const sels = ['#upload-screen', '#sidebar-header', '#tabs', '#cc-tabs', '#cache-bar',
    '.detail-header', '.search-bar', '#modal-overlay', '#loading', '#arc-panel .arc-head',
    '#m-back', '#back-btn', '.sb-credit', '.u-credit', '.u-note',
    '#lang-btn-up', '#lang-btn-sb'];
  return sels
    .map(s => {
      const el = document.querySelector(s);
      if (!el) return '';
      if (!skipLangBtns) return el.textContent || '';
      if (LANG_BTNS.has(s)) return '';
      const clone = el.cloneNode(true);
      clone.querySelectorAll('#lang-btn-up, #lang-btn-sb').forEach(b => b.remove());
      return clone.textContent || '';
    })
    .join(' | ');
}

setTimeout(async () => {
  try {
    console.log('LANG default:', window.__viewer.getLANG());
    console.log('title:', document.title);
    check('LANG defaults to en', window.__viewer.getLANG() === 'en', window.__viewer.getLANG());
    check('document title carries APP_VERSION',
      document.title.includes(window.__viewer.APP_VERSION), document.title);
    const uTitle = (document.querySelector('.u-title') || {}).textContent || '';
    check('upload title translated to English', uTitle.length > 0 && !CJK.test(uTitle), uTitle);

    const rels = walk(EXPORT);
    const files = rels.map(rel => ({
      path: rel,
      name: path.basename(rel),
      file: new window.File([fs.readFileSync(path.join(EXPORT, rel))], path.basename(rel)),
    }));
    await window.__viewer.loadExportFolder({ files, name: 'Claude Export 12-31-2026' });
    await new Promise(r => setTimeout(r, 600));

    const res = JSON.parse(window.eval(`(() => {
      const appData = window.__viewer.getAppData();
      return JSON.stringify({
        convs: appData.convs ? appData.convs.length : 0,
        memories: appData.memories ? Object.keys(appData.memories).length : null,
        reflections: appData.reflections && appData.reflections.reflections ? appData.reflections.reflections.length : null,
      });
    })()`));
    console.log('PARSE:', JSON.stringify(res));
    check('export parsed into conversations', res.convs >= 1, res.convs);

    console.log('sidebar header:', document.querySelector('.sh-title').textContent, '//', document.getElementById('sh-sub').textContent);
    const chromeEN = chromeText({ skipLangBtns: true });
    const cjkRunsEN = chromeEN.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]+/g) || [];
    console.log('CHROME EN cjk-runs:', JSON.stringify(cjkRunsEN));
    console.log('lang-btn-up:', document.getElementById('lang-btn-up').textContent,
      '| lang-btn-sb:', document.getElementById('lang-btn-sb').textContent);
    check('EN chrome is cjk-free (lang toggle labels exempt)', cjkRunsEN.length === 0, JSON.stringify(cjkRunsEN.slice(0, 8)));

    // open a conversation
    const convUuid = window.eval(`(() => { const a = window.__viewer.getAppData(); return a.convs[0].uuid; })()`);
    window.__viewer.openConv(convUuid);
    await new Promise(r => setTimeout(r, 800));
    const msgEls = document.querySelectorAll('[class*="msg"], [class*="message"]').length;
    console.log('msgEls after open:', msgEls);
    check('conversation renders messages', msgEls > 0, msgEls);

    // switch to Chinese
    window.__viewer.setLang('zh');
    await new Promise(r => setTimeout(r, 600));
    console.log('--- after setLang(zh) ---');
    console.log('LANG:', window.__viewer.getLANG());
    console.log('title:', document.title);
    console.log('u-title:', document.querySelector('.u-title').textContent);
    console.log('pick-dir:', document.getElementById('pick-dir').textContent);
    console.log('lang-btn-up:', document.getElementById('lang-btn-up').textContent);
    check('LANG switches to zh', window.__viewer.getLANG() === 'zh', window.__viewer.getLANG());
    check('lang toggle flips to EN in zh mode', document.getElementById('lang-btn-up').textContent === 'EN',
      document.getElementById('lang-btn-up').textContent);
    const chromeZH = chromeText();
    check('ZH chrome has cjk', CJK.test(chromeZH));
    check('convs still rendered after switch', document.querySelectorAll('[class*="conv"], li').length > 0);

    // switch back to English
    window.__viewer.setLang('en');
    await new Promise(r => setTimeout(r, 600));
    console.log('--- after setLang(en) ---');
    console.log('LANG:', window.__viewer.getLANG(), '| title:', document.title);
    console.log('pick-dir:', document.getElementById('pick-dir').textContent);
    check('LANG switches back to en', window.__viewer.getLANG() === 'en', window.__viewer.getLANG());
    const cjkRunsEN2 = chromeText({ skipLangBtns: true }).match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]+/g) || [];
    console.log('CHROME EN again cjk-runs:', JSON.stringify(cjkRunsEN2));
    check('EN chrome cjk-free again', cjkRunsEN2.length === 0, JSON.stringify(cjkRunsEN2.slice(0, 8)));
  } catch (e) {
    failures++;
    console.log('FAIL: unexpected error:', e.message, e.stack && e.stack.split('\n')[1]);
  }
  console.log(failures ? `FAIL: ${failures} check(s) failed` : 'PASS: all i18n checks passed');
  process.exit(failures ? 1 : 0);
}, 1500);