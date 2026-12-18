<?php
/**
 * Funkcje pomocnicze: ustawienia, atrybuty HTML, ikony, zdjęcia, części szablonu.
 * Wszystkie dane wyjściowe są escapowane w miejscu użycia (esc_html, esc_attr, esc_url).
 */
defined('ABSPATH') || exit;

/** Ustawienie: stała FAMUR_GEARO_<KLUCZ> w wp-config.php → opcja z panelu → wartość domyślna → filtr. */
function fg_setting(string $key, $default = '') {
    static $opts = null;
    if ($opts === null) {
        $opts = get_option('famur_gearo_settings', []);
        if (!is_array($opts)) $opts = [];
    }
    $const = 'FAMUR_GEARO_' . strtoupper($key);
    if (defined($const)) $value = constant($const);
    elseif (isset($opts[$key]) && $opts[$key] !== '') $value = $opts[$key];
    else $value = $default;
    return apply_filters("famur_gearo_setting_{$key}", $value);
}

/** Wersja testowa: noindex, baner, uwaga przy realizacjach. Domyślnie TAK (bezpieczniej: nic nie jest indeksowane przypadkiem). */
function fg_is_test_env(): bool {
    return fg_setting('site_env', 'test') !== 'production';
}

/** Tablica ustawień, odpowiednik obiektu `config` z wersji Astro. */
function fg_config(): array {
    $phone = (string) fg_setting('phone', '+48 32 359 63 00');
    return [
        'formMode'       => fg_setting('form_mode', 'demo') === 'live' ? 'live' : 'demo',
        'formAdapter'    => fg_setting('form_adapter', 'cf7') === 'generic-json' ? 'generic-json' : 'cf7',
        'formEndpoint'   => fg_form_endpoint(),
        'unitTag'        => fg_cf7_unit_tag(),
        'gtmId'          => (string) fg_setting('gtm_id', ''),
        'emergencyPhone' => (string) fg_setting('emergency_phone', ''),
        'privacyUrl'     => (string) fg_setting('privacy_url', ''),
        'email'          => (string) fg_setting('email', 'famur@famur.com'),
        'phone'          => $phone,
        'phoneHref'      => preg_replace('/[^+\d]/', '', $phone),
    ];
}

function fg_cf7_unit_tag(): string {
    $id = (int) fg_setting('cf7_form_id', 0);
    return $id > 0 ? sprintf('wpcf7-f%d-p%d-o1', $id, (int) get_the_ID()) : '';
}

/** Adres przyjmujący zapytania. CF7: REST API wtyczki Contact Form 7; generic-json: własny adres (tylko po stronie serwera, bez kluczy w kodzie). */
function fg_form_endpoint(): string {
    if (fg_setting('form_mode', 'demo') !== 'live') return '';
    if (fg_setting('form_adapter', 'cf7') === 'generic-json') return (string) fg_setting('form_endpoint', '');
    $id = (int) fg_setting('cf7_form_id', 0);
    return $id > 0 ? rest_url("contact-form-7/v1/contact-forms/{$id}/feedback") : '';
}

/** Atrybuty HTML: null/false pomijane, true → sam atrybut, reszta escapowana. */
function fg_attrs(array $a): string {
    $o = '';
    foreach ($a as $k => $v) {
        if ($v === null || $v === false) continue;
        if ($v === true) { $o .= ' ' . $k; continue; }
        $o .= ' ' . $k . '="' . esc_attr((string) $v) . '"';
    }
    return $o;
}

/** Odnośnik do kotwicy na stronie (#id) albo adresu zewnętrznego. */
function fg_href(string $href): string {
    return $href !== '' && $href[0] === '#' ? esc_attr($href) : esc_url($href);
}

/** Wartość z zagnieżdżonej tablicy po ścieżce "a.b.c". */
function fg_get($arr, string $path, $default = '') {
    foreach (explode('.', $path) as $p) {
        if (!is_array($arr) || !array_key_exists($p, $arr)) return $default;
        $arr = $arr[$p];
    }
    return $arr;
}

function fg_icon(string $name, string $class = ''): string {
    static $paths = null;
    if ($paths === null) $paths = require FAMUR_GEARO_DIR . 'inc/icons.php';
    $d = $paths[$name] ?? $paths['scope'];
    return '<svg class="' . esc_attr(trim('famur-gearo-icon ' . $class)) . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' . esc_attr($d) . '" /></svg>';
}

function fg_assets_manifest(): array {
    static $m = null;
    if ($m === null) $m = json_decode(file_get_contents(FAMUR_GEARO_DIR . 'data/assets.json'), true)['images'] ?? [];
    return $m;
}

function fg_image_meta(string $id): ?array {
    $m = fg_assets_manifest();
    return $m[$id] ?? null;
}

/** Zdjęcie responsywne (WebP z katalogu wtyczki). Adres można podmienić filtrem famur_gearo_image_url (np. na plik z biblioteki mediów). */
function fg_picture(string $lang, string $id, array $o = []): string {
    $meta = fg_image_meta($id);
    if (!$meta) return '';
    $widths = $meta['widths']; sort($widths);
    $largest = end($widths);
    $url = function (int $w) use ($id) {
        return apply_filters('famur_gearo_image_url', FAMUR_GEARO_URL . "assets/img/{$id}-{$w}.webp", $id, $w);
    };
    $srcset = implode(', ', array_map(fn($w) => $url($w) . " {$w}w", $widths));
    $attrs = [
        'class' => trim('famur-gearo-pic ' . ($o['class'] ?? '')),
        'src' => $url($largest), 'srcset' => $srcset, 'sizes' => $o['sizes'] ?? '(min-width: 900px) 50vw, 100vw',
        'width' => $largest, 'height' => (int) round($largest / $meta['ratio']),
        'alt' => $o['alt'] ?? ($meta['alt'][$lang] ?? ''),
        'loading' => $o['loading'] ?? 'lazy', 'decoding' => 'async', 'fetchpriority' => $o['fetchpriority'] ?? null,
        'data-asset' => $id, 'data-asset-status' => $meta['status'],
    ];
    return '<img' . fg_attrs($attrs) . ' />';
}

/** Wczytuje część szablonu z template-parts/ i udostępnia jej zmienne. */
function fg_part(string $name, array $vars = []): void {
    $file = FAMUR_GEARO_DIR . 'template-parts/' . $name . '.php';
    if (!is_readable($file)) return;
    extract($vars, EXTR_SKIP);
    include $file;
}

/** JSON bezpieczny do osadzenia w <script> i w atrybucie. */
function fg_json($data): string {
    return wp_json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}
