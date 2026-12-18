# Migracja strony FAMUR Gearo – Wind Service Landing do WordPressa (famur.com)

Dokument opisuje, jak przenieść stronę z prototypu (Astro, GitHub Pages) do WordPressa bez Node.js na serwerze produkcyjnym.
Pakiet jest w katalogu `wordpress/`. **Nie był uruchamiany na prawdziwej instalacji WordPress, ACF ani Contact Form 7** – patrz sekcja „Ograniczenia i co sprawdzić na stagingu”.

## 1. Co zawiera pakiet

| Element | Lokalizacja | Rola |
| --- | --- | --- |
| Wtyczka | `wordpress/famur-gearo-landing/` | Szablon strony, pola ACF, ustawienia, import treści, zasoby JS/CSS, SEO, JSON-LD, GTM |
| Szablon strony | `templates/page-famur-gearo-landing.php` | Samodzielny dokument HTML (bez nagłówka i stopki motywu), rejestrowany jako „FAMUR Gearo – Landing (wtyczka)” |
| Części szablonu | `template-parts/*.php` | Po jednej na sekcję; wierne odwzorowanie komponentów Astro |
| Pola ACF | `acf-json/group_famur_gearo_*.json` (13 grup, 247 pól) | Ładowane z pliku (Local JSON), przypisane do szablonu strony |
| Dane niezależne od języka | `data/structure.json`, `data/section-ids.json`, `data/assets.json` | Identyfikatory, powiązania problem → usługa, hotspoty, platformy turbin, metadane realizacji |
| Treści startowe | `data/seed-pl.json`, `data/seed-en.json` | Teksty z prototypu w formacie pól ACF (import jednym poleceniem) |
| Skompilowane zasoby | `assets/dist/` (powstają w `npm run build:wp`) | `famur-gearo-landing.js/.css`, fragmenty `chunks/` (animacja SVG, GSAP), rysunki `assets/art/`, czcionki |
| Zdjęcia | `assets/img/` (powstają w `npm run build:wp`) | Część zatwierdzona, część nie – patrz sekcja 8 |
| Szablon formularza | `wordpress/cf7-form-template.txt` | Pola i treść e-maila dla Contact Form 7 |
| Generator | `wordpress/tools/generate.mjs` | Z `src/i18n/*/landing.json` i `src/data/*` tworzy pola ACF, schemat, dane i ikony |
| Testy | `wordpress/tests/` | `npm run test:wp` (patrz sekcja 12) |

## 2. Wymagania

- WordPress 6.2+, PHP 7.4+ (kod sprawdzony składniowo tylko na PHP CLI w środowisku prototypu).
- **Advanced Custom Fields PRO** (pola typu Repeater). Wersja darmowa nie wystarczy.
- Contact Form 7 – tylko jeśli formularz ma wysyłać wiadomości przez CF7 (adapter domyślny). Alternatywa: własny endpoint JSON po stronie serwera.
- Do zbudowania zasobów: Node.js 22 + npm, **na maszynie deweloperskiej lub w CI**, nie na serwerze produkcyjnym.
- Wtyczka językowa (Polylang / WPML) jest opcjonalna. Bez niej wystarczą dwie osobne strony i pole „Adres drugiej wersji językowej”.

## 3. Budowanie paczki

```bash
npm ci
npm run build:wp          # zasoby → wordpress/famur-gearo-landing/assets/ (dist + img + logo + og + favicon)
npm run test:wp           # opcjonalnie: testy pakietu (wymaga PHP CLI, Chrome i Playwright)
cd wordpress && zip -r famur-gearo-landing.zip famur-gearo-landing -x "*.DS_Store"
```

Gdy zmienisz teksty w `src/i18n/{pl,en}/landing.json` albo dane w `src/data/structure.json`, przed budowaniem uruchom `npm run wp:generate`. Odświeża pola ACF, schemat, treści startowe i dane wtyczki. Pliki w `acf-json/` są generowane: nie edytuj ich ręcznie.

## 4. Instalacja (najpierw staging)

1. Zainstaluj i aktywuj **ACF PRO**, następnie wtyczkę z paczki (Wtyczki → Dodaj nową → Wyślij wtyczkę).
2. Utwórz dwie strony: polską i angielską. Slug i adres ustal z zespołem SEO; w prototypie są to `/pl/` i `/en/`. Każdej wybierz szablon **„FAMUR Gearo – Landing (wtyczka)”** i zapisz jako szkic.
3. Wczytaj treści startowe, osobno dla każdej strony:
   - panel: Ustawienia → **FAMUR Gearo LP** → „Treści startowe” (wybierz stronę i język; bez zaznaczenia „Nadpisz” import nie zastąpi istniejących treści),
   - albo WP-CLI: `wp famur-gearo seed <ID_strony> --lang=pl` (dla angielskiej `--lang=en`; `--force` nadpisuje).
