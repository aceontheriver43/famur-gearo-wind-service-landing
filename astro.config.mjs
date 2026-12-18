import { defineConfig } from 'astro/config';

// Konfiguracja środowisk:
//  - lokalnie:        SITE_URL / BASE_PATH nie są potrzebne (base "/")
//  - GitHub Pages:    SITE_URL=https://<org>.github.io  BASE_PATH=/famur-gearo-wind-service-landing  (ustawia deploy.yml)
//  - produkcja (WP):  patrz wordpress/migration-guide.md (budowanie samych zasobów JS/CSS)
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  output: 'static',
  build: { assets: 'famur-gearo-assets', inlineStylesheets: 'auto' },
  vite: {
    build: { target: 'es2020', chunkSizeWarningLimit: 700 },
  },
});
