// Testy pakietu WordPress bez uruchamiania WordPressa (PHP CLI + atrapy funkcji WP):
//  1. składnia PHP wszystkich plików wtyczki,
//  2. zgodność pól ACF z treścią (landing.json → ACF → PHP → ten sam JSON),
//  3. zgodność HTML z wersją Astro (DOM bez JavaScriptu, po normalizacji adresów zasobów),
//  4. zachowanie przeglądarkowe (cały zestaw tests/e2e.mjs na stronach wyrenderowanych z PHP, z zasobami zbudowanymi dla WP),
//  5. tryb produkcyjny i izolacja zasobów motywu.
// Wymaga wcześniejszego: npm run build (dist/) i npm run build:wp (assets/dist). Zmienne: PLAYWRIGHT_MODULE, CHROME_PATH.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, symlinkSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PLUGIN = resolve(ROOT, 'wordpress/famur-gearo-landing');
const OUTDIR = resolve(ROOT, 'dist-wp');
const PORT = 4322;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const results = [];
const check = async (name, fn) => {
  try { const detail = await fn(); results.push({ name, ok: true, detail }); console.log('PASS', name); }
  catch (e) { results.push({ name, ok: false, error: String(e.message || e).split('\n').slice(0, 6).join(' | ') }); console.log('FAIL', name, '-', String(e.message || e).split('\n')[0]); }
};
const php = (args, env = {}) => execFileSync('php', args, { encoding: 'utf8', env: { ...process.env, FG_ORIGIN: ORIGIN, ...env }, maxBuffer: 64 * 1024 * 1024 });

// 1. Składnia PHP
await check('składnia PHP: wszystkie pliki wtyczki', () => {
  const files = [];
  (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (!['assets', 'node_modules'].includes(f)) walk(p); } else if (p.endsWith('.php')) files.push(p); } })(PLUGIN);
  for (const f of files) execFileSync('php', ['-l', f], { encoding: 'utf8' });
  return `${files.length} plików`;
});

// 2. Zgodność ACF ↔ treść
for (const [lang, mode] of [['pl', 'direct'], ['en', 'direct'], ['pl', 'import'], ['en', 'import']]) {
  await check(`ACF [${lang}]: ${mode === 'import' ? 'import treści startowych (fg_seed_post) → treść = landing.json' : 'treść z pól = treść z landing.json'}`, () => {
    const src = JSON.parse(readFileSync(resolve(ROOT, `src/i18n/${lang}/landing.json`), 'utf8'));
    delete src.lang; delete src.locale;
    const got = JSON.parse(php([resolve(ROOT, 'wordpress/tests/texts.php'), lang, mode]));
    const diff = (a, b, p = '') => {
      if (isDeepStrictEqual(a, b)) return null;
      if (a && b && typeof a === 'object' && typeof b === 'object') {
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = diff(a[k], b[k], `${p}.${k}`); if (d) return d; }
      }
      return `${p}: oczekiwano ${JSON.stringify(a)?.slice(0, 60)}, jest ${JSON.stringify(b)?.slice(0, 60)}`;
    };
    const d = diff(src, got);
    if (d) throw new Error(d);
    return 'identyczne';
  });
}
await check('ACF: każde pole w schemacie ma odpowiednik w plikach acf-json', () => {
  const schema = JSON.parse(readFileSync(join(PLUGIN, 'data/field-schema.json'), 'utf8'));
  const names = new Set();
  for (const f of readdirSync(join(PLUGIN, 'acf-json'))) {
    const g = JSON.parse(readFileSync(join(PLUGIN, 'acf-json', f), 'utf8'));
    if (!g.key?.startsWith('group_') || !Array.isArray(g.fields)) throw new Error('zły format ' + f);
    g.fields.forEach((x) => names.add(x.name));
  }
  const missing = Object.values(schema).map((n) => n.name).filter((n) => !names.has(n));
  if (missing.length) throw new Error('brak pól ACF: ' + missing.join(', '));
  return `${names.size} pól najwyższego poziomu`;
});

// 2b. Pakiet JS dla WP: żaden fragment nie importuje pliku wejściowego (ryzyko podwójnego wykonania modułu)
await check('pakiet JS: fragmenty nie importują pliku wejściowego (brak podwójnej inicjalizacji)', () => {
  const dir = join(PLUGIN, 'assets/dist/chunks');
  const bad = readdirSync(dir).filter((f) => /from"\.\.\/famur-gearo-landing\.js"/.test(readFileSync(join(dir, f), 'utf8')));
  if (bad.length) throw new Error('importują wejście: ' + bad.join(', '));
  return readdirSync(dir).length + ' fragmentów';
});

