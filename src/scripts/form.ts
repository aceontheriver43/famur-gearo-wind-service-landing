// Formularz zapytania. Tryb demo (domyślny): walidacja bez wysyłki. Tryb live: adapter generic-json albo cf7.
// W kodzie frontendowym nie ma żadnych kluczy ani danych dostępowych; adres endpointu pochodzi z konfiguracji budowania.
import { track } from './analytics';

export type FormContext = { cta?: string; problem?: string; component?: string; service?: string; context?: string };
type Messages = {
  errors: Record<string, string>; successTitle: string; successText: string; errorTitle: string; errorText: string; demoTitle: string; demoText: string; contextPrefix: string;
  problems: Record<string, string>; services: Record<string, string>; components: Record<string, string>; hotspots: Record<string, string>; stories: Record<string, string>;
};

let form: HTMLFormElement | null = null;
let msgs: Messages;
let started = false;
let startedAt = 0;
let ctx: FormContext = {};

const q = <T extends HTMLElement>(sel: string) => form!.querySelector<T>(sel)!;

function describeContext(c: FormContext): string {
  const parts: string[] = [];
  if (c.service && msgs.services[c.service]) parts.push(msgs.services[c.service]);
  else if (c.problem && msgs.problems[c.problem]) parts.push(msgs.problems[c.problem]);
  const hs = /^hotspot:(.+)$/.exec(c.context || '');
  if (hs && msgs.hotspots[hs[1]]) parts.push(msgs.hotspots[hs[1]]);
  else if (c.component && msgs.components[c.component] && !parts.length) parts.push(msgs.components[c.component]);
  const st = /^story:(.+)$/.exec(c.context || '');
  if (st && msgs.stories[st[1]] && !parts.length) parts.push(msgs.stories[st[1]]);
  return parts.join(' · ');
}

export function setFormContext(next: FormContext) {
  if (!form) return;
  ctx = { ...next };
  const setVal = (name: string, v?: string) => { const el = form!.elements.namedItem(name) as HTMLSelectElement | null; if (el && v !== undefined) el.value = v; };
  if (next.problem) setVal('problem', next.problem);
  if (next.component) {
    setVal('component', next.component);
    if (next.component) openMore(true);
  }
  q<HTMLInputElement>('[data-ctx-service]').value = next.service || '';
  q<HTMLInputElement>('[data-ctx-context]').value = [next.cta, next.context].filter(Boolean).join('|');
  const label = describeContext(next);
  const chip = q<HTMLElement>('[data-form-ctx]');
  chip.hidden = !label;
  q<HTMLElement>('[data-form-ctx-label]').textContent = label ? `${msgs.contextPrefix}: ${label}` : '';
}

function openMore(open: boolean) {
  const btn = q<HTMLButtonElement>('[data-form-more]');
  const panel = q<HTMLElement>('[data-form-more-panel]');
  panel.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? btn.dataset.labelHide! : btn.dataset.labelShow!;
}

