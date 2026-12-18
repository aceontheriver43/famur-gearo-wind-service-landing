# FAMUR Gearo – Wind Service Experience (landing page)

Jednostronicowa strona usług serwisowych dla energetyki wiatrowej (PL i EN) z przewijaną animacją „rozbieranie turbiny”, zbudowaną z rysunków technicznych układu napędowego turbiny wiatrowej. Cel: zapytania ofertowe B2B (ścieżka: problem → rozwiązanie → kompetencje → dowody → zaufanie → kontakt).

**Status: działający prototyp.** Wdrożenie testowe na GitHub Pages uruchamia się ręcznie (patrz „Wdrożenie testowe na GitHub Pages”); samo repozytorium nie oznacza, że strona jest opublikowana. Użyto zdjęć z opublikowanych folderów FAMUR, pozostałe czekają na zgodę (patrz „Materiały i poufność”). Brandbook FAMUR Gearo nie został dostarczony, więc prototyp **nie deklaruje zgodności z brandbookiem** (użyto palety i fontu z briefu oraz niezmienionych logotypów z projektu).

## Najważniejsze cechy

- Astro 5 (statyczny HTML) + TypeScript, GSAP + ScrollTrigger; animacja to inline SVG (rysunki liniowe), bez WebGL i bez Three.js.
- Dwa statyczne, indeksowalne adresy: `/pl/` i `/en/` (przełącznik języka prowadzi do odpowiadającej sekcji). Treści w JSON osobno dla każdego języka.
- Animacja przewijana: 12 stanów, odwracalna, nie blokuje przewijania ani dostępu do oferty i formularza; kamera przesuwa się po rysunku, a części (łopaty, wał główny, śruby, przekładnia) rozsuwają się wzdłuż osi napędu; hotspoty i podpisy; wersja statyczna na słabym sprzęcie, przy oszczędzaniu danych, błędzie pobrania rysunku i `prefers-reduced-motion`. Rysunki (`public/assets/art/`) dostarczył użytkownik; ze strony nie korzystamy z żadnych danych technicznych z materiałów towarzyszących (moc, wymiary, model turbiny), tylko z samych rysunków. Opisy części (stopień planetarny, układ smarowania, wał wyjściowy) są odczytem z rysunku i **wymagają weryfikacji przez inżyniera FAMUR Gearo**; rozsunięcie części jest schematyczne.
- Pełna treść w HTML bez JavaScriptu (progressive enhancement).
- Formularz zapytania: w trybie demo nic nie wysyła i nie pokazuje fałszywego sukcesu; adaptery CF7 i JSON; antyspam; zgoda RODO.
- Zdarzenia GTM/GA4 w `dataLayer` bez danych osobowych (plan analityki: dokumentacja robocza poza repozytorium).
- Style z prefiksem `famur-gearo-` ograniczone do kontenera `#famur-gearo-landing`.
- Pakiet do WordPressa (wtyczka, pola ACF, import treści, formularz CF7): `wordpress/`.

## Szybki start

Wymagania: Node.js 22+.

```bash
npm ci
npm run dev                 # serwer deweloperski (http://localhost:4321/pl/)
npm run build               # build lokalny → dist/ (podgląd wewnętrzny: wszystkie zdjęcia widoczne)
npm run preview             # podgląd dist/
```

## Zmienne środowiskowe (`.env.example`)

| Zmienna | Domyślnie | Znaczenie |
| --- | --- | --- |
| `SITE_URL`, `BASE_PATH` | `http://localhost:4321`, `/` | Adres i ścieżka bazowa (GitHub Pages: ustawia workflow) |
| `PUBLIC_SITE_ENV` | `test` | `test`: noindex, baner wersji testowej, `robots.txt` z `Disallow`. `production`: bez nich |
| `PUBLIC_IMAGE_MODE` | `real` | `placeholder`: tylko zdjęcia ze statusem `approved`, reszta to neutralne pola zastępcze |
| `PUBLIC_FORM_MODE` | `demo` | `demo` albo `live` |
| `PUBLIC_FORM_ADAPTER`, `PUBLIC_FORM_ENDPOINT` | `generic-json`, puste | Adapter i endpoint po stronie serwera (w kodzie strony nie ma kluczy API) |
| `PUBLIC_GTM_ID` | puste | Puste = GTM nie jest ładowany (`dataLayer` działa) |
| `PUBLIC_EMERGENCY_PHONE` | puste | Numer linii awaryjnej pokazywany tylko po potwierdzeniu |
| `PUBLIC_PRIVACY_URL` | puste | Adres polityki prywatności |

## Skrypty

