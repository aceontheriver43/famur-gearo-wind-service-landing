// Budowanie zasobów dla wtyczki WordPress: stałe nazwy plików wejściowych, hashowane fragmenty ładowane leniwie (scena 3D).
// Wynik: wordpress/famur-gearo-landing/assets/dist/{famur-gearo-landing.js, famur-gearo-landing.css, chunks/, fonts/}
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  publicDir: false,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'wordpress/famur-gearo-landing/assets/dist',
    emptyOutDir: true,
    target: 'es2020',
    cssCodeSplit: false,
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: { 'famur-gearo-landing': fileURLToPath(new URL('./src/wp-entry.ts', import.meta.url)) },
      output: {
        // Wspólny kod (analityka, eksplorator, pomocnik ładowania) w osobnym fragmencie. Bez tego leniwe fragmenty importują plik wejściowy
        // pod innym adresem (bez ?ver=), przeglądarka wykonuje go drugi raz i każda obsługa zdarzeń zadziała podwójnie.
        manualChunks(id) { if (/src\/scripts\/(analytics|explore)\.ts$/.test(id) || id.includes('preload-helper')) return 'core'; },
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (a) => (a.names?.[0] || a.name || '').endsWith('.css') ? 'famur-gearo-landing.css' : 'fonts/[name][extname]',
      },
    },
  },
});
