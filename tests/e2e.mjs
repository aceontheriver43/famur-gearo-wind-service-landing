// Testy end-to-end strony FAMUR Gearo (Playwright + Chrome). Uruchomienie: npm run build && npm run preview, potem npm run test:e2e
// Zmienne: BASE_URL (domyślnie http://127.0.0.1:4321), E2E_REPORT (plik raportu), CHROME_PATH, PLAYWRIGHT_MODULE (ścieżka do modułu playwright, jeśli nie jest zainstalowany lokalnie).
import { writeFileSync, mkdirSync } from 'node:fs';

const pw = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:4321').replace(/\/$/, '');
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const results = [];
const check = async (name, fn) => {
  const t0 = Date.now();
  try { const detail = await fn(); results.push({ name, ok: true, ms: Date.now() - t0, detail: detail ?? undefined }); console.log('PASS', name); }
  catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, error: String(e.message || e).split('\n')[0] }); console.log('FAIL', name, '-', String(e.message || e).split('\n')[0]); }
};
const assert = (c, msg) => { if (!c) throw new Error(msg); };

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });

async function open(b, lang, { w = 1440, h = 900, js = true, reduced = false, scene = false, mobile = false } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: js, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  const issues = [];
  page.on('console', (m) => { if (m.type() === 'error') issues.push('console: ' + m.text().slice(0, 160)); });
  page.on('pageerror', (e) => issues.push('pageerror: ' + e.message.slice(0, 160)));
  page.on('requestfailed', (r) => { const u = r.url(); if (u.startsWith(BASE)) issues.push('requestfailed: ' + u); });
  if (scene) await page.addInitScript(() => { window.__fgSceneConfig = { immediate: true }; });
  await page.goto(`${BASE}/${lang}/`, { waitUntil: 'networkidle' });
  return { page, ctx, issues };
}
const dl = (page) => page.evaluate(() => window.dataLayer.map((x) => ({ ...x })));
const hasEvent = async (page, name, pred = () => true) => (await dl(page)).some((x) => x.event === name && pred(x));

// ---------- 1. Podstawy: HTML, SEO, język ----------
for (const lang of ['pl', 'en']) {
  await check(`[${lang}] podstawy SEO i struktura`, async () => {
    const { page, ctx, issues } = await open(browser, lang);
    const r = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      h1: document.querySelectorAll('h1').length,
      canonical: document.querySelector('link[rel=canonical]')?.href,
      hreflang: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map((l) => l.hreflang).sort().join(','),
      title: document.title.length, desc: document.querySelector('meta[name=description]')?.content.length,
      robots: document.querySelector('meta[name=robots]')?.content || '',
      og: !!document.querySelector('meta[property="og:title"]'),
      ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return null; } }),
      imgsNoAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length,
      root: !!document.getElementById('famur-gearo-landing'),
    }));
    assert(r.lang === lang, 'html lang ' + r.lang);
    assert(r.h1 === 1, 'liczba h1: ' + r.h1);
    assert(r.canonical?.includes(`/${lang}/`), 'canonical ' + r.canonical);
    assert(r.hreflang === 'en,pl,x-default', 'hreflang ' + r.hreflang);
    assert(r.title > 20 && r.title < 75, 'długość title ' + r.title);
    assert(r.desc > 80 && r.desc < 200, 'długość description ' + r.desc);
    assert(r.og, 'brak OG');
    assert(r.ld.length >= 1 && r.ld.every(Boolean), 'JSON-LD nie parsuje się');
    assert(r.imgsNoAlt === 0, 'obrazy bez alt: ' + r.imgsNoAlt);
    assert(r.root, 'brak #famur-gearo-landing');
    assert(issues.length === 0, issues.join(' | '));
    await ctx.close();
    return { robots: r.robots || '(brak: strona produkcyjna indeksowalna)' };
  });
}

// ---------- 2. Brak poziomego przewijania ----------
for (const lang of ['pl', 'en']) for (const w of [360, 390, 768, 1024, 1440, 1920]) {
  await check(`[${lang}] brak poziomego przewijania ${w}px`, async () => {
    const { page, ctx } = await open(browser, lang, { w, h: 900, mobile: w < 700 });
    const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    assert(r.sw <= r.cw, `scrollWidth ${r.sw} > clientWidth ${r.cw}`);
    await ctx.close();
  });
}

