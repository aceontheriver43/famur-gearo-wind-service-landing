// Generuje pakiet danych dla wtyczki WordPress z jednego źródła prawdy (src/i18n/*/landing.json, src/data/*.json, src/components/Icon.astro):
//   - acf-json/*.json          grupy pól ACF (import: ACF → Narzędzia → Importuj, albo automatyczne wczytanie z folderu wtyczki)
//   - data/field-schema.json   schemat używany przez inc/content.php do zamiany wartości ACF na strukturę treści strony
//   - data/structure.json      dane niezależne od języka (kopia src/data/structure.json)
//   - data/assets.json         metadane zdjęć (szerokości, proporcje, teksty alternatywne, status zatwierdzenia)
//   - data/seed-{pl,en}.json   treści startowe w formacie zwracanym przez get_field() (import wstępny i testy)
//   - inc/icons.php            ścieżki ikon z Icon.astro
// Uruchomienie: node wordpress/tools/generate.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(ROOT, 'wordpress/famur-gearo-landing');
const rd = (p) => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
const pl = rd('src/i18n/pl/landing.json');
const en = rd('src/i18n/en/landing.json');

// Obiekty o zmiennym zestawie kluczy: mapa id → obiekt oraz mapa id → tekst. Reszta obiektów to stałe grupy pól.
const MAP_PATHS = new Set(['catalogue.services', 'journey.states', 'journey.hotspots', 'problem.options', 'cases.items', 'stories']);
const STRMAP_PATHS = new Set(['catalogue.groups', 'cases.filters', 'cases.countries', 'platforms.tags', 'ui.owners', 'ui.components', 'contact.problemOptions', 'contact.statusOptions']);

const snake = (k) => k.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/-/g, '_');
const hash = (s) => createHash('md5').update(s).digest('hex').slice(0, 12);

const LABELS = {
  title: 'Tytuł', intro: 'Wstęp', text: 'Tekst', label: 'Etykieta', summary: 'Streszczenie', scope: 'Zakres', proof: 'Uzasadnienie',
  eyebrow: 'Nadtytuł', value: 'Wartość', items: 'Pozycje', cta: 'Przycisk (CTA)', description: 'Opis', name: 'Nazwa', href: 'Adres (kotwica)',
  points: 'Punkty', services: 'Powiązane usługi', figures: 'Dane', image: 'Identyfikator zdjęcia', id: 'Identyfikator / kotwica', q: 'Pytanie', a: 'Odpowiedź',
  note: 'Uwaga', result: 'Rezultat', chips: 'Etykiety', steps: 'Etapy', facilities: 'Zaplecze', specs: 'Parametry', address: 'Adres (linie)',
};
const human = (k) => LABELS[k] || k.replace(/([A-Z])/g, ' $1').replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());

function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }

