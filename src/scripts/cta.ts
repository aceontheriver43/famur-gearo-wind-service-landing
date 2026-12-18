// Kontekstowe CTA: kliknięcie przycisku z data-prefill-* uzupełnia formularz (problem, element, usługa, kontekst).
import { setFormContext, type FormContext } from './form';

export function initCta(root: HTMLElement) {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-cta]');
    if (!el) return;
    const d = el.dataset;
    const ctx: FormContext = {
      cta: d.cta,
      problem: d.prefillProblem,
      component: d.prefillComponent,
      service: d.prefillService,
      context: d.prefillContext,
    };
    setFormContext(ctx);
  }, true);
}
