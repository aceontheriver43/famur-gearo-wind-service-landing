<?php
/**
 * Plugin Name:       FAMUR Gearo – Wind Service Landing
 * Description:       Strona docelowa usług serwisowych dla energetyki wiatrowej (PL/EN): szablon strony, pola ACF, animacja rozbierania turbiny (SVG), formularz zapytania.
 * Version:           0.1.0
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Text Domain:       famur-gearo-landing
 *
 * Wymaga: Advanced Custom Fields PRO (pola typu Repeater). Zasoby JS/CSS ładują się wyłącznie na stronach z szablonem
 * „FAMUR Gearo – Landing”. Wersja z prototypu: patrz wordpress/migration-guide.md.
 */
defined('ABSPATH') || exit;

if (!defined('FAMUR_GEARO_VERSION')) define('FAMUR_GEARO_VERSION', '0.1.0');
if (!defined('FAMUR_GEARO_DIR')) define('FAMUR_GEARO_DIR', plugin_dir_path(__FILE__));
if (!defined('FAMUR_GEARO_URL')) define('FAMUR_GEARO_URL', plugin_dir_url(__FILE__));
const FAMUR_GEARO_TEMPLATE = 'famur-gearo-landing.php';

require_once FAMUR_GEARO_DIR . 'inc/helpers.php';
require_once FAMUR_GEARO_DIR . 'inc/content.php';
require_once FAMUR_GEARO_DIR . 'inc/head.php';
require_once FAMUR_GEARO_DIR . 'inc/seed.php';
if (is_admin()) require_once FAMUR_GEARO_DIR . 'inc/settings.php';

/** Szablon strony dostępny w edytorze bez kopiowania plików do motywu. */
add_filter('theme_page_templates', function (array $templates) {
    $templates[FAMUR_GEARO_TEMPLATE] = 'FAMUR Gearo – Landing (wtyczka)';
    return $templates;
});
add_filter('template_include', function ($template) {
    if (is_singular('page') && get_page_template_slug() === FAMUR_GEARO_TEMPLATE) {
        return FAMUR_GEARO_DIR . 'templates/page-famur-gearo-landing.php';
    }
    return $template;
});

/** Pola ACF ładowane z plików JSON wtyczki (wersjonowane razem z kodem, bez edycji w panelu). */
add_filter('acf/settings/load_json', function (array $paths) {
    $paths[] = FAMUR_GEARO_DIR . 'acf-json';
    return $paths;
});

function fg_is_landing_request(): bool {
    return is_singular('page') && get_page_template_slug() === FAMUR_GEARO_TEMPLATE;
}

/** Zasoby tylko na stronie z szablonem. Domyślnie wyłącza style i skrypty motywu/wtyczek: ich selektory elementów nadpisywałyby reset w #famur-gearo-landing. */
add_action('wp_enqueue_scripts', function () {
    if (!fg_is_landing_request()) return;
    $dist = FAMUR_GEARO_DIR . 'assets/dist/';
    $ver = file_exists($dist . 'famur-gearo-landing.js') ? (string) filemtime($dist . 'famur-gearo-landing.js') : FAMUR_GEARO_VERSION;
    wp_enqueue_style('famur-gearo-landing', FAMUR_GEARO_URL . 'assets/dist/famur-gearo-landing.css', [], $ver);
    wp_enqueue_script('famur-gearo-landing', FAMUR_GEARO_URL . 'assets/dist/famur-gearo-landing.js', [], $ver, true);
}, 10);

add_action('wp_enqueue_scripts', function () {
    if (!fg_is_landing_request() || !apply_filters('famur_gearo_isolate_assets', true)) return;
    $keep = ['famur-gearo-landing', 'admin-bar'];
    foreach (['wp_styles', 'wp_scripts'] as $getter) {
        $deps = $getter();
        foreach ((array) $deps->queue as $handle) {
            if (!in_array($handle, $keep, true)) {
                $getter === 'wp_styles' ? wp_dequeue_style($handle) : wp_dequeue_script($handle);
            }
        }
    }
}, 999);

/** Skrypt wejściowy jest modułem ES (dynamiczne importy animacji). */
add_filter('script_loader_tag', function ($tag, $handle, $src) {
    if ($handle !== 'famur-gearo-landing') return $tag;
    return '<script type="module" src="' . esc_url($src) . '" id="famur-gearo-landing-js"></script>' . "\n";
}, 10, 3);

/** Ograniczenie zbędnych elementów <head> na tej stronie (emoji, osadzanie, linki REST). */
add_action('template_redirect', function () {
    if (!fg_is_landing_request()) return;
    remove_action('wp_head', 'print_emoji_detection_script', 7);
    remove_action('wp_print_styles', 'print_emoji_styles');
    remove_action('wp_head', 'wp_generator');
    remove_action('wp_head', 'wlwmanifest_link');
    remove_action('wp_head', 'rsd_link');
    remove_action('wp_head', 'wp_oembed_add_discovery_links');
    remove_action('wp_head', 'wp_oembed_add_host_js');
    if (!fg_seo_plugin_active()) {
        remove_action('wp_head', 'rel_canonical');
        remove_action('wp_head', 'wp_robots'); // robots wypisuje fg_head()
    }
});

/** Informacja w panelu, gdy brakuje ACF PRO. */
add_action('admin_notices', function () {
    if (!current_user_can('activate_plugins') || class_exists('ACF_Pro') || (function_exists('acf_get_setting') && acf_get_setting('pro'))) return;
    echo '<div class="notice notice-warning"><p><strong>FAMUR Gearo LP:</strong> do edycji treści potrzebny jest Advanced Custom Fields PRO (pola Repeater).</p></div>';
});
