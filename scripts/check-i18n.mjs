// Sprawdza zgodność kluczy PL/EN oraz odwołań z structure.json do tekstów.
import { readFileSync } from 'node:fs';

const pl = JSON.parse(readFileSync('src/i18n/pl/landing.json', 'utf8'));
const en = JSON.parse(readFileSync('src/i18n/en/landing.json', 'utf8'));
const structure = JSON.parse(readFileSync('src/data/structure.json', 'utf8'));

const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : Array.isArray(v) ? [`${p}${k}[${v.length}]`, ...v.flatMap((x, i) => (x && typeof x === 'object' ? keys(x, `${p}${k}[${i}].`) : []))] : [`${p}${k}`]));
const kp = new Set(keys(pl)), ke = new Set(keys(en));
const errors = [];
for (const k of kp) if (!ke.has(k)) errors.push(`brak w EN: ${k}`);
for (const k of ke) if (!kp.has(k)) errors.push(`brak w PL: ${k}`);

const empty = (o, lang, p = '') => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'string' && v.trim() === '') errors.push(`puste pole ${lang}: ${p}${k}`); else if (v && typeof v === 'object') empty(v, lang, `${p}${k}.`); } };
empty(pl, 'PL'); empty(en, 'EN');

// każdy identyfikator ze structure.json musi mieć opis w obu językach (ta sama logika co src/lib/content.ts)
const need = [
  ['catalogue.services', Object.keys(structure.services), (d) => d.catalogue.services],
  ['journey.hotspots', structure.hotspots.map((x) => x.id), (d) => d.journey.hotspots],
  ['journey.states', structure.journeyStates, (d) => d.journey.states],
  ['problem.options', structure.problems.map((x) => x.id), (d) => d.problem.options],
];
for (const [name, ids, pick] of need) {
  for (const [lang, d] of [['PL', pl], ['EN', en]]) {
    let block; try { block = pick(d); } catch { block = null; }
    if (!block) { errors.push(`${lang}: brak sekcji ${name}`); continue; }
    const have = Array.isArray(block) ? block.map((x) => x.id) : Object.keys(block);
    for (const id of ids) if (!have.includes(id)) errors.push(`${lang}: brak tekstu ${name}.${id}`);
  }
}
console.log(`Klucze PL: ${kp.size}, EN: ${ke.size}`);
if (errors.length) { console.error(errors.slice(0, 40).join('\n')); console.error(`\n${errors.length} problemów`); process.exit(1); }
console.log('OK: PL i EN mają identyczną strukturę, brak pustych pól.');
