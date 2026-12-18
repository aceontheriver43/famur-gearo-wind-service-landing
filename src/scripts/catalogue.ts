import { track } from './analytics';

export function initCatalogue(root: HTMLElement) {
  const sec = root.querySelector<HTMLElement>('[data-catalogue]');
  if (!sec) return;
  const panels = [...sec.querySelectorAll<HTMLElement>('[data-cat-panel]')];
  const tabs = [...sec.querySelectorAll<HTMLButtonElement>('[data-cat-tab]')];
  const accs = [...sec.querySelectorAll<HTMLButtonElement>('[data-cat-acc]')];
  const desktop = window.matchMedia('(min-width: 960px)');

  const open = (id: string | null, source = '') => {
    panels.forEach((p) => {
      const on = p.dataset.catPanel === id;
      p.dataset.open = String(on);
    });
    accs.forEach((a) => a.setAttribute('aria-expanded', String(a.dataset.catAcc === id)));
    tabs.forEach((t) => (t.dataset.catTab === id ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    if (id && source) track('service_selected', { service_id: id, origin: source });
  };

  tabs.forEach((t) => t.addEventListener('click', () => open(t.dataset.catTab!, 'catalogue_list')));
  accs.forEach((a) => a.addEventListener('click', () => {
    const id = a.dataset.catAcc!;
    const isOpen = a.getAttribute('aria-expanded') === 'true';
    open(isOpen ? null : id, isOpen ? '' : 'catalogue_accordion');
  }));

  // Linki z innych sekcji (np. "Zobacz zakres") otwierają właściwą usługę, a potem przewijają do katalogu.
  root.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-service-link]');
    if (!a) return;
    const id = a.dataset.serviceLink!;
    if (!panels.some((p) => p.dataset.catPanel === id)) return;
    open(id);
    if (!desktop.matches) {
      // na mobile przewijamy do panelu, na desktopie do początku katalogu (lista po lewej, treść po prawej)
      return;
    }
  }, true);

  const fromHash = () => {
    const m = /^#svc-(.+)$/.exec(location.hash);
    if (m && panels.some((p) => p.dataset.catPanel === m[1])) open(m[1]);
  };
  const init = () => {
    if (desktop.matches) { if (!panels.some((p) => p.dataset.open === 'true')) open(panels[0].dataset.catPanel!); }
    else if (!location.hash.startsWith('#svc-')) open(null);
  };
  init();
  fromHash();
  desktop.addEventListener('change', init);
  window.addEventListener('hashchange', fromHash);
}
