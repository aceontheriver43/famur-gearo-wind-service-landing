// Łączy dane niezależne od języka (src/data/structure.json) z tekstami (src/content/{pl,en}/landing.json).
import structure from '../data/structure.json';
import assetsManifest from '../data/assets.json';
import pl from '../i18n/pl/landing.json';
import en from '../i18n/en/landing.json';

export type Lang = 'pl' | 'en';
export const LANGS: Lang[] = ['pl', 'en'];
export const DEFAULT_LANG: Lang = 'pl';

const dictionaries = { pl, en } as const;
type Dict = typeof pl;

export const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const SITE = (import.meta.env.SITE || 'http://localhost:4321').replace(/\/$/, '');
export const SITE_ENV = import.meta.env.PUBLIC_SITE_ENV || 'test';
export const IS_TEST_ENV = SITE_ENV !== 'production';
// Tryb zdjęć: "real" (domyślnie, podgląd wewnętrzny) pokazuje wszystkie zdjęcia z src/data/assets.json;
// "placeholder" (publiczne środowisko testowe) pokazuje wyłącznie zdjęcia o statusie "approved", pozostałe zastępuje neutralnym polem.
export const IMAGE_MODE: 'real' | 'placeholder' = import.meta.env.PUBLIC_IMAGE_MODE === 'placeholder' ? 'placeholder' : 'real';

export const config = {
  formMode: (import.meta.env.PUBLIC_FORM_MODE || 'demo') as 'demo' | 'live',
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT || '',
  formAdapter: (import.meta.env.PUBLIC_FORM_ADAPTER || 'generic-json') as 'generic-json' | 'cf7',
  gtmId: import.meta.env.PUBLIC_GTM_ID || '',
  emergencyPhone: import.meta.env.PUBLIC_EMERGENCY_PHONE || '',
  privacyUrl: import.meta.env.PUBLIC_PRIVACY_URL || '',
  // Publicznie dostępne dane kontaktowe (folder OZE, famur.com)
  email: 'famur@famur.com',
  phone: '+48 32 359 63 00',
  phoneHref: '+48323596300',
};

/** Ścieżka z uwzględnieniem base (GitHub Pages: /famur-gearo-wind-service-landing/). */
export function url(path = ''): string {
  return `${BASE}${path.replace(/^\//, '')}`;
}
export function absUrl(path = ''): string {
  return `${SITE}${url(path)}`;
}
export function langUrl(lang: Lang, hash = ''): string {
  return `${url(`${lang}/`)}${hash}`;
}

type ImgMeta = { id: string; widths: number[]; ratio: number; alt: { pl: string; en: string }; people: boolean; status: string };
const imageIndex = new Map<string, ImgMeta>();
for (const i of assetsManifest.images as any[]) {
  imageIndex.set(i.id, { id: i.id, widths: i.generatedWidths ?? i.widths, ratio: i.ratio ?? 1.5, alt: i.alt, people: i.people, status: i.status });
}
export function imageVisible(meta: ImgMeta): boolean {
  return IMAGE_MODE === 'real' || meta.status === 'approved';
}
export function image(id: string | null | undefined): ImgMeta | null {
  if (!id) return null;
  const m = imageIndex.get(id);
  if (!m) throw new Error(`Brak zdjęcia "${id}" w src/data/assets.json`);
  return m;
}

export function getContent(lang: Lang) {
  const t = dictionaries[lang] as Dict;
  const s = structure as any;

  const services: Record<string, any> = {};
  for (const [id, meta] of Object.entries<any>(s.services)) {
    services[id] = { id, ...meta, ...(t.catalogue.services as any)[id] };
  }
  const groups = s.serviceGroups.map((g: any) => ({
    id: g.id,
    title: (t.catalogue.groups as any)[g.id],
    services: g.services.map((sid: string) => services[sid]),
  }));
  const problems = s.problems.map((p: any) => ({
    ...p,
    ...(t.problem.options as any)[p.id],
    serviceItems: p.services.map((sid: string) => services[sid]),
  }));
  const hotspots = s.hotspots.map((h: any) => ({ ...h, ...(t.journey.hotspots as any)[h.id] }));
  const states = s.journeyStates.map((id: string, index: number) => ({ id, index, ...(t.journey.states as any)[id] }));
  const trust = s.trust.map((x: any) => ({ ...x, ...t.trust.items.find((i: any) => i.id === x.id) }));
  const platforms = s.platforms.map((p: any) => ({ ...p, label: [p.manufacturer, p.model].filter(Boolean).join(' ') }));
  const cases = s.cases.map((c: any) => ({ ...c, ...(t.cases.items as any)[c.id], countryName: (t.cases.countries as any)[c.country] }));
  const stories = Object.entries<any>(t.stories).map(([key, v]) => ({ key, ...v, serviceItems: v.services.map((sid: string) => services[sid]) }));

  // Pary identyfikatorów sekcji (do przełączania języka na odpowiadającą sekcję)
  const sectionIds = (d: Dict) => [
    d.problem.id, d.journey.id, ...Object.values(d.stories).map((x: any) => x.id), d.catalogue.id, d.platforms.id,
    d.technology.id, d.gearox.id, d.cases.id, d.why.id, d.faq.id, d.contact.id,
  ];
  const a = sectionIds(dictionaries[lang] as Dict);
  const b = sectionIds(dictionaries[lang === 'pl' ? 'en' : 'pl'] as Dict);
  const sectionMap: Record<string, string> = Object.fromEntries(a.map((id, i) => [id, b[i]]));

  return { lang, t, s, services, groups, problems, hotspots, states, trust, platforms, cases, stories, sectionMap };
}
export type Content = ReturnType<typeof getContent>;

export function otherLang(lang: Lang): Lang {
  return lang === 'pl' ? 'en' : 'pl';
}