4. W edytorze strony sprawdź pola ACF. W grupie „Ustawienia ogólne, SEO i teksty interfejsu” ustaw język strony (`pl`/`en`) i, jeśli nie używasz Polylang/WPML, adres drugiej wersji językowej.
5. Ustawienia → FAMUR Gearo LP: zostaw środowisko **Testowe** i formularz **Demo**, dopóki nie zakończysz sekcji 10.
6. Podejrzyj strony. Zwróć uwagę, że szablon jest samodzielnym dokumentem: nagłówek i stopka motywu się nie pojawią (strona ma własny nagłówek i stopkę).

## 5. Pola ACF a sekcje strony

Edytowalne są wszystkie teksty. Struktura (identyfikatory, powiązania, kolejność) jest w `data/structure.json` i zmienia się kodem, nie w panelu.

| Grupa ACF | Pola najwyższego poziomu | Sekcja / element strony |
| --- | --- | --- |
| Ustawienia ogólne, SEO i teksty interfejsu | `fg_lang`, `fg_alt_url`, `meta`, `ui`, `nav`, `footer`, `cta_prefill`, `schema` | `<head>` (title, description, OG), przełącznik języka, nawigacja, stopka, etykiety interfejsu, wstępne wypełnienia formularza z przycisków CTA, dane JSON-LD |
| Hero | `hero` | Sekcja 1: nagłówek, lead, przyciski, etykiety sceny |
| Wskaźniki zaufania | `trust` | Sekcja 2: pasek zaufania (5 pozycji) |
| Selektor problemu | `problem` | Sekcja 3: 8 problemów i ich opisy |
| Interaktywna turbina | `journey` | Sekcja 4: 12 stanów podróży i 8 hotspotów |
| Usługi (historie i katalog) | `stories`, `catalogue` | Sekcje 5–10: sześć historii (remonty, wały główne, up-tower, wymiana komponentów, diagnostyka, łopaty); sekcja 11: katalog 16 usług w 5 grupach |
| Platformy turbin | `platforms` | Sekcja 12: filtr i wyszukiwarka (lista platform w `structure.json`) |
| Technologia i zaplecze | `technology` | Sekcja 13 |
| GearoX 2.0 | `gearox` | Sekcja 14. Treść z opublikowanego folderu OZE; stwierdzenie „pierwsza polska przekładnia główna” wymaga potwierdzenia przez FAMUR, a sekcja jest zawsze renderowana (usuń lub zmień treść przed wdrożeniem, jeśli niepotwierdzone) |
| Realizacje | `cases` | Sekcja 15: 8 realizacji bez nazw klientów |
| Dlaczego FAMUR Gearo | `why` | Sekcja 16 |
| FAQ | `faq` | Sekcja 17 |
| Kontakt i formularz | `contact` | Sekcja 18: dane kontaktowe, etykiety pól, komunikaty, zgoda RODO |

Pełny wykaz pól: `wordpress/famur-gearo-landing/data/field-schema.json` (nazwy), `acf-json/` (typy i etykiety).

## 6. Ustawienia wtyczki

Wartość ustawienia wybierana jest w kolejności: stała w `wp-config.php` → opcja w panelu → wartość domyślna → filtr `famur_gearo_setting_{klucz}`.

| Klucz (stała `FAMUR_GEARO_<KLUCZ>`) | Domyślnie | Znaczenie |
| --- | --- | --- |
| `site_env` | `test` | `test`: noindex i baner wersji testowej. `production`: usuwa oba |
| `form_mode` | `demo` | `demo`: walidacja bez wysyłki i komunikat demonstracyjny (zdarzenie `form_submit_demo`, nigdy `form_submit_success`). `live`: wysyła przez adapter |
| `form_adapter` | `cf7` | `cf7` (REST Contact Form 7) albo `generic-json` (własny endpoint) |
| `cf7_form_id` | puste | ID formularza CF7 |
| `form_endpoint` | puste | Adres endpointu po stronie serwera (tylko `generic-json`); w kodzie strony nie ma kluczy API |
| `gtm_id` | puste | Format `GTM-XXXXXXX`; puste = GTM nie jest ładowany (`dataLayer` działa) |
| `emergency_phone` | puste | Pokazywany dopiero po potwierdzeniu numeru (brak potwierdzenia w materiałach) |
| `privacy_url` | puste | Adres polityki prywatności (do uzupełnienia) |
| `email`, `phone` | z materiałów publicznych | Do weryfikacji przez FAMUR (dokumentacja robocza) |

