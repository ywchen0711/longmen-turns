// Versions every module and the stylesheet by content hash, so a deploy can never mix fresh and cached code: GitHub Pages
// lets browsers cache files for 10 minutes, and ES module imports (./render.js) carry no ?v= of their own. Writes, between
// the <!-- stamp --> markers of index.html and gallery.html, an import map sending each js/*.js to js/*.js?v=<hash>, the
// entry <script> and style.css with their hashes, and a guard that shows a reload message instead of a blank page if the
// code fails to load. Run before every commit that touches code:   node tools/stamp.mjs        (--check: exit 1 if stale)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const hash = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 10);
const PAGES = { 'index.html': 'js/main.js', 'gallery.html': 'js/gallery.js' };
const GUARD = `<script>
// shown only if the code fails to load (window.__booted is set by the entry module once it runs)
(function () {
  function fail(why) {
    if (window.__booted || document.getElementById('bootfail')) return;
    var d = document.createElement('div'); d.id = 'bootfail';
    d.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#14100c;color:#f4e8c8;font:16px serif;text-align:center;padding:16px';
    d.innerHTML = '<div>載入失敗，可能是瀏覽器還留著舊版的檔案。<br>Loading failed (an old cached copy?).</div><button style="font:inherit;padding:8px 18px;border-radius:6px;border:1px solid #c8a040;background:#2a2014;color:#f4e8c8">重新載入 Reload</button><div style="font-size:12px;opacity:.6"></div>';
    d.querySelector('div:last-child').textContent = String(why || '').slice(0, 160);
    d.querySelector('button').onclick = function () { location.reload(); };
    (document.body || document.documentElement).appendChild(d);
  }
  window.__bootFail = fail;
  addEventListener('error', function (e) { if (!window.__booted) fail(e.message || (e.target && e.target.src) || 'error'); }, true);
  addEventListener('unhandledrejection', function (e) { if (!window.__booted) fail(e.reason && e.reason.message); });
})();
</script>`;
function block(page, entry) {
  const js = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).sort();
  const imports = Object.fromEntries(js.map((f) => ['./js/' + f, './js/' + f + '?v=' + hash('js/' + f)]));
  return ['<!-- stamp:begin (tools/stamp.mjs writes this block; do not edit by hand) -->',
    ...(page === 'index.html' ? ['<link rel="stylesheet" href="style.css?v=' + hash('style.css') + '">'] : []),
    '<script type="importmap">' + JSON.stringify({ imports }) + '</script>', GUARD,
    '<script type="module" src="' + imports['./' + entry] + '"></script>', '<!-- stamp:end -->'].join('\n');
}
export function stamped(page) { const s = fs.readFileSync(path.join(ROOT, page), 'utf8'); const m = s.match(/<!-- stamp:begin[\s\S]*?<!-- stamp:end -->/); return m && m[0] === block(page, PAGES[page]); }
const check = process.argv.includes('--check');
if (process.argv[1] && process.argv[1].endsWith('stamp.mjs')) {
  let stale = [];
  for (const [page, entry] of Object.entries(PAGES)) {
    const f = path.join(ROOT, page); let s = fs.readFileSync(f, 'utf8'); const b = block(page, entry);
    if (check) { if (!stamped(page)) stale.push(page); continue; }
    if (/<!-- stamp:begin[\s\S]*?<!-- stamp:end -->/.test(s)) s = s.replace(/<!-- stamp:begin[\s\S]*?<!-- stamp:end -->/, b);
    else throw new Error(page + ': no <!-- stamp:begin --> ... <!-- stamp:end --> markers');
    fs.writeFileSync(f, s); console.log('stamped', page);
  }
  if (check) { console.log(stale.length ? 'STALE: ' + stale.join(', ') + ' (run node tools/stamp.mjs)' : 'stamp ok'); process.exit(stale.length ? 1 : 0); }
}
