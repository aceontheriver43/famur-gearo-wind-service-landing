<?php
/** Użycie: php render.php <pl|en> [theme-style]  → pełny dokument HTML na standardowym wyjściu. */
require __DIR__ . '/wp-stubs.php';
$lang = $argv[1] ?? 'pl';
$plugin = dirname(__DIR__) . '/famur-gearo-landing';
$seed = json_decode(file_get_contents($plugin . '/data/seed-' . $lang . '.json'), true);
$other = $lang === 'pl' ? 'en' : 'pl';
$seed['fg_alt_url'] = $GLOBALS['fg_origin'] . "/$other/";
$GLOBALS['fg_seed'] = $seed;
$GLOBALS['fg_permalink'] = $GLOBALS['fg_origin'] . "/$lang/";
foreach (array_slice($argv, 2) as $arg) { if (preg_match('/^opt:(\w+)=(.*)$/', $arg, $m)) $GLOBALS['fg_options']['famur_gearo_settings'][$m[1]] = $m[2]; }

require $plugin . '/famur-gearo-landing.php';
// Zasoby „motywu”, które wtyczka ma wyłączyć na tej stronie
add_action('wp_enqueue_scripts', function () { wp_enqueue_style('theme-style', '/theme/style.css'); wp_enqueue_script('theme-js', '/theme/app.js'); }, 5);
do_action('template_redirect');
do_action('wp_enqueue_scripts');
include $plugin . '/templates/page-famur-gearo-landing.php';
