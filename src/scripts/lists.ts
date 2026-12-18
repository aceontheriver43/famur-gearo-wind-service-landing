import { track } from './analytics';

/** Platformy turbin: wyszukiwarka i filtry. Bez JS widać pełną listę. */
export function initPlatforms(root: HTMLElement) {
  const sec = root.querySelector<HTMLElement>('[data-platforms]');
  if (!sec) return;
  const tools = sec.querySelector<HTMLElement>('[data-plat-tools]')!;
  tools.hidden = false;
  const items = [...sec.querySelectorAll<HTMLElement>('[data-plat-item]')];
  const search = sec.querySelector<HTMLInputElement>('[data-plat-search]')!;
  const chips = [...sec.querySelectorAll<HTMLButtonElement>('[data-plat-tag]')];
  const count = sec.querySelector<HTMLElement>('[data-plat-count]')!;
  const empty = sec.querySelector<HTMLElement>('[data-plat-empty]')!;
  let tag = '';
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const apply = () => {
    const q = norm(search.value);
    let n = 0;
    for (const it of items) {
      const okQ = !q || norm(it.dataset.search || '').includes(q) || norm(it.dataset.search || '').replace(/ /g, '').includes(q.replace(/ /g, ''));
      const okT = !tag || (it.dataset.tags || '').split(' ').includes(tag);
      const show = okQ && okT;
      it.hidden = !show;
      if (show) n++;
    }
    count.textContent = String(n);
    empty.hidden = n !== 0;
    return n;
  };
  chips.forEach((c) => c.addEventListener('click', () => {
    tag = c.dataset.platTag || '';
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    apply();
  }));
  let timer = 0;
  search.addEventListener('input', () => {
    const n = apply();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const q = search.value.trim();
      if (q.length < 2) return;
      // Treści wpisane przez użytkownika wysyłamy tylko wtedy, gdy pasują do pozycji z listy.
      const hit = n > 0 ? norm(items.find((i) => !i.hidden)?.dataset.search || '') : 'not_listed';
      track('turbine_model_search', { results: n, matched_model: n === 1 ? hit : n > 1 ? 'multiple' : 'not_listed' });
    }, 900);
  });
}

/** Realizacje: filtry i zdarzenie case_study_view. */
export function initCases(root: HTMLElement) {
  const sec = root.querySelector<HTMLElement>('[data-cases]');
  if (!sec) return;
  const filters = sec.querySelector<HTMLElement>('[data-cases-filters]')!;
  filters.hidden = false;
  const cards = [...sec.querySelectorAll<HTMLElement>('[data-case]')];
  const chips = [...filters.querySelectorAll<HTMLButtonElement>('[data-case-tag]')];
  chips.forEach((c) => c.addEventListener('click', () => {
    const tag = c.dataset.caseTag || '';
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    cards.forEach((card) => (card.hidden = !!tag && !(card.dataset.tags || '').split(' ').includes(tag)));
  }));
  const seen = new Set<string>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const id = (e.target as HTMLElement).dataset.case!;
      if (e.isIntersecting && !seen.has(id)) { seen.add(id); track('case_study_view', { case_id: id }); io.unobserve(e.target); }
    }
  }, { threshold: 0.6 });
  cards.forEach((c) => io.observe(c));
}

export function initFaq(root: HTMLElement) {
  const sec = root.querySelector<HTMLElement>('[data-faq]');
  if (!sec) return;
  sec.querySelectorAll<HTMLButtonElement>('.famur-gearo-faq__btn').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest<HTMLElement>('[data-faq-item]')!;
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    item.dataset.open = String(open);
    if (open) track('faq_expand', { faq_index: Number(item.dataset.faqItem) + 1 });
  }));
}
