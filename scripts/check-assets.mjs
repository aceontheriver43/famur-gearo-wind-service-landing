// Blokada publikacji niezatwierdzonych materiałów.
// Czyta src/data/assets.json i sprawdza, czy każde zdjęcie ma status "approved".
//   npm run check:assets            → raport (kod wyjścia 0)
//   npm run check:assets -- --strict → kod wyjścia 1, jeśli w dist/ jest (plik lub odwołanie) którekolwiek niezatwierdzone zdjęcie
//                                       albo ślad niepublicznych materiałów. Niezatwierdzone zdjęcia mogą być w manifeście, o ile build ma
//                                       PUBLIC_IMAGE_MODE=placeholder i przeszedł przez scripts/prune-assets.mjs (używane w workflow przed publikacją)
// Dodatkowo szuka w dist/ śladów materiałów, które nie powinny trafić do publikacji (nazwa pliku wewnętrznych materiałów FAMUR, adresy testowe).
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const strict = process.argv.includes('--strict');
const manifest = JSON.parse(readFileSync('src/data/assets.json', 'utf8'));
const pending = manifest.images.filter((i) => i.status !== 'approved');
const people = manifest.images.filter((i) => i.people && i.status !== 'approved');

console.log(`Zdjęcia: ${manifest.images.length}, zatwierdzone: ${manifest.images.length - pending.length}, oczekują na zgodę: ${pending.length}`);
for (const i of pending) console.log(`  - ${i.id.padEnd(20)} ${i.status}${i.people ? '  (osoby: wymagana zgoda na wizerunek)' : ''}`);
if (people.length) console.log(`\nZdjęcia z osobami bez zatwierdzenia: ${people.length}`);

const problems = [];
if (existsSync('dist')) {
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const banned = [/Sales_Presentation/i, /\.pptx/i, /confidential/i, /localhost:4321/];
  for (const f of walk('dist').filter((x) => /\.(html|js|css|json|xml|txt)$/.test(x))) {
    const t = readFileSync(f, 'utf8');
    for (const b of banned) if (b.test(t) && !/robots\.txt$/.test(f)) problems.push(`${f}: ${b}`);
  }
  for (const f of walk('dist')) if (/\.(pptx|potx|docx|xlsx|pdf)$/i.test(f)) problems.push(`${f}: plik dokumentu w publikacji`);
}
// Niezatwierdzone zdjęcia w gotowej publikacji: pliki i odwołania w kodzie
const leaked = [];
if (existsSync('dist')) {
  const walkAll = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walkAll(p) : [p]; });
  const files = walkAll('dist');
  const pendingIds = new Set(pending.map((i) => i.id));
  for (const f of files) {
    const m = f.match(/assets\/img\/(.+?)-\d+\.webp$/);
    if (m && pendingIds.has(m[1])) leaked.push(`${f}: plik niezatwierdzonego zdjęcia`);
    if (manifest.ogImage && manifest.ogImage.status !== 'approved' && f.endsWith('/assets/og/' + manifest.ogImage.file)) leaked.push(`${f}: plik niezatwierdzonego obrazu og:image`);
  }
  for (const f of files.filter((x) => /\.(html|js|css|json|xml)$/.test(x))) {
    const t = readFileSync(f, 'utf8');
    for (const id of pendingIds) if (t.includes(`assets/img/${id}-`)) leaked.push(`${f}: odwołanie do niezatwierdzonego zdjęcia "${id}"`);
    if (manifest.ogImage && manifest.ogImage.status !== 'approved' && t.includes(manifest.ogImage.file)) leaked.push(`${f}: odwołanie do niezatwierdzonego obrazu og:image`);
  }
}
problems.push(...leaked);
if (problems.length) { console.log('\nPodejrzane treści w dist/:'); problems.forEach((p) => console.log('  - ' + p)); }

if (strict && problems.length) {
  console.error('\nBLOKADA: w publikacji są niezatwierdzone materiały albo ślady niepublicznych treści. Zbuduj z PUBLIC_IMAGE_MODE=placeholder i uruchom scripts/prune-assets.mjs albo zatwierdź zdjęcia (src/data/assets.json → status "approved").');
  process.exit(1);
}
if (strict) console.log(pending.length ? `\nOK: w publikacji nie ma niezatwierdzonych zdjęć (${pending.length} zastąpiono polami zastępczymi).` : '\nOK: wszystkie materiały zatwierdzone.');
else console.log('\n(tryb raportu; dla publikacji użyj --strict)');