## 7. Formularz (Contact Form 7)

1. Contact Form 7 → Dodaj nowy → wklej zawartość z `wordpress/cf7-form-template.txt` (formularz i wiadomość e-mail), uzupełnij odbiorcę i nadawcę.
2. Wpisz ID formularza w ustawieniach wtyczki. Strona wysyła dane na `…/wp-json/contact-form-7/v1/contact-forms/{id}/feedback` razem z `_wpcf7_unit_tag`.
3. Zostaw **tryb Demo**. Na stagingu najpierw sprawdź wysyłkę przełączając na `live` tylko tam, gdzie mail trafia do osoby testującej.
4. Komunikat sukcesu strona pokazuje wyłącznie wtedy, gdy odpowiedź CF7 ma status `mail_sent`; w trybie demo pokazuje komunikat, że formularz jest w trybie demonstracyjnym i nic nie wysłał.
5. Antyspam: pole-pułapka (`website`) i minimalny czas wypełnienia są w kodzie; dodaj CAPTCHA/Turnstile po decyzji FAMUR (klucze w ustawieniach WordPressa, nie w szablonie).
6. Załączniki: CF7 przyjmuje jeden plik na tag, a strona pozwala wybrać kilka. Do decyzji, czy w pierwszym wdrożeniu przyjmujemy pliki.
7. Do ustalenia z FAMUR: kto odbiera zapytania, SLA odpowiedzi, integracja z CRM i polityka prywatności (RODO).

## 8. Zdjęcia: nie publikuj niezatwierdzonych

W `src/data/assets.json` 10 zdjęć i pasek z logotypami Funduszy Europejskich ma status `approved` (opublikowane foldery FAMUR; prawa fotografa i zgody na wizerunek nie były weryfikowane). Pozostałe zdjęcia (w tym wszystkie z osobami) oraz obraz og:image mają status `pending-approval` i wymagają zgody FAMUR (zdjęcia z osobami także zgody na wizerunek). Skrypt `npm run build:wp` kopiuje wszystkie do `assets/img/` **na potrzeby wewnętrznego stagingu**.

Przed publicznym wdrożeniem:

- uzyskaj zgodę FAMUR i zmień status na `approved` w `src/data/assets.json`, albo
- podmień zdjęcia na zatwierdzone (ta sama nazwa pliku i szerokości) albo użyj filtra `famur_gearo_image_url` (`apply_filters('famur_gearo_image_url', $url, $id, $width)`), albo
- usuń katalog `assets/img/` z paczki. Wtyczka w wersji PHP **nie ma jeszcze trybu pól zastępczych** (wersja Astro ma: `PUBLIC_IMAGE_MODE=placeholder`), więc brakujące pliki dałyby uszkodzone obrazki.

## 9. SEO, języki i zasoby

- **Tytuł, opis, canonical, Open Graph:** jeśli aktywny jest Yoast, Rank Math albo SEOPress, odpowiadają za nie te wtyczki, a wtyczka FAMUR dokłada tylko hreflang i JSON-LD. Filtr `famur_gearo_force_own_seo_meta` (zwróć `true`) wymusza własne znaczniki.
- **hreflang:** pole „Adres drugiej wersji językowej”, a jeśli puste, Polylang, a potem WPML. Bez żadnego z nich w nagłówku nie ma pary hreflang, więc ustaw pole ręcznie. Przełącznik języka kieruje do odpowiadającej sekcji.
- **JSON-LD:** Organization, Service, FAQPage. Adres w Organization jest wpisany w kodzie (`inc/head.php`) i wymaga potwierdzenia przez FAMUR (kontakt i adres).
- **Mapa strony i robots:** zarządzane przez WordPress lub wtyczkę SEO; wersja testowa ma `noindex`, który **nie jest zabezpieczeniem dostępu**.
- **Izolacja od motywu:** na tej stronie wyłączane są style i skrypty motywu i innych wtyczek (ich selektory elementów psułyby reset w `#famur-gearo-landing`). Wyłączysz to filtrem `famur_gearo_isolate_assets` (`false`). Zasoby ładują się wyłącznie na stronach z tym szablonem, a skrypt wejściowy dostaje `type="module"`.
- **Cache i optymalizatory:** wyklucz skrypty modułowe z łączenia i opóźniania (WP Rocket, Autoptimize, LiteSpeed itp.), bo animacja ładuje się dynamicznie z `assets/dist/chunks/`.
- **Czcionki:** Plus Jakarta Sans jest hostowana lokalnie (`assets/dist/fonts/`), bez połączeń z Google Fonts.