/** Buduje węzeł schematu na podstawie wersji PL i EN (EN służy do oceny długości i sprawdzenia zgodności kształtu). */
function node(key, a, b, path) {
  const name = snake(key);
  const base = { key, name, path };
  if (typeof a === 'string') {
    const long = Math.max(a.length, (typeof b === 'string' ? b : '').length) > 110 || a.includes('\n');
    return { ...base, type: long ? 'textarea' : 'text' };
  }
  if (Array.isArray(a)) {
    if (a.every((x) => typeof x === 'string')) return { ...base, type: 'list', field: node('text', a.join(' '), (b || []).join(' '), `${path}[]`) };
    if (a.every(isObj)) return { ...base, type: 'array', fields: unionFields(a, b || [], path) };
    throw new Error(`Nieobsługiwana tablica: ${path}`);
  }
  if (isObj(a)) {
    if (MAP_PATHS.has(path)) return { ...base, type: 'map', fields: unionFields(Object.values(a), Object.values(b || {}), path) };
    if (STRMAP_PATHS.has(path)) return { ...base, type: 'strmap', field: node('value', Object.values(a).join(' '), Object.values(b || {}).join(' '), `${path}{}`) };
    const fields = Object.keys(a).map((k) => node(k, a[k], b?.[k], path ? `${path}.${k}` : k));
    return { ...base, type: 'group', fields };
  }
  throw new Error(`Nieobsługiwany typ w ${path}: ${typeof a}`);
}
function unionFields(listA, listB, path) {
  const keys = [];
  for (const o of [...listA, ...listB]) for (const k of Object.keys(o)) if (!keys.includes(k)) keys.push(k);
  return keys.map((k) => {
    const sa = listA.find((o) => k in o)?.[k];
    const sb = listB.find((o) => k in o)?.[k];
    const joinStr = (list) => list.filter((o) => typeof o[k] === 'string').map((o) => o[k]).join(' ');
    // tekst: ocena długości na podstawie wszystkich wartości
    if (typeof sa === 'string') {
      const long = Math.max(...[...listA, ...listB].map((o) => (typeof o[k] === 'string' ? o[k].length : 0))) > 110;
      return { key: k, name: snake(k), path: `${path}[].${k}`, type: long ? 'textarea' : 'text' };
    }
    return node(k, sa, sb, `${path}[].${k}`);
  });
}

const TOP = Object.keys(pl).filter((k) => !['lang', 'locale'].includes(k));
const schema = Object.fromEntries(TOP.map((k) => [k, node(k, pl[k], en[k], k)]));

// Kształt PL = kształt EN (ten sam zestaw ścieżek)
function paths(v, p = '', acc = []) {
  if (Array.isArray(v)) v.forEach((x, i) => paths(x, `${p}[${typeof x === 'object' ? 'n' : 'v'}]`, acc));
  else if (isObj(v)) for (const k of Object.keys(v)) paths(v[k], p ? `${p}.${k}` : k, acc);
  else acc.push(p);
  return acc;
}

// ---------- ACF: konwersja wartości i pola ----------
function toAcf(val, n) {
  switch (n.type) {
    case 'text': case 'textarea': return val ?? '';
    case 'list': return (val || []).map((s) => ({ text: s }));
    case 'array': return (val || []).map((o) => Object.fromEntries(n.fields.map((f) => [f.name, toAcf(o[f.key], f)])));
    case 'map': return Object.entries(val || {}).map(([k, o]) => ({ row_key: k, ...Object.fromEntries(n.fields.map((f) => [f.name, toAcf(o[f.key], f)])) }));
    case 'strmap': return Object.entries(val || {}).map(([k, s]) => ({ row_key: k, value: s }));
    case 'group': return Object.fromEntries(n.fields.map((f) => [f.name, toAcf(val?.[f.key], f)]));
  }
}

const fkey = (n) => `field_fg_${hash(n.path + '|' + n.type)}`;
function acfField(n, parentLabel = '') {
  const common = { key: fkey(n), label: human(n.key), name: n.name, instructions: `Ścieżka w treści: ${n.path.replace(/\[\]/g, '')}`, required: 0, conditional_logic: 0, wrapper: { width: '', class: '', id: '' } };
  const text = (type) => ({ ...common, type, default_value: '', placeholder: '', prepend: '', append: '', maxlength: '', ...(type === 'textarea' ? { rows: 3, new_lines: '' } : {}) });
  switch (n.type) {
    case 'text': return text('text');
    case 'textarea': return text('textarea');
    case 'list': return { ...common, type: 'repeater', layout: 'table', min: 0, max: 0, button_label: 'Dodaj pozycję', collapsed: '', sub_fields: [acfField(n.field)] };
    case 'array': return { ...common, type: 'repeater', layout: 'block', min: 0, max: 0, button_label: 'Dodaj pozycję', collapsed: fkey(n.fields[0]), sub_fields: n.fields.map((f) => acfField(f)) };
    case 'map': return { ...common, type: 'repeater', layout: 'block', min: 0, max: 0, button_label: 'Dodaj pozycję', collapsed: '',
      instructions: common.instructions + '. Klucz wiersza musi odpowiadać identyfikatorowi z data/structure.json.',
      sub_fields: [rowKey(n), ...n.fields.map((f) => acfField(f))] };
    case 'strmap': return { ...common, type: 'repeater', layout: 'table', min: 0, max: 0, button_label: 'Dodaj pozycję', collapsed: '',
      sub_fields: [rowKey(n), acfField(n.field)] };
    case 'group': return { ...common, type: 'group', layout: 'block', sub_fields: n.fields.map((f) => acfField(f)) };
  }
}
function rowKey(n) {
  return { key: `field_fg_${hash(n.path + '|row_key')}`, label: 'Klucz (id)', name: 'row_key', type: 'text', instructions: 'Nie zmieniaj: łączy wiersz z danymi w data/structure.json', required: 1, conditional_logic: 0, wrapper: { width: '25', class: '', id: '' }, default_value: '', placeholder: '', prepend: '', append: '', maxlength: '' };
}

