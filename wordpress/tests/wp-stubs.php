<?php
/**
 * Minimalne atrapy funkcji WordPressa i ACF, wystarczające do uruchomienia szablonów w PHP CLI.
 * To NIE jest WordPress: test sprawdza logikę wtyczki (składanie treści, szablony, nagłówek, zasoby), a nie integrację z ACF i panelem.
 */
define('ABSPATH', __DIR__ . '/');
$GLOBALS['fg_hooks'] = ['a' => [], 'f' => []];
$GLOBALS['fg_enqueued'] = ['style' => [], 'script' => []];
$GLOBALS['fg_options'] = [];
$GLOBALS['fg_seed'] = [];
$GLOBALS['fg_origin'] = getenv('FG_ORIGIN') ?: 'http://127.0.0.1:4322';
$GLOBALS['fg_permalink'] = '';

function add_action($h, $cb, $p = 10, $n = 1) { $GLOBALS['fg_hooks']['a'][$h][$p][] = $cb; }
function add_filter($h, $cb, $p = 10, $n = 1) { $GLOBALS['fg_hooks']['f'][$h][$p][] = [$cb, $n]; }
function remove_action($h, $cb, $p = 10) { if (isset($GLOBALS['fg_hooks']['a'][$h][$p])) { $GLOBALS['fg_hooks']['a'][$h][$p] = array_filter($GLOBALS['fg_hooks']['a'][$h][$p], fn($x) => $x !== $cb); } }
function do_action($h, ...$args) {
    $l = $GLOBALS['fg_hooks']['a'][$h] ?? []; ksort($l);
    foreach ($l as $cbs) foreach ($cbs as $cb) $cb(...$args);
}
function apply_filters($h, $v, ...$args) {
    $l = $GLOBALS['fg_hooks']['f'][$h] ?? []; ksort($l);
    foreach ($l as $cbs) foreach ($cbs as [$cb, $n]) $v = $cb($v, ...array_slice($args, 0, max(0, $n - 1)));
    return $v;
}
function esc_html($s) { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_attr($s) { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_url($s) { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function esc_url_raw($s) { return (string) $s; }
function wp_json_encode($d, $f = 0) { return json_encode($d, $f); }
function get_option($k, $d = false) { return $GLOBALS['fg_options'][$k] ?? $d; }
function get_field($name, $id = null) { return $GLOBALS['fg_seed'][$name] ?? null; }
function get_permalink($id = 0) { return $GLOBALS['fg_permalink']; }
function get_the_ID() { return 42; }
function home_url($p = '') { return $GLOBALS['fg_origin'] . $p; }
function trailingslashit($s) { return rtrim($s, '/\\') . '/'; }
function rest_url($p = '') { return $GLOBALS['fg_origin'] . '/wp-json/' . $p; }
function plugin_dir_path($f) { return dirname($f) . '/'; }
function plugin_dir_url($f) { return '/wp-content/plugins/famur-gearo-landing/'; }
function is_singular($t = '') { return true; }
function is_admin() { return false; }
function get_page_template_slug() { return 'famur-gearo-landing.php'; }
function bloginfo($s) { echo 'UTF-8'; }
function body_class($c = '') { echo 'class="' . esc_attr($c) . '"'; }
function wp_body_open() {}
function wp_enqueue_style($h, $src, $deps = [], $ver = false) { $GLOBALS['fg_enqueued']['style'][$h] = [$src, $ver]; }
function wp_enqueue_script($h, $src, $deps = [], $ver = false, $foot = false) { $GLOBALS['fg_enqueued']['script'][$h] = [$src, $ver]; }
function wp_dequeue_style($h) { unset($GLOBALS['fg_enqueued']['style'][$h]); }
function wp_dequeue_script($h) { unset($GLOBALS['fg_enqueued']['script'][$h]); }
function wp_styles() { return (object) ['queue' => array_keys($GLOBALS['fg_enqueued']['style'])]; }
function wp_scripts() { return (object) ['queue' => array_keys($GLOBALS['fg_enqueued']['script'])]; }
function wp_head() {
    do_action('wp_head');
    foreach ($GLOBALS['fg_enqueued']['style'] as $h => [$src, $ver]) echo "<link rel='stylesheet' id='" . esc_attr($h) . "-css' href='" . esc_attr($src . ($ver ? "?ver=$ver" : '')) . "' media='all' />\n";
}
function wp_footer() {
    foreach ($GLOBALS['fg_enqueued']['script'] as $h => [$src, $ver]) {
        $u = $src . ($ver ? "?ver=$ver" : '');
        echo apply_filters('script_loader_tag', "<script src='" . esc_attr($u) . "' id='$h-js'></script>\n", $h, $u);
    }
}