## 10. Lista kontrolna przejścia na produkcję

- [ ] Zatwierdzone zdjęcia i zgody na wizerunek (sekcja 8); status `approved`; `npm run check:assets:strict` przechodzi dla paczki.
- [ ] Zatwierdzone teksty (marketing, sprzedaż) i niepotwierdzone wartości usunięte lub potwierdzone: lista w dokumentacji roboczej.
- [ ] Brandbook FAMUR Gearo sprawdzony na stagingu (prototyp **nie deklaruje zgodności**, bo brandbooka nie dostarczono).
- [ ] Polityka prywatności i treść zgody (RODO), adres w ustawieniach.
- [ ] Formularz: odbiorca, adres nadawcy, SPF/DKIM, test dostarczenia, CAPTCHA, retencja zgłoszeń, ewentualny CRM.
- [ ] GTM/GA4: identyfikator kontenera, banner zgód (Consent Mode), brak danych osobowych w zdarzeniach (plan analityki w dokumentacji roboczej).
- [ ] Numer linii awaryjnej 24/7 tylko jeśli potwierdzony; w przeciwnym razie zostaje puste.
- [ ] Adresy `/pl/` i `/en/`, przekierowania, hreflang w obu stronach, test w Search Console.
- [ ] Przełącz `site_env` na `production` (usuwa noindex i baner) – dopiero po punktach powyżej.
- [ ] Pomiar po wdrożeniu: Core Web Vitals w danych terenowych, test na urządzeniach i czytnikach ekranu.

## 11. Cofnięcie zmian

Wtyczka niczego nie zapisuje poza polami ACF stron z szablonem i opcją `famur_gearo_settings`. Cofnięcie: zmień szablon strony, wyłącz wtyczkę (strona przestaje być dostępna w tej postaci), a opcję usuń poleceniem `wp option delete famur_gearo_settings`.

## 12. Testy pakietu i ograniczenia

`npm run test:wp` uruchamia 12 kontroli (wynik w `reports/wordpress-test-report.json`):

- składnia PHP wszystkich plików,
- zgodność treści: pola ACF (z treści startowych oraz po imporcie `fg_seed_post`) odtwarzają `landing.json` dla PL i EN,
- każde pole ze schematu ma odpowiednik w `acf-json/`,
- pakiet JS: żaden fragment nie importuje pliku wejściowego (brak podwójnej inicjalizacji),
- HTML wyrenderowany z PHP jest identyczny z HTML-em z Astro (po normalizacji adresów zasobów, bez JavaScriptu, PL i EN),
- pełny zestaw 31 testów e2e na stronach wyrenderowanych z PHP,
- tryb produkcyjny (brak noindex i banera, GTM tylko z poprawnym ID, formularz `live` z endpointem CF7),
- izolacja zasobów motywu.

### Ograniczenia i co sprawdzić na stagingu

- Testy działają na **atrapach** funkcji WordPressa i ACF (`wordpress/tests/wp-stubs.php`), nie na prawdziwym WordPressie. Nie sprawdzono: działania pól w panelu ACF (w tym Repeater i Local JSON), przycisku importu w ustawieniach, wtyczek SEO, Polylang/WPML, CF7, buforowania i optymalizatorów.
- Importowanie (`update_field` na kluczach pól, w tym grupy i powtarzalne wiersze) działa według dokumentacji ACF, ale nie zostało uruchomione z ACF.
- Struktura w `data/structure.json` (platformy, powiązania problem → usługa, hotspoty, metadane realizacji) nie jest edytowalna w panelu.
- Szablon pomija nagłówek i stopkę motywu, a więc także menu serwisu famur.com; czy to akceptowalne, trzeba uzgodnić z działem marketingu.
- Wtyczka w wersji PHP nie ma trybu pól zastępczych dla zdjęć (sekcja 8).
- Wymiary i wydajność (Lighthouse) zmierzono na wersji Astro bez GPU. Na WordPressie wynik zależy od serwera, cache i dodatków.