function setErr(name: string, text: string) {
  const el = form!.querySelector<HTMLElement>(`[data-err-for="${name}"]`);
  const input = form!.elements.namedItem(name) as HTMLElement | null;
  if (el) el.textContent = text;
  if (input && 'setAttribute' in input) { if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
}

function validate(): boolean {
  const f = form!;
  const val = (n: string) => ((f.elements.namedItem(n) as HTMLInputElement).value || '').trim();
  const errors: Record<string, string> = {};
  if (!val('name')) errors.name = msgs.errors.required;
  const email = val('email');
  if (!email) errors.email = msgs.errors.required;
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = msgs.errors.email;
  const msg = val('message');
  if (!msg) errors.message = msgs.errors.required;
  else if (msg.length < 10) errors.message = msgs.errors.minMessage;
  if (!(f.elements.namedItem('consent') as HTMLInputElement).checked) errors.consent = msgs.errors.consent;
  for (const n of ['name', 'email', 'message', 'consent']) setErr(n, errors[n] || '');
  const first = Object.keys(errors)[0];
  if (first) {
    (f.elements.namedItem(first) as HTMLElement).focus();
    track('form_error', { fields: Object.keys(errors).join(','), count: Object.keys(errors).length });
    return false;
  }
  return true;
}

function showStatus(kind: 'success' | 'error' | 'demo', title: string, text: string) {
  const el = q<HTMLElement>('[data-form-status]');
  el.hidden = false;
  el.dataset.kind = kind;
  el.innerHTML = '';
  const h = document.createElement('h3'); h.textContent = title;
  const p = document.createElement('p'); p.textContent = text;
  el.append(h, p);
  el.focus();
}

function collect() {
  const fd = new FormData(form!);
  const data: Record<string, string> = {};
  fd.forEach((v, k) => { if (typeof v === 'string' && k !== 'website' && k !== 'attachments') data[k] = v.trim(); });
  data.consent = 'yes';
  data.page = location.origin + location.pathname;
  try { data.utm = sessionStorage.getItem('fg_utm') || ''; } catch { data.utm = ''; }
  return { fd, data };
}

async function send(mode: string, adapter: string, endpoint: string) {
  const { fd, data } = collect();
  if (adapter === 'cf7') {
    const body = new FormData();
    for (const [k, v] of Object.entries(data)) body.append(k, v);
    fd.getAll('attachments').forEach((f) => { if (f instanceof File && f.size) body.append('attachments', f); });
    body.append('_wpcf7_unit_tag', form?.dataset.unitTag || 'wpcf7-famur-gearo');
    const res = await fetch(endpoint, { method: 'POST', body });
    const json = await res.json();
    return json.status === 'mail_sent';
  }
  const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  return res.ok;
}

export function initForm(root: HTMLElement) {
  form = root.querySelector<HTMLFormElement>('[data-form]');
  if (!form) return;
  msgs = JSON.parse(form.querySelector('[data-form-messages]')!.textContent || '{}');
  const mode = form.dataset.mode || 'demo';
  const adapter = form.dataset.adapter || 'generic-json';
  const endpoint = form.dataset.endpoint || '';

  // UTM do sessionStorage (pierwsze wejście), potem do pola ukrytego przy wysyłce
  try {
    const p = new URLSearchParams(location.search);
    const utm: Record<string, string> = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) if (p.get(k)) utm[k] = p.get(k)!.slice(0, 80);
    if (Object.keys(utm).length && !sessionStorage.getItem('fg_utm')) sessionStorage.setItem('fg_utm', JSON.stringify(utm));
  } catch { /* brak dostępu do sessionStorage */ }

  q<HTMLButtonElement>('[data-form-more]').addEventListener('click', () => openMore(q<HTMLElement>('[data-form-more-panel]').hidden));
  q<HTMLButtonElement>('[data-form-ctx-clear]').addEventListener('click', () => {
    ctx = {};
    q<HTMLInputElement>('[data-ctx-service]').value = '';
    q<HTMLInputElement>('[data-ctx-context]').value = '';
    q<HTMLElement>('[data-form-ctx]').hidden = true;
  });

  form.addEventListener('input', () => {
    if (!started) { started = true; startedAt = Date.now(); track('form_start', { context: ctx.context || 'none' }); }
  }, { once: false });
  form.addEventListener('focusin', (e) => { if (!started && (e.target as HTMLElement).matches('input,select,textarea')) { started = true; startedAt = Date.now(); track('form_start', { context: ctx.context || 'none' }); } });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const btn = q<HTMLButtonElement>('[data-form-submit]');
    const honey = (form!.elements.namedItem('website') as HTMLInputElement).value;
    if (honey) { showStatus('success', msgs.successTitle, msgs.successText); return; } // bot: udajemy sukces, nic nie wysyłamy
    if (startedAt && Date.now() - startedAt < 2500) { showStatus('error', msgs.errorTitle, msgs.errorText); return; }
    if (mode !== 'live' || !endpoint) {
      showStatus('demo', msgs.demoTitle, msgs.demoText);
      track('form_submit_demo', { context: ctx.context || 'none' });
      return;
    }
    btn.disabled = true; btn.textContent = btn.dataset.labelSending!;
    try {
      const ok = await send(mode, adapter, endpoint);
      if (ok) {
        showStatus('success', msgs.successTitle, msgs.successText);
        track('form_submit_success', { context: ctx.context || 'none', problem: (form!.elements.namedItem('problem') as HTMLSelectElement).value || 'none' });
        form!.reset();
      } else showStatus('error', msgs.errorTitle, msgs.errorText);
    } catch {
      showStatus('error', msgs.errorTitle, msgs.errorText);
    } finally { btn.disabled = false; btn.textContent = btn.dataset.label!; }
  });
}
