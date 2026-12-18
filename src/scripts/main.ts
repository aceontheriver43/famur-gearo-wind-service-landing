import { initClickTracking, initScrollDepth, setAnalyticsLang } from './analytics';
import { initAnchors, initMenu, initProgress, initActiveNav, initFloating, initReveal, initLangSwitch } from './ui';
import { initProblem } from './problem';
import { initCatalogue } from './catalogue';
import { initPlatforms, initCases, initFaq } from './lists';
import { initForm } from './form';
import { initCta } from './cta';
import { initExplore } from './explore';

const root = document.getElementById('famur-gearo-landing');
if (root) {
  setAnalyticsLang(root.dataset.lang || 'pl');
  root.classList.add('famur-gearo-js');
  initClickTracking(root);
  initScrollDepth();
  initCta(root);
  initForm(root);
  initAnchors(root);
  initMenu(root);
  initProgress(root);
  initActiveNav(root);
  initFloating(root);
  initLangSwitch(root);
  initProblem(root);
  initCatalogue(root);
  initPlatforms(root);
  initCases(root);
  initFaq(root);
  initExplore(root);
  initReveal(root);
  // Podróż przez turbinę (3D) ładowana osobno i leniwie: nie blokuje treści ani przewijania.
  const journey = root.querySelector('[data-journey]');
  const hero = root.querySelector('[data-hero-stage]');
  if (journey || hero) {
    const load = () => import('./journey').then((m) => m.initJourney(root)).catch((err) => console.warn('[famur-gearo] 3D niedostępne', err));
    const idle = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: { timeout: number }) => void);
    if (idle) idle(load, { timeout: 2500 }); else window.setTimeout(load, 1200);
  }
}
