// Converts selected source photos (extracted from the sales deck) to responsive WebP.
// Usage: node scripts/optimize-images.mjs   (needs `sharp`; falls back to the global install)
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require('sharp'); } catch { sharp = require('/opt/npm-tools/node_modules/sharp'); }

const manifest = JSON.parse(readFileSync('src/data/assets.json', 'utf8'));
mkdirSync('public/assets/img', { recursive: true });
for (const a of manifest.images) {
  const src = `assets-source/${a.source}`;
  const meta = await sharp(src).metadata();
  const out = { id: a.id, widths: [] };
  for (const w of a.widths) {
    if (w > meta.width) continue;
    await sharp(src).rotate().resize({ width: w }).webp({ quality: a.quality ?? 76, effort: 5 }).toFile(`public/assets/img/${a.id}-${w}.webp`);
    out.widths.push(w);
  }
  if (!out.widths.length) {
    await sharp(src).rotate().webp({ quality: a.quality ?? 76 }).toFile(`public/assets/img/${a.id}-${meta.width}.webp`);
    out.widths.push(meta.width);
  }
  a.generatedWidths = out.widths;
  a.ratio = +(meta.width / meta.height).toFixed(4);
  console.log(a.id, meta.width + 'x' + meta.height, '→', out.widths.join(','));
}
writeFileSync('src/data/assets.json', JSON.stringify(manifest, null, 2) + '\n');