// Pole wyboru języka i adresów tłumaczeń (bez wtyczki wielojęzycznej)
const langFields = [
  { key: 'field_fg_lang', label: 'Język tej strony', name: 'fg_lang', type: 'select', instructions: 'Język treści tej strony (steruje formą przełącznika języka, atrybutem lang i JSON-LD).', required: 1, choices: { pl: 'Polski', en: 'English' }, default_value: 'pl', return_format: 'value', multiple: 0, allow_null: 0, ui: 0, wrapper: { width: '30', class: '', id: '' } },
  { key: 'field_fg_alt_url', label: 'Adres wersji w drugim języku', name: 'fg_alt_url', type: 'url', instructions: 'Pełny adres strony z tłumaczeniem (używany w przełączniku języka i hreflang). Gdy działa Polylang lub WPML, można zostawić puste: wtyczka użyje ich funkcji.', required: 0, default_value: '', placeholder: 'https://', wrapper: { width: '70', class: '', id: '' } },
];

const GROUPS = [
  ['global', 'FG · Ustawienia ogólne, SEO i teksty interfejsu', ['meta', 'ui', 'nav', 'footer', 'ctaPrefill', 'schema'], langFields],
  ['hero', 'FG · Hero', ['hero']],
  ['trust', 'FG · Wskaźniki zaufania', ['trust']],
  ['problem', 'FG · Selektor problemu', ['problem']],
  ['journey', 'FG · Interaktywna turbina', ['journey']],
  ['services', 'FG · Usługi (historie i katalog)', ['stories', 'catalogue']],
  ['platforms', 'FG · Platformy turbin', ['platforms']],
  ['technology', 'FG · Technologia i zaplecze', ['technology']],
  ['gearox', 'FG · GearoX 2.0', ['gearox']],
  ['cases', 'FG · Realizacje', ['cases']],
  ['why', 'FG · Dlaczego FAMUR Gearo', ['why']],
  ['faq', 'FG · FAQ', ['faq']],
  ['contact', 'FG · Kontakt i formularz', ['contact']],
];

rmSync(resolve(OUT, 'acf-json'), { recursive: true, force: true });
mkdirSync(resolve(OUT, 'acf-json'), { recursive: true });
mkdirSync(resolve(OUT, 'data'), { recursive: true });
mkdirSync(resolve(OUT, 'inc'), { recursive: true });

