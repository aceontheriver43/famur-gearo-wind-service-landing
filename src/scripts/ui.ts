// Nawigacja, pasek postępu, przycisk pływający, odsłanianie sekcji, przełącznik języka, kotwice.
import { track } from './analytics';

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initAnchors(root: HTMLElement) {
  root.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href')!.slice(1));
    if (!id) return;
    const target = id === 'top' ? root : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    // „Pomiń animację” ma przenosić od razu: płynne przewijanie przez kilka tysięcy pikseli ścieżki 3D byłoby męczące
    const instant = reduceMotion() || a.hasAttribute('data-journey-skip');
    target.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', `#${id}`);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    window.setTimeout(() => (target as HTMLElement).focus({ preventScroll: true }), instant ? 0 : 450);
  });
}

export function initMenu(root: HTMLElement) {
  const burger = root.querySelector<HTMLButtonElement>('[data-burger]');
  const drawer = root.querySelector<HTMLElement>('[data-drawer]');
  if (!burger || !drawer) return;
  const set = (open: boolean) => {
    burger.setAttribute('aria-expanded', String(open));
    drawer.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
  drawer.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-drawer-link]')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !drawer.hidden) { set(false); burger.focus(); } });
  window.matchMedia('(min-width: 1040px)').addEventListener('change', (m) => { if (m.matches) set(false); });
}

export function initProgress(root: HTMLElement) {
  const bar = root.querySelector<HTMLElement>('[data-progress]');
  if (!bar) return;
  const fill = bar.firstElementChild as HTMLElement;
  let ticking = false;
  const update = () => {
    ticking = false;
    const h = document.documentElement;
    const max = h.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    fill.style.setProperty('--famur-gearo-p', p.toFixed(4));
    bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/** Podświetlanie bieżącej sekcji w menu. */
export function initActiveNav(root: HTMLElement) {
  const links = [...root.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
  const map = new Map<string, HTMLAnchorElement>(links.map((l) => [l.dataset.nav!, l]));
  const groups: Record<string, string[]> = {};
  // Sekcje pośrednie (historie, katalog) przypisujemy do najbliższej pozycji menu.
  const sections = [...root.querySelectorAll<HTMLElement>('main > section[id]')];
  const navIds = links.map((l) => l.dataset.nav!);
  let current = '';
  const owner = (id: string): string => {
    if (map.has(id)) return id;
    const idx = sections.findIndex((s) => s.id === id);
    for (let i = idx; i >= 0; i--) if (map.has(sections[i].id)) return sections[i].id;
    return '';
  };
  void groups; void navIds;
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const id = owner((en.target as HTMLElement).id);
      if (id === current) continue;
      current = id;
      links.forEach((l) => (l.dataset.nav === id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}

/** Przycisk pływający (desktop) i pasek dolny (mobile): po pierwszym ekranie, ukryte przy formularzu. */
export function initFloating(root: HTMLElement) {
  const float = root.querySelector<HTMLElement>('[data-float]');
  const bar = root.querySelector<HTMLElement>('[data-bar]');
  const hero = root.querySelector<HTMLElement>('#top');
  const contact = root.querySelector<HTMLElement>('[data-contact]');
  if (!hero || !contact) return;
  let heroGone = false, contactIn = false;
  const apply = () => {
    const show = heroGone && !contactIn;
    for (const el of [float, bar]) {
      if (!el) continue;
      el.dataset.visible = String(show);
      el.querySelectorAll<HTMLElement>('a').forEach((a) => (a.tabIndex = show ? 0 : -1));
    }
  };
  new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; apply(); }, { threshold: 0, rootMargin: '-120px 0px 0px 0px' }).observe(hero);
  new IntersectionObserver(([e]) => { contactIn = e.isIntersecting; apply(); }, { threshold: 0.12 }).observe(contact);
}

export function initReveal(root: HTMLElement) {
  const els = [...root.querySelectorAll<HTMLElement>('[data-reveal]')];
  if (!els.length || !('IntersectionObserver' in window) || reduceMotion()) return;
  const vh = window.innerHeight;
  for (const el of els) { const r = el.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) el.classList.add('is-in'); }
  root.classList.add('famur-gearo-reveal');
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { (en.target as HTMLElement).classList.add('is-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.filter((el) => !el.classList.contains('is-in')).forEach((el) => io.observe(el));
}

/** Przełącznik języka: prowadzi do odpowiadającej sekcji w drugiej wersji. */
export function initLangSwitch(root: HTMLElement) {
  const link = root.querySelector<HTMLAnchorElement>('[data-lang-switch]');
  if (!link) return;
  const map: Record<string, string> = JSON.parse(link.dataset.sections || '{}');
  const base = link.getAttribute('href')!.split('#')[0];
  const refresh = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const mapped = map[id] ?? (id.startsWith('svc-') ? id : '');
    link.setAttribute('href', mapped ? `${base}#${mapped}` : base);
  };
  refresh();
  window.addEventListener('hashchange', refresh);
  // Przewijanie zmienia sekcję bez zmiany adresu, więc przy kliknięciu liczymy sekcję z widoku.
  link.addEventListener('click', () => {
    const sections = [...root.querySelectorAll<HTMLElement>('main > section[id]')];
    const mid = window.innerHeight * 0.4;
    const cur = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (cur && map[cur.id]) link.setAttribute('href', `${base}#${map[cur.id]}`);
    track('language_switch', { from: root.dataset.lang || '', to: link.hreflang });
  });
}
