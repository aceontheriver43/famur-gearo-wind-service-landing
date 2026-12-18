// Warstwa danych zgodna z GTM/GA4. Bez danych osobowych w parametrach.
// Bez ustawionego PUBLIC_GTM_ID zdarzenia trafiają tylko do window.dataLayer (nic nie jest wysyłane na zewnątrz).
type Params = Record<string, string | number | boolean>;
declare global { interface Window { dataLayer: Record<string, unknown>[]; } }

let pageLang = 'pl';
export function setAnalyticsLang(lang: string) { pageLang = lang; }

// Odrzucamy parametry o nazwach sugerujących dane osobowe (dopasowanie całych członów nazwy, żeby np. „context” nie był blokowany przez „text”)
const BLOCKED = /(^|_)(e?mail|phone|tel|name|company|message|text|address)(_|$)/i;

export function track(event: string, params: Params = {}) {
  window.dataLayer = window.dataLayer || [];
  const safe: Params = {};
  for (const [k, v] of Object.entries(params)) {
    if (BLOCKED.test(k)) continue; // zabezpieczenie przed przypadkowym wysłaniem danych osobowych
    safe[k] = v;
  }
  window.dataLayer.push({ event, page_language: pageLang, ...safe });
}

const toSnake = (s: string) => s.replace(/([A-Z])/g, '_$1').toLowerCase();

/** Delegowane kliknięcia w elementy z data-track="nazwa_zdarzenia" i data-track-*="parametr". */
export function initClickTracking(root: HTMLElement) {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-track]');
    if (!el) return;
    const params: Params = {};
    for (const [k, v] of Object.entries(el.dataset)) {
      if (k.startsWith('track') && k !== 'track' && v) params[toSnake(k.slice(5)).replace(/^_/, '')] = v;
    }
    track(el.dataset.track!, params);
  });
}

/** scroll_depth: 25, 50, 75, 90 procent długości strony. */
export function initScrollDepth() {
  const marks = [25, 50, 75, 90];
  const sent = new Set<number>();
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const pct = (window.scrollY / max) * 100;
    for (const m of marks) if (pct >= m && !sent.has(m)) { sent.add(m); track('scroll_depth', { percent: m }); }
    if (sent.size === marks.length) window.removeEventListener('scroll', onScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}