const topKeys = new Set();
GROUPS.forEach(([id, title, keys, extra], i) => {
  const fields = [...(extra || []), ...keys.map((k) => { topKeys.add(k); return acfField(schema[k]); })];
  const g = {
    key: `group_famur_gearo_${id}`, title, fields,
    location: [[{ param: 'page_template', operator: '==', value: 'famur-gearo-landing.php' }]],
    menu_order: i * 10, position: 'normal', style: 'default', label_placement: 'top', instruction_placement: 'label',
    hide_on_screen: id === 'global' ? ['the_content', 'excerpt', 'discussion', 'comments', 'author', 'format', 'featured_image', 'categories', 'tags', 'send-trackbacks'] : '',
    active: true, description: 'Wygenerowane przez wordpress/tools/generate.mjs. Nie edytuj ręcznie: zmiany w treści strony wprowadzaj w src/i18n lub w tym polu.', show_in_rest: 0,
  };
  writeFileSync(resolve(OUT, `acf-json/group_famur_gearo_${id}.json`), JSON.stringify(g, null, 2) + '\n');
});
const missing = TOP.filter((k) => !topKeys.has(k));
if (missing.length) throw new Error('Klucze bez grupy ACF: ' + missing.join(', '));

// ---------- schemat dla PHP ----------
function slim(n) {
  const o = { key: n.key, name: n.name, type: n.type };
  if (n.fields) o.fields = n.fields.map(slim);
  if (n.field) o.field = slim(n.field);
  return o;
}
writeFileSync(resolve(OUT, 'data/field-schema.json'), JSON.stringify(Object.fromEntries(TOP.map((k) => [k, slim(schema[k])])), null, 1) + '\n');

// ---------- seed ----------
for (const [lang, d] of [['pl', pl], ['en', en]]) {
  const seed = { fg_lang: lang, fg_alt_url: '' };
  for (const k of TOP) seed[schema[k].name] = toAcf(d[k], schema[k]);
  writeFileSync(resolve(OUT, `data/seed-${lang}.json`), JSON.stringify(seed, null, 1) + '\n');
}
const sp = paths(pl).sort().join('\n'); const se = paths(en).sort().join('\n');
if (sp !== se) throw new Error('Kształty PL i EN różnią się (uruchom npm run check:i18n)');

// ---------- dane niezależne od języka ----------
const structure = rd('src/data/structure.json');
writeFileSync(resolve(OUT, 'data/structure.json'), JSON.stringify(structure, null, 1) + '\n');
const assets = rd('src/data/assets.json');
writeFileSync(resolve(OUT, 'data/assets.json'), JSON.stringify({
  images: Object.fromEntries(assets.images.map((i) => [i.id, { widths: i.generatedWidths ?? i.widths, ratio: i.ratio ?? 1.5, alt: i.alt, people: !!i.people, status: i.status }])),
}, null, 1) + '\n');

// ---------- ikony ----------
const iconSrc = readFileSync(resolve(ROOT, 'src/components/Icon.astro'), 'utf8');
const icons = [...iconSrc.matchAll(/^\s*([a-z]+): '([^']+)',?$/gm)].map((m) => [m[1], m[2]]);
if (icons.length < 20) throw new Error('Nie odczytano ikon z Icon.astro');
writeFileSync(resolve(OUT, 'inc/icons.php'), `<?php\n// Wygenerowane przez wordpress/tools/generate.mjs z src/components/Icon.astro. Nie edytuj ręcznie.\ndefined('ABSPATH') || exit;\nreturn [\n${icons.map(([k, d]) => `  '${k}' => '${d}',`).join('\n')}\n];\n`);

// ---------- pary identyfikatorów sekcji (przełącznik języka) ----------
const sectionIds = (d) => [d.problem.id, d.journey.id, ...Object.values(d.stories).map((x) => x.id), d.catalogue.id, d.platforms.id, d.technology.id, d.gearox.id, d.cases.id, d.why.id, d.faq.id, d.contact.id];
writeFileSync(resolve(OUT, 'data/section-ids.json'), JSON.stringify({ pl: sectionIds(pl), en: sectionIds(en) }, null, 1) + '\n');

const fieldCount = (n) => 1 + (n.fields ? n.fields.reduce((s, f) => s + fieldCount(f), 0) : 0) + (n.field ? fieldCount(n.field) : 0);
console.log(`ACF: ${GROUPS.length} grup, ${TOP.reduce((s, k) => s + fieldCount(schema[k]), 0)} pól (łącznie z polami zagnieżdżonymi), ikon: ${icons.length}`);