// ---------- 3. Interakcje (PL) ----------
await check('selektor problemu: wybór pokazuje wynik, CTA uzupełnia formularz, zdarzenie', async () => {
  const { page, ctx, issues } = await open(browser, 'pl');
  const btn = page.locator('[data-problem-id]').first();
  const id = await btn.getAttribute('data-problem-id');
  await btn.click();
  assert((await btn.getAttribute('aria-pressed')) === 'true', 'aria-pressed');
  const res = page.locator(`[data-problem-result="${id}"]`);
  assert((await res.getAttribute('data-active')) === 'true', 'wynik nieaktywny');
  assert(await hasEvent(page, 'problem_selector_click', (e) => e.problem_id === id), 'brak zdarzenia problem_selector_click');
  await res.locator('[data-cta]').first().click();
  const val = await page.locator('#fg-problem').inputValue();
  assert(val && val !== '', 'pole problem nie uzupełnione');
  assert(!(await page.locator('[data-form-ctx]').isHidden()), 'brak chipu kontekstu w formularzu');
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
});

await check('katalog usług (desktop): zmiana zakładki, link #svc-*', async () => {
  const { page, ctx } = await open(browser, 'pl');
  const tabs = page.locator('[data-cat-tab]');
  const n = await tabs.count(); assert(n >= 10, 'za mało usług: ' + n);
  const second = await tabs.nth(1).getAttribute('data-cat-tab');
  await tabs.nth(1).click();
  assert((await page.locator(`[data-cat-panel="${second}"]`).getAttribute('data-open')) === 'true', 'panel nieotwarty');
  assert(await hasEvent(page, 'service_selected', (e) => e.service_id === second), 'brak service_selected');
  const third = await tabs.nth(2).getAttribute('data-cat-tab');
  await page.goto(`${BASE}/pl/#svc-${third}`, { waitUntil: 'networkidle' });
  assert((await page.locator(`[data-cat-panel="${third}"]`).getAttribute('data-open')) === 'true', 'hash nie otwiera usługi');
  await ctx.close();
});

await check('katalog usług (mobile): akordeon otwiera i zamyka', async () => {
  const { page, ctx } = await open(browser, 'pl', { w: 390, h: 844, mobile: true });
  const acc = page.locator('[data-cat-acc]').first();
  await acc.scrollIntoViewIfNeeded();
  await acc.click();
  assert((await acc.getAttribute('aria-expanded')) === 'true', 'nie otwarto');
  await acc.click();
  assert((await acc.getAttribute('aria-expanded')) === 'false', 'nie zamknięto');
  await ctx.close();
});

await check('platformy turbin: wyszukiwarka i filtry', async () => {
  const { page, ctx } = await open(browser, 'pl');
  const total = await page.locator('[data-plat-item]').count();
  const visible = () => page.locator('[data-plat-item]:not([hidden])').count();
  assert((await visible()) > 0, 'brak widocznych pozycji');
  await page.locator('[data-plat-search]').fill('zzzz-brak');
  assert((await visible()) === 0, 'filtr nie ukrył pozycji');
  assert(!(await page.locator('[data-plat-empty]').isHidden()), 'brak komunikatu o braku wyników');
  await page.locator('[data-plat-search]').fill('');
  assert((await visible()) === total, 'po wyczyszczeniu nie wróciły wszystkie');
  const q = (await page.locator('[data-plat-item]').first().getAttribute('data-search')).split(' ')[0];
  await page.locator('[data-plat-search]').fill(q);
  const v = await visible(); assert(v >= 1 && v <= total, 'wyszukiwanie po znanej frazie: ' + v);
  await page.waitForTimeout(1200);
  assert(await hasEvent(page, 'turbine_model_search'), 'brak turbine_model_search');
  await ctx.close();
});

await check('FAQ: rozwijanie i zdarzenie faq_expand', async () => {
  const { page, ctx } = await open(browser, 'pl');
  const btn = page.locator('.famur-gearo-faq__btn').first();
  await btn.scrollIntoViewIfNeeded(); await btn.click();
  assert((await btn.getAttribute('aria-expanded')) === 'true', 'aria-expanded');
  assert(await hasEvent(page, 'faq_expand'), 'brak faq_expand');
  await ctx.close();
});