| Polecenie | Opis |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run check:i18n` | Zgodność kluczy PL/EN (513/513) |
| `npm run build:test-public` | Build publicznej wersji testowej: noindex, formularz demo, zdjęcia niezatwierdzone jako pola zastępcze, usunięcie ich plików z `dist/` |
| `npm run build:production` | Build z `PUBLIC_SITE_ENV=production` (bez noindex i banera) |
| `npm run check:assets` / `check:assets:strict` | Raport / blokada: niezatwierdzone zdjęcia lub ślady niepublicznych treści w `dist/` |
| `npm run images` | Generuje warianty zdjęć (WebP) z `assets-source/` (lokalnie, katalog nie trafia do repozytorium) |
| `npm run test:e2e` | 31 testów Playwright (wymaga uruchomionego podglądu: `BASE_URL`, `CHROME_PATH`, `PLAYWRIGHT_MODULE`) |
| `npm run lighthouse` | Lighthouse mobile i desktop dla PL i EN (`AUDIT_DIR`, `BASE_URL`, `CHROME_PATH`) |
| `npm run build:wp` | Zasoby JS/CSS i zdjęcia do wtyczki WordPress |
| `npm run wp:generate` | Generuje pola ACF, dane i treści startowe wtyczki z `src/i18n` i `src/data` |
| `npm run test:wp` | 12 testów pakietu WordPress (PHP CLI, atrapy WP/ACF) |

Przykład testów e2e:

```bash
npm run build && (npx astro preview --port 4321 --host 127.0.0.1 &) && sleep 4
PLAYWRIGHT_MODULE=playwright CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
```

## Struktura

```
src/
  components/      sekcje strony (Astro), po jednej na sekcję
  data/            structure.json (dane niezależne od języka), assets.json (rejestr zdjęć i zgód)
  i18n/{pl,en}/    landing.json: wszystkie teksty (osobno dla języka)
  lib/             content.ts (łączenie danych i tekstów), schema.ts (JSON-LD)
  scripts/         zachowania strony (analityka, formularz, selektor, katalog, podróż…); scene/ to niezależny moduł sceny SVG
  styles/          tokens, base, sections, blocks (zmienne CSS, style w zasięgu #famur-gearo-landing)
  pages/           /pl/, /en/, robots.txt, sitemap.xml
public/assets/     logotypy (oryginalne SVG), favicon, og; zdjęcia: do repozytorium trafiają tylko pliki ze statusem approved
scripts/           kontrola materiałów, usuwanie niezatwierdzonych plików, Lighthouse, optymalizacja zdjęć
tests/e2e.mjs      testy Playwright
wordpress/         wtyczka WP, migracja, testy, szablon CF7
.github/workflows/ deploy.yml (ręczne wdrożenie testowe)
```

## Dokumentacja

W repozytorium: `wordpress/migration-guide.md` (migracja do WordPressa, mapowanie pól ACF, lista kontrolna produkcji) i `wordpress/cf7-form-template.txt`.
Dokumentacja robocza (mapa treści i rozbieżności źródeł, rejestr źródeł, strategia UX, plan analityki, wymagania na materiały, raport z testów) jest przechowywana poza publicznym repozytorium.

## Materiały i poufność

- Zdjęcia: 10 zdjęć i pasek z logotypami Funduszy Europejskich pochodzi z opublikowanych folderów FAMUR i ma w `src/data/assets.json` status `approved` (pola `origin` i `approval`). Prawa autorskie fotografa i zgody na wizerunek nie były weryfikowane. Pozostałe zdjęcia (w tym wszystkie z osobami) oraz obraz og:image mają status `pending-approval`: w wersji publicznej są polami zastępczymi, a ich plików nie ma w repozytorium.
- Katalog `assets-source/` oraz niezatwierdzone pliki z `public/assets/img/` i oryginalny obraz og:image są w `.gitignore`: nie trafiają do repozytorium. Lokalnie zostają do podglądu wewnętrznego (`PUBLIC_IMAGE_MODE=real`).
- Strona nie zawiera nazw klientów, kluczy API, danych dostępowych ani identyfikatorów produkcyjnych GTM/GA.
- Po zgodzie FAMUR: zmień status na `approved` w `src/data/assets.json`, usuń odpowiednie wpisy z `.gitignore`, dodaj pliki i zbuduj ponownie.
- Teksty są propozycjami roboczymi do zatwierdzenia; pozycje do potwierdzenia faktów (moc stanowiska prób, aktualność ISO i UDT, „20 zespołów”, GearoX 2.0, kontakt, adres, linia awaryjna) są w dokumentacji roboczej.

## Wdrożenie testowe na GitHub Pages

`.github/workflows/deploy.yml` uruchamia się **tylko ręcznie** (`workflow_dispatch`) i wymaga zaznaczenia potwierdzenia zakresu publikacji. Buduje `npm run build:test-public` z adresem i ścieżką ustawionymi przez GitHub (`SITE_URL`, `BASE_PATH`), usuwa pliki niezatwierdzonych zdjęć, uruchamia `check:assets:strict` (blokada) i publikuje `dist/`.

1. Utwórz puste repozytorium `famur-gearo-wind-service-landing` i wypchnij kod (`git remote add origin …`, `git push -u origin main`).
2. Ustawienia repozytorium → Pages → Source: **GitHub Actions**.
3. Actions → „Deploy test environment (GitHub Pages)” → Run workflow → zaznacz potwierdzenie.
4. Strona będzie pod `https://<właściciel>.github.io/famur-gearo-wind-service-landing/pl/` (i `/en/`).

Uwagi:

- **GitHub Pages bywa publiczne także dla prywatnego repozytorium** (zależy od planu i ustawień organizacji; Pages z prywatnych repozytoriów wymaga płatnego planu). `noindex` i `robots.txt` **nie są zabezpieczeniem dostępu**.
- Wersja testowa ma baner „wersja testowa”, formularz w trybie demo (niczego nie wysyła) i neutralne pola zamiast zdjęć.
- Dopóki wdrożenie się nie wykona (zielony workflow i działający adres), strona **nie jest opublikowana**.

## Znane ograniczenia

- Animacja testowana w Chrome bez GPU (headless); płynność na prawdziwych telefonach i kartach graficznych nie była mierzona (w teście ok. 25 ms/klatkę na komputerze, 22 ms w widoku mobilnym).
- Brak testów z czytnikami ekranu, na prawdziwych urządzeniach i w Safari/Firefox; INP wymaga danych terenowych.
- Pakiet WordPress sprawdzony na atrapach WP/ACF, nie na działającej instalacji.
- Wygląd strony wzorowano na prezentacji sprzedażowej (gradienty, cienkie ikony). Ikony i gradienty są odtworzone własnym kodem, nic nie skopiowano z prezentacji. Brandbooka nadal brak.
- Formularz w trybie `live` wymaga serwerowego endpointu i decyzji o odbiorcy, polityce prywatności i CRM.
