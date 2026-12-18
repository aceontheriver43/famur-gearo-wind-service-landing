// Podróż przez turbinę: rysunki techniczne (SVG) animowane przewijaniem. Moduł ładowany leniwie; cała treść strony działa bez niego (tryb statyczny).
// Tryb przewijany włączamy tylko, gdy: JS działa, użytkownik nie ogranicza ruchu i nie oszczędza danych, a sprzęt nie jest bardzo słaby.
import { track } from './analytics';
import { selectExplore } from './explore';
import type { SvgScene } from './scene/svg-scene';

type Net = { saveData?: boolean };
const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = () => Boolean(((navigator as unknown as { connection?: Net }).connection || {}).saveData);
const weakDevice = () => {
  const n = navigator as Navigator & { deviceMemory?: number };
  return (typeof n.hardwareConcurrency === 'number' && n.hardwareConcurrency < 2) || (typeof n.deviceMemory === 'number' && n.deviceMemory < 1);
};

export async function initJourney(root: HTMLElement) {
  if (prefersReduced() || saveData() || weakDevice()) return; // zostaje wersja statyczna: rysunek i lista etapów
  const journey = root.querySelector<HTMLElement>('[data-journey]');
  if (!journey) return;
  const start = () => initJourneyScroll(root, journey).catch((e) => { console.warn('[famur-gearo] podróż przez turbinę', e); journey.dataset.mode = 'static'; });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => { if (entries.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '150% 0px' });
    io.observe(journey);
  } else start();
}