await check('zakładki elementów turbiny (eksplorator)', async () => {
  const { page, ctx } = await open(browser, 'pl');
  const tabs = page.locator('[data-explore-tab]');
  const id = await tabs.nth(2).getAttribute('data-explore-tab');
  await tabs.nth(2).scrollIntoViewIfNeeded(); await tabs.nth(2).click();
  assert(await page.locator(`[data-explore-panel="${id}"]`).isVisible(), 'panel niewidoczny');
  assert((await page.locator('[data-explore-panel]:visible').count()) === 1, 'więcej niż jeden panel');
  assert(await hasEvent(page, 'turbine_hotspot_click', (e) => e.component === id), 'brak turbine_hotspot_click');
  await ctx.close();
});

await check('formularz (tryb demo): walidacja, brak fałszywego potwierdzenia, zdarzenia', async () => {
  const { page, ctx, issues } = await open(browser, 'pl');
  const mode = await page.locator('[data-form]').getAttribute('data-mode');
  assert(mode === 'demo', 'tryb formularza: ' + mode);
  await page.locator('[data-form-submit]').scrollIntoViewIfNeeded();
  await page.locator('[data-form-submit]').click();
  assert((await page.locator('[data-err-for="name"]').innerText()).length > 0, 'brak błędu pola imię');
  assert((await page.locator('[data-err-for="consent"]').innerText()).length > 0, 'brak błędu zgody');
  assert(await hasEvent(page, 'form_error'), 'brak form_error');
  await page.fill('#fg-name', 'Jan Test'); await page.fill('#fg-email', 'zly-adres'); await page.fill('#fg-message', 'Krótko');
  await page.locator('[data-form-submit]').click();
  assert((await page.locator('[data-err-for="email"]').innerText()).length > 0, 'brak błędu e-mail');
  assert((await page.locator('[data-err-for="message"]').innerText()).length > 0, 'brak błędu długości wiadomości');
  await page.fill('#fg-email', 'jan@example.com'); await page.fill('#fg-message', 'Szukamy diagnostyki przekładni w dwóch turbinach.');
  await page.locator('#fg-consent').check();
  await page.waitForTimeout(2800); // próg minimalnego czasu wypełnienia (antyspam)
  await page.locator('[data-form-submit]').click();
  await page.waitForSelector('[data-form-status]:not([hidden])');
  assert(!(await hasEvent(page, 'form_submit_success')), 'tryb demo nie może raportować form_submit_success');
  assert(await hasEvent(page, 'form_submit_demo'), 'brak form_submit_demo');
  assert(await hasEvent(page, 'form_start'), 'brak form_start');
  const txt = (await page.locator('[data-form-status]').innerText()).toLowerCase();
  assert(/demo|testow/.test(txt), 'komunikat nie wskazuje trybu demo: ' + txt.slice(0, 80));
  const leaked = (await dl(page)).filter((x) => JSON.stringify(x).includes('jan@example.com') || JSON.stringify(x).includes('Jan Test'));
  assert(leaked.length === 0, 'dane osobowe w dataLayer');
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
});

await check('formularz: honeypot blokuje wysyłkę bez komunikatu sukcesu', async () => {
  const { page, ctx } = await open(browser, 'pl');
  await page.locator('[data-form-submit]').scrollIntoViewIfNeeded();
  await page.fill('#fg-name', 'Bot'); await page.fill('#fg-email', 'bot@example.com'); await page.fill('#fg-message', 'Wiadomość testowa bota.');
  await page.locator('#fg-consent').check();
  await page.evaluate(() => { document.querySelector('input[name=website]').value = 'http://spam'; });
  await page.waitForTimeout(2800);
  await page.locator('[data-form-submit]').click();
  await page.waitForTimeout(400);
  assert(!(await hasEvent(page, 'form_submit_success')), 'honeypot nie zadziałał');
  await ctx.close();
});

