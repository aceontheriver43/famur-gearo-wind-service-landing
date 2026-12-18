// Audyt Lighthouse (mobile + desktop) dla /pl/ i /en/. Wyniki zapisuje do reports/lighthouse-summary.json.
// Wymaga: lighthouse i chrome-launcher (npm i -D lighthouse chrome-launcher) albo zmiennej AUDIT_DIR wskazującej katalog z node_modules tych pakietów.
// Zmienne: BASE_URL, CHROME_PATH. Uwaga: Lighthouse nie przewija strony, więc scena z rysunkami (ładowana leniwie przy zbliżaniu się do sekcji) nie jest w ogóle uruchamiana; wynik opisuje stronę przed jej załadowaniem.
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const require = createRequire(process.env.AUDIT_DIR ? join(process.env.AUDIT_DIR, 'noop.js') : import.meta.url);
const lighthouse = (await import(pathToFileURL(require.resolve('lighthouse')).href)).default;
const chromeLauncher = await import(pathToFileURL(require.resolve('chrome-launcher')).href);
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4321').replace(/\/$/, '');

const chrome = await chromeLauncher.launch({ chromePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', chromeFlags: ['--headless=new', '--no-sandbox'] });
const out = [];
for (const lang of ['pl', 'en']) for (const form of ['mobile', 'desktop']) {
  const config = form === 'desktop' ? { extends: 'lighthouse:default', settings: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }, throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1, requestLatencyMs: 0, downloadThroughputKbps: 0, uploadThroughputKbps: 0 } } } : undefined;
  const r = await lighthouse(`${BASE}/${lang}/`, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, config);
  const lhr = r.lhr; const a = lhr.audits;
  const failing = (cat) => lhr.categories[cat].auditRefs.filter((x) => x.weight > 0 && a[x.id].score !== null && a[x.id].score < 1).map((x) => ({ id: x.id, score: a[x.id].score, title: a[x.id].title }));
  out.push({
    url: `${BASE}/${lang}/`, formFactor: form,
    scores: Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)])),
    metrics: { FCP_ms: Math.round(a['first-contentful-paint'].numericValue), LCP_ms: Math.round(a['largest-contentful-paint'].numericValue), TBT_ms: Math.round(a['total-blocking-time'].numericValue), CLS: +a['cumulative-layout-shift'].numericValue.toFixed(3), SpeedIndex_ms: Math.round(a['speed-index'].numericValue), pageWeight_KB: Math.round(a['total-byte-weight'].numericValue / 1024) },
    failing: { performance: failing('performance'), accessibility: failing('accessibility'), bestPractices: failing('best-practices'), seo: failing('seo') },
  });
  console.log(lang, form, JSON.stringify(out.at(-1).scores), JSON.stringify(out.at(-1).metrics));
}
await chrome.kill();
mkdirSync('reports', { recursive: true });
writeFileSync(process.env.LH_REPORT || 'reports/lighthouse-summary.json', JSON.stringify({ date: new Date().toISOString(), note: 'Lab (Lighthouse, headless Chrome; strona przed załadowaniem sceny z rysunkami; SEO < 100 wyłącznie z powodu celowego noindex w środowisku testowym). Wyniki laboratoryjne nie gwarantują wartości z danych terenowych (CrUX).', runs: out }, null, 2));
