// Moduł 3D ładowany leniwie. Cała treść strony działa bez niego (tryb statyczny).
// Tryb 3D włączamy tylko, gdy: JS działa, WebGL jest dostępny (bez renderowania programowego), użytkownik nie ogranicza ruchu i nie oszczędza danych.
import { track } from './analytics';
import { selectExplore } from './explore';
import type { TurbineScene } from './scene/scene';

type Net = { saveData?: boolean };
const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = () => Boolean(((navigator as unknown as { connection?: Net }).connection || {}).saveData);

export async function initJourney(root: HTMLElement) {
  if (prefersReduced() || saveData()) return; // zostaje wersja statyczna: plakat SVG i lista etapów
  const sceneMod = await import('./scene/scene');
  if (!sceneMod.webglAvailable()) return;

  const hero = root.querySelector<HTMLElement>('[data-hero-stage]');
  if (hero) initHero(hero, sceneMod).catch((e) => console.warn('[famur-gearo] hero 3D', e));

  const journey = root.querySelector<HTMLElement>('[data-journey]');
  if (journey) {
    const start = () => initJourneyScroll(root, journey, sceneMod).catch((e) => { console.warn('[famur-gearo] podróż 3D', e); journey.dataset.mode = 'static'; });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => { if (entries.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '150% 0px' });
      io.observe(journey);
    } else start();
  }
}

async function initHero(stage: HTMLElement, mod: typeof import('./scene/scene')) {
  const holder = stage.querySelector<HTMLElement>('[data-hero-canvas]');
  if (!holder) return;
  const scene = new mod.TurbineScene(holder, 'hero');
  scene.onLost = () => { stage.dataset.ready = 'false'; scene.dispose(); };
  scene.draw();
  stage.dataset.ready = 'true';
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => { if (e[0].isIntersecting) scene.startIdle(); else scene.stopIdle(); }, { threshold: 0.05 }).observe(stage);
  } else scene.startIdle();
  (window as unknown as Record<string, unknown>).__fgHero = scene;
}

async function initJourneyScroll(root: HTMLElement, journey: HTMLElement, mod: typeof import('./scene/scene')) {
  const stage = journey.querySelector<HTMLElement>('[data-journey-stage]')!;
  const track$ = journey.querySelector<HTMLElement>('[data-journey-track]')!;
  const holder = journey.querySelector<HTMLElement>('[data-journey-canvas]')!;
  const steps = Array.from(journey.querySelectorAll<HTMLElement>('[data-step]'));
  const dots = Array.from(journey.querySelectorAll<HTMLButtonElement>('[data-go]'));
  const hotspots = Array.from(journey.querySelectorAll<HTMLButtonElement>('[data-hotspot]'));
  const total = steps.length;

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);

  // Przełączenie układu na tryb przewijany. Gdy wysokość sekcji się zmienia nad aktualnym widokiem, kompensujemy przewinięcie (Safari nie ma scroll anchoring).
  const before = journey.getBoundingClientRect();
  journey.dataset.mode = '3d';
  holder.style.visibility = 'hidden';
  let scene: TurbineScene;
  try {
    scene = new mod.TurbineScene(holder, 'journey');
  } catch (e) {
    journey.dataset.mode = 'static';
    throw e;
  }
  holder.style.visibility = '';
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
    track('turbine_hotspot_click', { component: id, origin: '3d' });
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
    if (id === 'gearbox-exploded') once('gb', () => track('gearbox_interaction', { action: 'exploded_view' }));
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

  // Utrata kontekstu WebGL lub zmiana preferencji ruchu: wracamy do wersji statycznej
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