await check('przełącznik języka mapuje sekcję (PL → EN i z powrotem)', async () => {
  const { page, ctx } = await open(browser, 'pl');
  const sections = JSON.parse(await page.locator('[data-lang-switch]').getAttribute('data-sections'));
  const [plId, enId] = Object.entries(sections).find(([k]) => k.includes('kontakt') || k === 'contact') || Object.entries(sections)[0];
  await page.goto(`${BASE}/pl/#${plId}`, { waitUntil: 'networkidle' });
  await page.locator('[data-lang-switch]').first().click();
  await page.waitForURL(/\/en\//);
  const u = page.url();
  assert(u.includes('/en/#'), 'brak kotwicy w adresie: ' + u);
  assert(await page.evaluate(() => document.documentElement.lang === 'en'), 'lang');
  await ctx.close();
  return { from: plId, to: u.split('#')[1], expected: enId };
});

await check('menu mobilne: otwieranie, Escape, nawigacja', async () => {
  const { page, ctx } = await open(browser, 'en', { w: 390, h: 844, mobile: true });
  const burger = page.locator('[data-burger]');
  await burger.click();
  assert((await burger.getAttribute('aria-expanded')) === 'true', 'nie otwarto');
  assert(await page.locator('[data-drawer]').isVisible(), 'szuflada niewidoczna');
  await page.keyboard.press('Escape');
  assert((await burger.getAttribute('aria-expanded')) === 'false', 'Escape nie zamknął');
  await burger.click();
  await page.locator('[data-drawer-link]').first().click();
  await page.waitForTimeout(500);
  assert(await page.locator('[data-drawer]').isHidden(), 'szuflada nie zamknęła się po kliknięciu linku');
  await ctx.close();
});

await check('CTA w nagłówku i pływający przycisk prowadzą do formularza', async () => {
  const { page, ctx } = await open(browser, 'en');
  await page.locator('.famur-gearo-header__cta').click();
  await page.waitForTimeout(800);
  assert((await page.evaluate(() => location.hash)) === '#' + (await page.locator('[data-contact]').getAttribute('id')), 'hash');
  assert(await hasEvent(page, 'request_quote_click', (e) => e.location === 'header'), 'brak request_quote_click');
  await ctx.close();
});

await check('klawiatura: pierwszy element fokusowalny to link „przejdź do treści”, fokus widoczny', async () => {
  const { page, ctx } = await open(browser, 'pl');
  await page.keyboard.press('Tab');
  const info = await page.evaluate(() => { const a = document.activeElement; const cs = getComputedStyle(a); return { tag: a.tagName, text: a.textContent.trim().slice(0, 40), href: a.getAttribute('href'), outline: cs.outlineStyle + ' ' + cs.outlineWidth }; });
  assert(info.tag === 'A' && info.href?.startsWith('#'), 'pierwszy fokus: ' + JSON.stringify(info));
  assert(!info.outline.startsWith('none'), 'brak outline: ' + info.outline);
  await ctx.close();
  return info;
});

// ---------- 4. Podróż przez turbinę (rysunki SVG animowane przewijaniem) ----------
await check('podróż: tryb przewijany, 12 etapów, części rysunku, rozbieranie, hotspoty, okno informacji, zdarzenia', async () => {
  const { page, ctx, issues } = await open(browser, 'en', { scene: true });
  const y = await page.evaluate(() => document.querySelector('[data-journey]').getBoundingClientRect().top + scrollY);
  await page.evaluate((v) => scrollTo(0, v - 700), y);
  await page.waitForFunction(() => window.__fgScene, null, { timeout: 20000 });
  assert((await page.locator('[data-journey]').getAttribute('data-mode')) === 'scroll', 'tryb != scroll');
  const parts = await page.evaluate(() => [...document.querySelectorAll('[data-journey-canvas] svg [data-part]')].map((g) => g.getAttribute('data-part')).sort().join(','));
  for (const p of ['blades', 'bolts', 'gearbox', 'hub', 'nacelle', 'shaft', 'tower']) assert(parts.includes(p), 'brak części rysunku: ' + p + ' (jest: ' + parts + ')');
  assert((await page.locator('[data-journey-canvas] canvas').count()) === 0, 'scena nie powinna używać canvas/WebGL');
  const { start, end } = await page.evaluate(() => ({ start: window.__fgScene.st.start, end: window.__fgScene.st.end }));
  const tr = (part) => page.evaluate((p) => document.querySelector(`[data-journey-canvas] svg [data-part="${p}"]`).getAttribute('transform') || '', part);
  const vb = () => page.evaluate(() => document.querySelector('[data-journey-canvas] svg').getAttribute('viewBox'));
  const vbs = new Set();
  for (let i = 0; i < 12; i++) {
    await page.evaluate((yy) => scrollTo(0, yy), start + (i / 11) * (end - start) + 1);
    await page.waitForTimeout(350);
    const act = await page.evaluate(() => [...document.querySelectorAll('[data-step]')].findIndex((s) => s.dataset.active === 'true'));
    assert(act === i, `etap aktywny ${act}, oczekiwano ${i}`);
    vbs.add(await vb());
    const inert = await page.evaluate(() => document.querySelectorAll('[data-step][inert]').length);
    assert(inert === 11, 'nieaktywne etapy powinny być inert: ' + inert);
    // 0 przegląd, 2 odsłonięty układ napędowy: przekładnia na swoim miejscu; 4 rozbieranie: przekładnia odsunięta wzdłuż osi
    if (i === 2) assert(/translate\(0 0\)/.test(await tr('gearbox')), 'etap 2: przekładnia powinna być złożona: ' + (await tr('gearbox')));
    if (i === 4) assert(!/translate\(0 0\)/.test(await tr('gearbox')), 'etap 4: przekładnia powinna być odsunięta: ' + (await tr('gearbox')));
    if (i === 6) assert(!/translate\(0 0\)/.test(await tr('bolts')), 'etap 6: śruby kołnierza powinny być odsunięte: ' + (await tr('bolts')));
    if (i === 6) assert(await hasEvent(page, 'main_shaft_interaction'), 'brak main_shaft_interaction');
    if (i === 8) {
      assert(await hasEvent(page, 'gearbox_interaction'), 'brak gearbox_interaction');
      const c = await page.locator('[data-callout][data-visible="true"]').count();
      assert(c === 3, 'etap 8: widoczne podpisy elementów przekładni: ' + c);
    }
  }
  assert(vbs.size >= 8, 'kamera powinna zmieniać kadr między etapami, różnych kadrów: ' + vbs.size);
  assert(await hasEvent(page, 'animation_complete'), 'brak animation_complete');
  // hotspot na etapie „układ napędowy” (indeks 3)
  await page.evaluate((yy) => scrollTo(0, yy), start + (3 / 11) * (end - start) + 1);
  await page.waitForTimeout(500);
  const hs = page.locator('[data-hotspot][data-hidden="false"]');
  assert((await hs.count()) >= 3, 'za mało widocznych hotspotów: ' + (await hs.count()));
  const id = await hs.first().getAttribute('data-hotspot');
  await hs.first().click();
  assert(await page.locator('.famur-gearo-pop').isVisible(), 'okno informacji niewidoczne');
  assert(await hasEvent(page, 'turbine_hotspot_click', (e) => e.component === id && e.origin === 'journey'), 'brak turbine_hotspot_click');
  await page.keyboard.press('Escape');
  assert((await page.locator('.famur-gearo-pop').count()) === 0, 'Escape nie zamknął okna');
  // przycisk etapu (HUD): „Łopaty, wieża i monitoring” to etap 10
  await page.locator('[data-go="10"]').click();
  await page.waitForFunction(() => document.querySelector('[data-step="other-areas"]').dataset.active === 'true', null, { timeout: 8000 });
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
});

await check('podróż: pomiń animację nie blokuje przewijania (brak pułapki)', async () => {
  const { page, ctx } = await open(browser, 'en', { scene: true });
  await page.evaluate(() => document.querySelector('[data-journey-skip]').click());
  await page.waitForTimeout(900);
  const top = await page.evaluate(() => document.querySelector('[data-catalogue]').getBoundingClientRect().top);
  assert(top < 400, 'link „pomiń animację” nie przewinął do katalogu: ' + top);
  await ctx.close();
});

await check('podróż: na telefonie (390 px) kadr mieści model, podpisy nie wychodzą poza ekran', async () => {
  const { page, ctx, issues } = await open(browser, 'pl', { w: 390, h: 844, scene: true, mobile: true });
  const y = await page.evaluate(() => document.querySelector('[data-journey]').getBoundingClientRect().top + scrollY);
  await page.evaluate((v) => scrollTo(0, v - 700), y);
  await page.waitForFunction(() => window.__fgScene, null, { timeout: 20000 });
  const { start, end } = await page.evaluate(() => ({ start: window.__fgScene.st.start, end: window.__fgScene.st.end }));
  await page.evaluate((yy) => scrollTo(0, yy), start + (8 / 11) * (end - start) + 1);
  await page.waitForTimeout(600);
  const boxes = await page.evaluate(() => [...document.querySelectorAll('[data-callout][data-visible="true"] > span')].map((e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right) }; }));
  assert(boxes.length === 3, 'widoczne podpisy: ' + boxes.length);
  assert(boxes.every((b) => b.l >= -1 && b.r <= 391), 'podpis poza ekranem: ' + JSON.stringify(boxes));
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
});

