import { track } from './analytics';

/** Zakładki „Wybierz element turbiny”: działają bez 3D; scena 3D korzysta z tej samej logiki. */
export function selectExplore(root: HTMLElement, id: string, opts: { silent?: boolean; origin?: string } = {}) {
  const tabs = root.querySelectorAll<HTMLElement>('[data-explore-tab]');
  const panels = root.querySelectorAll<HTMLElement>('[data-explore-panel]');
  let found = false;
  tabs.forEach((t) => { const on = t.dataset.exploreTab === id; if (on) found = true; t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  panels.forEach((p) => { p.hidden = p.dataset.explorePanel !== id; });
  if (found && !opts.silent) track('turbine_hotspot_click', { component: id, origin: opts.origin || 'list' });
  window.dispatchEvent(new CustomEvent('famur-gearo:explore', { detail: { id } }));
}

export function initExplore(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('[data-explore-tab]').forEach((tab) => {
    tab.addEventListener('click', () => selectExplore(root, tab.dataset.exploreTab!, { origin: 'list' }));
  });
}