async function initJourneyScroll(root: HTMLElement, journey: HTMLElement) {
  const stage = journey.querySelector<HTMLElement>('[data-journey-stage]')!;
  const track$ = journey.querySelector<HTMLElement>('[data-journey-track]')!;
  const holder = journey.querySelector<HTMLElement>('[data-journey-canvas]')!;
  const steps = Array.from(journey.querySelectorAll<HTMLElement>('[data-step]'));
  const dots = Array.from(journey.querySelectorAll<HTMLButtonElement>('[data-go]'));
  const hotspots = Array.from(journey.querySelectorAll<HTMLButtonElement>('[data-hotspot]'));
  const callouts = Array.from(journey.querySelectorAll<HTMLElement>('[data-callout]'));
  const total = steps.length;

  const src = journey.dataset.artSrc;
  if (!src) throw new Error('brak adresu rysunku (data-art-src)');
  const [{ gsap }, { ScrollTrigger }, { SvgScene }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('./scene/svg-scene')]);
  gsap.registerPlugin(ScrollTrigger);

  // Rysunek ładujemy przed przełączeniem układu, więc przy błędzie strona zostaje w trybie statycznym bez skoku przewijania.
  const scene: SvgScene = await SvgScene.load(holder, src);
  // Przełączenie układu na tryb przewijany. Gdy wysokość sekcji się zmienia nad aktualnym widokiem, kompensujemy przewinięcie (Safari nie ma scroll anchoring).
  const before = journey.getBoundingClientRect();
  journey.dataset.mode = 'scroll';
  scene.resize();
  const after = journey.getBoundingClientRect();
  if (before.bottom < 0 && !('overflowAnchor' in document.documentElement.style)) window.scrollBy(0, after.height - before.height);

  // Kolejność dostępności: nieaktywne etapy nie przyjmują fokusu
  const setActiveStep = (i: number) => {
    steps.forEach((s, k) => { const on = k === i; s.dataset.active = on ? 'true' : 'false'; if (on) s.removeAttribute('inert'); else s.setAttribute('inert', ''); });
    dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
  };
  setActiveStep(0);

  // Okno informacji przy hotspocie (buduje się z panelu eksploratora, więc tekst jest jeden)
  const overlay = stage.querySelector<HTMLElement>('.famur-gearo-journey__overlay > .famur-gearo-container')!;
  let pop: HTMLElement | null = null;
  let popFor: string | null = null;
  const closePop = (restoreFocus = false) => {
    if (!pop) return;
    const id = popFor;
    pop.remove(); pop = null; popFor = null;
    hotspots.forEach((h) => h.setAttribute('aria-pressed', 'false'));
    scene.select(null);
    if (restoreFocus && id) journey.querySelector<HTMLElement>(`[data-hotspot="${id}"]`)?.focus();
  };
  const openPop = (id: string) => {
    const panel = root.querySelector<HTMLElement>(`[data-explore-panel="${id}"]`);
    if (!panel) return;
    closePop();
    pop = document.createElement('div');
    pop.className = 'famur-gearo-pop';
    pop.setAttribute('role', 'region');
    pop.setAttribute('aria-label', panel.querySelector('h3')?.textContent || '');
    const h = document.createElement('h3'); h.textContent = panel.querySelector('h3')?.textContent || '';
    const p = document.createElement('p'); p.textContent = panel.querySelector('p')?.textContent || '';
    const cta = panel.querySelector<HTMLAnchorElement>('a.famur-gearo-btn')?.cloneNode(true) as HTMLAnchorElement | undefined;
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'famur-gearo-pop__close';
    close.setAttribute('aria-label', root.dataset.lang === 'en' ? 'Close' : 'Zamknij'); close.textContent = '×';
    close.addEventListener('click', () => closePop(true));
    pop.append(close, h, p);
    if (cta) pop.append(cta);
    overlay.appendChild(pop);
    popFor = id;
    hotspots.forEach((x) => x.setAttribute('aria-pressed', x.dataset.hotspot === id ? 'true' : 'false'));
    const g = scene.groupFor(id); if (g) scene.select(g);
    selectExplore(root, id, { silent: true });
  };

  hotspots.forEach((hs) => hs.addEventListener('click', () => {
    const id = hs.dataset.hotspot!;
    if (popFor === id) { closePop(); return; }
    openPop(id);
    track('turbine_hotspot_click', { component: id, origin: 'journey' });
    if (id === 'gearbox') track('gearbox_interaction', { action: 'hotspot' });
    if (id === 'main-shaft' || id === 'main-bearing') track('main_shaft_interaction', { action: 'hotspot' });
  }));
  journey.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop) closePop(true); });

  // Zdarzenia analityczne związane z etapami (raz na wczytanie strony)
  const fired = new Set<string>();
  const once = (k: string, fn: () => void) => { if (!fired.has(k)) { fired.add(k); fn(); } };
  scene.onIndex = (i) => {
    setActiveStep(i);
    closePop();
    const id = steps[i]?.dataset.step;
    if (id === 'gearbox-service') once('gb', () => track('gearbox_interaction', { action: 'exploded_view' }));
    if (id === 'main-shaft-exploded') once('sh', () => track('main_shaft_interaction', { action: 'exploded_view' }));
    if (i === total - 1) once('done', () => track('animation_complete', { steps: total }));
  };

  // Hotspoty: pozycja z rzutowania punktów zakotwiczenia na model
  scene.onFrame = (s) => {
    for (const hs of hotspots) {
      const id = hs.dataset.hotspot!;
      const pr = s.project(id);
      const show = s.hotspotShown(id) && pr.visible;
      hs.style.left = '0'; hs.style.top = '0';
      hs.style.transform = `translate(${pr.x.toFixed(1)}px, ${pr.y.toFixed(1)}px)`;
      const hidden = hs.dataset.hidden === 'true';
      if (show === hidden) {
        hs.dataset.hidden = show ? 'false' : 'true';
        if (show) { hs.removeAttribute('tabindex'); hs.removeAttribute('aria-hidden'); } else { hs.setAttribute('tabindex', '-1'); hs.setAttribute('aria-hidden', 'true'); }
      }
    }
  };
  const frameCallouts = (s: SvgScene) => {
    for (const el of callouts) {
      const id = el.dataset.callout!;
      const pr = s.project(id);
      const show = s.calloutShown(id) && pr.visible;
      el.style.transform = `translate(${pr.x.toFixed(1)}px, ${pr.y.toFixed(1)}px)`;
      el.dataset.visible = show ? 'true' : 'false';
      const w = (el.parentElement?.clientWidth || window.innerWidth);
      el.dataset.side = pr.x > w * 0.58 ? 'left' : 'right';
    }
  };
  const frameHotspots = scene.onFrame;
  scene.onFrame = (s) => { frameHotspots?.(s); frameCallouts(s); };
  hotspots.forEach((hs) => { hs.dataset.hidden = 'true'; hs.setAttribute('tabindex', '-1'); hs.setAttribute('aria-hidden', 'true'); });

  // ScrollTrigger: pozycja przewijania → postęp sceny (stage jest sticky; natywne przewijanie nie jest blokowane)
  const headerH = () => parseFloat(getComputedStyle(root).getPropertyValue('--famur-gearo-header-h')) || 72;
  const st = ScrollTrigger.create({
    trigger: track$,
    start: () => `top top+=${headerH()}`,
    end: 'bottom bottom',
    onUpdate: (self) => scene.setTarget(self.progress),
    onToggle: (self) => root.classList.toggle('famur-gearo-in-journey', self.isActive),
    onRefresh: (self) => scene.setTarget(self.progress),
  });
  scene.jump(st.progress);

  // Przyciski etapów: przewinięcie do odpowiedniego miejsca ścieżki
  dots.forEach((d) => d.addEventListener('click', () => {
    const i = Number(d.dataset.go);
    const y = st.start + (i / (total - 1)) * (st.end - st.start);
    window.scrollTo({ top: y, behavior: 'smooth' });
  }));

  // Zmiana preferencji ruchu w trakcie: wracamy do wersji statycznej
  const fallback = () => {
    st.kill(); root.classList.remove('famur-gearo-in-journey'); closePop(); scene.dispose();
    journey.dataset.mode = 'static';
    steps.forEach((s) => { s.removeAttribute('inert'); s.dataset.active = 'false'; });
    ScrollTrigger.refresh();
  };
  scene.onLost = fallback;
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) fallback(); });

  (window as unknown as Record<string, unknown>).__fgScene = { scene, st, jump: (p: number) => { scene.jump(p); return scene.index; } };
  ScrollTrigger.refresh();
}