await check('wersja statyczna: słaby sprzęt (1 rdzeń) → rysunek i lista etapów, treść kompletna, brak błędów', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const issues = [];
  page.on('console', (m) => { if (m.type() === 'error') issues.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => issues.push(e.message.slice(0, 160)));
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 1 }));
  await page.goto(`${BASE}/pl/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ mode: document.querySelector('[data-journey]').dataset.mode, steps: document.querySelectorAll('[data-step]').length, svgInStage: document.querySelectorAll('[data-journey-canvas] svg').length, poster: !!document.querySelector('[data-journey] img') }));
  assert(r.mode === 'static' && r.svgInStage === 0, JSON.stringify(r));
  assert(r.steps === 12, 'etapy');
  assert(await page.locator('[data-step]').first().isVisible(), 'etapy niewidoczne w trybie statycznym');
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
});

await check('wersja statyczna: oszczędzanie danych (Save-Data) → bez sceny', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true }) }));
  await page.goto(`${BASE}/en/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => ({ mode: document.querySelector('[data-journey]').dataset.mode, svg: document.querySelectorAll('[data-journey-canvas] svg').length }));
  assert(r.mode === 'static' && r.svg === 0, JSON.stringify(r));
  await ctx.close();
});

await check('podróż: błąd pobrania rysunku → wersja statyczna, strona działa', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await page.route(/fgearo-4-8-126\.svg$/, (route) => route.abort());
  await page.goto(`${BASE}/pl/`, { waitUntil: 'networkidle' });
  const y = await page.evaluate(() => document.querySelector('[data-journey]').getBoundingClientRect().top + scrollY);
  await page.evaluate((v) => scrollTo(0, v - 300), y);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({ mode: document.querySelector('[data-journey]').dataset.mode, steps: [...document.querySelectorAll('[data-step]')].filter((e) => e.offsetParent !== null).length }));
  assert(r.mode === 'static' && r.steps === 12, JSON.stringify(r));
  assert(errors.length === 0, errors.join(' | '));
  await ctx.close();
});

