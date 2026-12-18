// Kopiuje statyczne zasoby (zdjęcia WebP, logotypy, favicon, obraz OG) z public/assets do wtyczki.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dest = resolve(ROOT, 'wordpress/famur-gearo-landing/assets');
mkdirSync(dest, { recursive: true });
cpSync(resolve(ROOT, 'public/assets'), dest, { recursive: true });
console.log('Skopiowano public/assets → wordpress/famur-gearo-landing/assets');
