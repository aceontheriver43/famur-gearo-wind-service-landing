<?php
/**
 * Użycie: php texts.php <pl|en> [import] → JSON z treści zrekonstruowanych z pól ACF (do porównania z src/i18n/{pl,en}/landing.json).
 * Tryb "import": pola zaczynają puste, treści trafiają do nich przez fg_seed_post() (atrapa update_field rozwiązuje klucz ACF na nazwę pola).
 */
require __DIR__ . '/wp-stubs.php';
$lang = $argv[1] ?? 'pl';
$mode = $argv[2] ?? 'direct';
$plugin = dirname(__DIR__) . '/famur-gearo-landing';
if ($mode === 'import') {
    $GLOBALS['fg_keymap'] = [];
    foreach (glob($plugin . '/acf-json/*.json') as $f) foreach (json_decode(file_get_contents($f), true)['fields'] as $fl) $GLOBALS['fg_keymap'][$fl['key']] = $fl['name'];
    function update_field($sel, $val, $id = null) {
        if (!isset($GLOBALS['fg_keymap'][$sel])) { fwrite(STDERR, "update_field: nieznany klucz $sel\n"); exit(2); }
        $GLOBALS['fg_seed'][$GLOBALS['fg_keymap'][$sel]] = $val;
        return true;
    }
    $GLOBALS['fg_seed'] = [];
} else {
    $GLOBALS['fg_seed'] = json_decode(file_get_contents($plugin . '/data/seed-' . $lang . '.json'), true);
}
require $plugin . '/famur-gearo-landing.php';
if ($mode === 'import') {
    $first = fg_seed_post(42, $lang);
    if (!is_int($first) || $first < 15) { fwrite(STDERR, 'import: ' . json_encode($first) . "\n"); exit(3); }
    $again = fg_seed_post(42, $lang);                       // druga próba bez nadpisania musi zostać odrzucona
    if (!is_string($again)) { fwrite(STDERR, "import: brak ochrony przed nadpisaniem\n"); exit(4); }
    if (!is_int(fg_seed_post(42, $lang, true))) { fwrite(STDERR, "import: nadpisanie nie zadziałało\n"); exit(5); }
}
$t = fg_texts(42);
unset($t['lang'], $t['locale']);
echo json_encode($t, JSON_UNESCAPED_UNICODE);