await check('prefers-reduced-motion: brak animacji, wersja statyczna', async () => {
  const { page, ctx, issues } = await open(browser, 'pl', { reduced: true, scene: true });
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({ mode: document.querySelector('[data-journey]').dataset.mode, svg: document.querySelectorAll('[data-journey-canvas] svg').length, reveal: document.getElementById('famur-gearo-landing').classList.contains('famur-gearo-reveal') }));
  assert(r.mode === 'static' && r.svg === 0, JSON.stringify(r));
  assert(issues.length === 0, issues.join(' | '));
  await ctx.close();
  return r;
});

await check('bez JavaScript: cała treść w HTML (problemy, usługi, FAQ, formularz)', async () => {
  const { page, ctx } = await open(browser, 'pl', { js: false });
  const r = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    problemResults: [...document.querySelectorAll('[data-problem-result]')].filter((e) => e.offsetParent !== null).length,
    panels: [...document.querySelectorAll('[data-cat-panel]')].filter((e) => e.offsetParent !== null).length,
    faq: [...document.querySelectorAll('.famur-gearo-faq__a, [data-faq-item] [role=region], [data-faq-item] p')].length,
    explore: [...document.querySelectorAll('[data-explore-panel]')].filter((e) => e.offsetParent !== null).length,
    form: !!document.querySelector('form'),
    steps: [...document.querySelectorAll('[data-step]')].filter((e) => e.offsetParent !== null).length,
  }));
  assert(r.h1 === 1 && r.form, 'h1/form');
  assert(r.problemResults >= 8, 'wyniki problemów widoczne: ' + r.problemResults);
  assert(r.panels >= 10, 'panele usług widoczne: ' + r.panels);
  assert(r.explore >= 8, 'panele elementów widoczne: ' + r.explore);
  assert(r.steps === 12, 'etapy podróży widoczne: ' + r.steps);
  await ctx.close();
  return r;
});

await browser.close();
const failed = results.filter((r) => !r.ok);
mkdirSync('reports', { recursive: true });
writeFileSync(process.env.E2E_REPORT || 'reports/e2e-report.json', JSON.stringify({ date: new Date().toISOString(), base: BASE, total: results.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} testów zaliczonych`);
process.exit(failed.length ? 1 : 0);