// 3. Render + zgodność DOM
rmSync(OUTDIR, { recursive: true, force: true });
for (const lang of ['pl', 'en']) {
  mkdirSync(join(OUTDIR, lang), { recursive: true });
  writeFileSync(join(OUTDIR, lang, 'index.html'), php([resolve(ROOT, 'wordpress/tests/render.php'), lang]));
}
mkdirSync(join(OUTDIR, 'wp-content/plugins'), { recursive: true });
symlinkSync(PLUGIN, join(OUTDIR, 'wp-content/plugins/famur-gearo-landing'));

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const norm = () => {
  const fix = (u) => u.replace(/^https?:\/\/[^/]+/, '').replace(/^.*?(assets\/(?:img|logo|art)\/)/, '$1');
  const ser = (el) => {
    if (el.nodeType === 3) { const t = el.textContent.replace(/\s+/g, ' ').trim(); return t ? JSON.stringify(t) : ''; }
    if (el.nodeType !== 1) return '';
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' && !el.hasAttribute('data-form-messages')) return '';
    // Celowe różnice konfiguracji formularza: Astro domyślnie "generic-json", wtyczka WP "cf7" z jednostką CF7 (sprawdzane osobno w teście trybu produkcyjnego).
    const attrs = [...el.attributes].filter((a) => !(tag === 'form' && ['data-adapter', 'data-endpoint', 'data-unit-tag'].includes(a.name))).map((a) => {
      let v = a.value;
      if (['src', 'href', 'data-art-src'].includes(a.name)) v = fix(v);
      if (a.name === 'class') v = v.trim().split(/\s+/).join(' ');
      if (a.name === 'srcset') v = v.split(',').map((x) => fix(x.trim())).join(', ');
      if (a.name === 'data-sections') v = JSON.stringify(Object.entries(JSON.parse(v)).sort());
      return `${a.name}=${v}`;
    }).sort().join(' ');
    let kids = [...el.childNodes].map(ser).filter(Boolean).join('');
    if (tag === 'script') kids = JSON.stringify(JSON.parse(el.textContent), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
    return `<${tag} ${attrs}>${kids}</${tag}>`;
  };
  return ser(document.getElementById('famur-gearo-landing'));
};
for (const lang of ['pl', 'en']) {
  await check(`DOM [${lang}]: HTML z PHP = HTML z Astro (bez JavaScriptu)`, async () => {
    const out = [];
    for (const [name, file] of [['astro', resolve(ROOT, `dist/${lang}/index.html`)], ['wp', join(OUTDIR, lang, 'index.html')]]) {
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.setContent(readFileSync(file, 'utf8'), { waitUntil: 'domcontentloaded' });
      out.push(await page.evaluate(`(${norm.toString()})()`));
      await ctx.close();
    }
    if (out[0] !== out[1]) {
      let i = 0; while (out[0][i] === out[1][i]) i++;
      throw new Error(`różnica na pozycji ${i}: Astro «${out[0].slice(Math.max(0, i - 60), i + 120)}» ≠ WP «${out[1].slice(Math.max(0, i - 60), i + 120)}»`);
    }
    return `${out[0].length} znaków zserializowanego drzewa DOM`;
  });
}
await browser.close();

// 4. Przeglądarka: pełny zestaw e2e na stronach z PHP
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', OUTDIR], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
await check('e2e: pełny zestaw testów na stronach wyrenderowanych z PHP', () => {
  try {
    const out = execFileSync('node', ['tests/e2e.mjs'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, BASE_URL: ORIGIN, E2E_REPORT: 'reports/e2e-report-wordpress.json' }, maxBuffer: 64 * 1024 * 1024 });
    return out.trim().split('\n').pop();
  } catch (e) {
    const out = String(e.stdout || '');
    throw new Error(out.split('\n').filter((l) => l.startsWith('FAIL') || /testów zaliczonych/.test(l)).join(' | ') || String(e.message));
  }
});
server.kill();

// 5. Tryb produkcyjny, izolacja zasobów, formularz live
await check('tryb produkcyjny: brak noindex i banera testowego, GTM tylko z poprawnym ID, formularz live z endpointem CF7', () => {
  const html = php([resolve(ROOT, 'wordpress/tests/render.php'), 'pl', 'opt:site_env=production', 'opt:gtm_id=GTM-ABC1234', 'opt:form_mode=live', 'opt:form_adapter=cf7', 'opt:cf7_form_id=77', 'opt:privacy_url=https://example.com/privacy/']);
  const must = (c, m) => { if (!c) throw new Error(m); };
  must(!/name="robots"/.test(html), 'jest meta robots w produkcji');
  must(!/famur-gearo-testbar/.test(html), 'jest baner testowy w produkcji');
  must(html.includes('data-test-env="false"'), 'data-test-env');
  must(html.includes("var gtmId = \"GTM-ABC1234\""), 'brak GTM');
  must(html.includes('data-mode="live"') && html.includes('contact-form-7/v1/contact-forms/77/feedback'), 'adapter CF7');
  must(html.includes('data-unit-tag="wpcf7-f77-p42-o1"'), 'unit tag CF7');
  must(!html.includes('data-demo-notice'), 'komunikat demo w trybie live');
  must(html.includes('href="https://example.com/privacy/"'), 'link do polityki prywatności');
  const bad = php([resolve(ROOT, 'wordpress/tests/render.php'), 'pl', 'opt:gtm_id=<script>alert(1)</script>']);
  must(!bad.includes('gtm.js') && !bad.includes('alert(1)'), 'niepoprawny GTM ID nie został odrzucony');
  return 'ok';
});
await check('izolacja zasobów: style i skrypty motywu są usuwane z tej strony, moduł ES dla skryptu wtyczki', () => {
  const html = php([resolve(ROOT, 'wordpress/tests/render.php'), 'pl']);
  const must = (c, m) => { if (!c) throw new Error(m); };
  must(!html.includes('theme-style') && !html.includes('theme-js'), 'zasoby motywu nie zostały usunięte');
  must(/<script type="module" src="[^"]*famur-gearo-landing\.js\?ver=\d+"/.test(html), 'brak type=module');
  must(html.includes('famur-gearo-landing-css'), 'brak arkusza stylów');
  return 'ok';
});

const failed = results.filter((r) => !r.ok);
mkdirSync(resolve(ROOT, 'reports'), { recursive: true });
writeFileSync(resolve(ROOT, 'reports/wordpress-test-report.json'), JSON.stringify({ date: new Date().toISOString(), total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} testów pakietu WordPress zaliczonych`);
process.exit(failed.length ? 1 : 0);
