import { track } from './analytics';

export function initProblem(root: HTMLElement) {
  const wrap = root.querySelector<HTMLElement>('[data-problem-live]');
  const opts = [...root.querySelectorAll<HTMLButtonElement>('[data-problem-id]')];
  const results = [...root.querySelectorAll<HTMLElement>('[data-problem-result]')];
  if (!wrap || !opts.length) return;
  const select = (id: string | null, scroll = true) => {
    opts.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.problemId === id)));
    results.forEach((r) => (r.dataset.active = String(r.dataset.problemResult === id)));
    wrap.dataset.hasActive = String(!!id);
    if (id && scroll) {
      const r = results.find((x) => x.dataset.problemResult === id)!;
      const rect = r.getBoundingClientRect();
      if (rect.bottom > window.innerHeight || rect.top < 80) r.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    }
  };
  select(null, false);
  opts.forEach((o) => o.addEventListener('click', () => {
    const id = o.dataset.problemId!;
    const same = o.getAttribute('aria-pressed') === 'true';
    select(same ? null : id);
    if (!same) track('problem_selector_click', { problem_id: id });
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-problem-reset]').forEach((b) => b.addEventListener('click', () => {
    select(null, false);
    opts[0].focus();
    opts[0].scrollIntoView({ block: 'center', behavior: 'auto' });
  }));
}
