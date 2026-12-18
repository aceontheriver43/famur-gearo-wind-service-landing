// Usuwa z dist/ pliki zdjęć, które nie mają statusu "approved" w src/data/assets.json (oraz zdjęcie og:image, jeśli czeka na zgodę).
// Używane przed publicznym wdrożeniem testowym. Katalog public/ jest kopiowany do dist/ w całości, więc same placeholdery w HTML nie wystarczą.
//   node scripts/prune-assets.mjs [katalog]   (domyślnie dist)
import { readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] || 'dist';
const manifest = JSON.parse(readFileSync('src/data/assets.json', 'utf8'));
const pendingIds = new Set(manifest.images.filter((i) => i.status !== 'approved').map((i) => i.id));
let removed = 0;

const imgDir = join(dist, 'assets/img');
if (existsSync(imgDir)) {
  for (const f of readdirSync(imgDir)) {
    const id = f.replace(/-\d+\.webp$/, '');
    if (pendingIds.has(id)) { rmSync(join(imgDir, f)); removed++; }
  }
  if (!readdirSync(imgDir).length) rmSync(imgDir, { recursive: true });
}
if (manifest.ogImage && manifest.ogImage.status !== 'approved') {
  const og = join(dist, 'assets/og', manifest.ogImage.file);
  if (existsSync(og)) { rmSync(og); removed++; }
}
console.log(`Usunięto z ${dist}/ plików niezatwierdzonych zdjęć: ${removed}`);
