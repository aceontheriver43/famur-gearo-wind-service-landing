<?php
/**
 * Import treści startowych do pól ACF.
 *
 * Po aktywacji wtyczki pola ACF są puste. Ten plik zapisuje do wskazanej strony treści z data/seed-{pl,en}.json
 * (to samo, co w wersji Astro: src/i18n/{pl,en}/landing.json). Treści są roboczymi propozycjami z prototypu i wymagają zatwierdzenia.
 * Użycie: WP-CLI `wp famur-gearo seed <id_strony> --lang=pl [--force]` albo Ustawienia → FAMUR Gearo LP → Treści startowe.
 */
defined('ABSPATH') || exit;

/** Mapa: nazwa pola najwyższego poziomu → klucz ACF (z plików acf-json). */
function fg_acf_top_keys(): array {
    static $map = null;
    if ($map !== null) return $map;
    $map = [];
    foreach (glob(FAMUR_GEARO_DIR . 'acf-json/*.json') ?: [] as $file) {
        $group = json_decode((string) file_get_contents($file), true);
        foreach ($group['fields'] ?? [] as $f) $map[$f['name']] = $f['key'];
    }
    return $map;
}

/**
 * Zapisuje treści startowe do strony. Zwraca liczbę zapisanych pól najwyższego poziomu albo WP_Error / tekst błędu.
 * Bez $force nie nadpisuje strony, która ma już wypełnione pole „hero”.
 * @return int|string liczba pól albo komunikat błędu
 */
function fg_seed_post(int $post_id, string $lang, bool $force = false) {
    if (!in_array($lang, ['pl', 'en'], true)) return 'Nieznany język (dozwolone: pl, en).';
    if (!function_exists('update_field')) return 'Brak ACF (funkcja update_field). Aktywuj Advanced Custom Fields PRO.';
    $file = FAMUR_GEARO_DIR . "data/seed-{$lang}.json";
    if (!is_readable($file)) return 'Brak pliku treści startowych: data/seed-' . $lang . '.json.';
    if (!$force && !empty(get_field('hero', $post_id))) return 'Strona ma już treści. Użyj opcji nadpisania, jeśli chcesz je zastąpić.';

    $keys = fg_acf_top_keys();
    $n = 0;
    foreach ((array) json_decode((string) file_get_contents($file), true) as $name => $value) {
        if (!isset($keys[$name])) continue;
        // fg_alt_url zostaje puste: adres drugiej wersji językowej ustawia redaktor (albo Polylang/WPML).
        if ($name === 'fg_alt_url' && $value === '') continue;
        update_field($keys[$name], $value, $post_id);
        $n++;
    }
    return $n;
}

if (defined('WP_CLI') && WP_CLI) {
    WP_CLI::add_command('famur-gearo seed', function ($args, $assoc) {
        $res = fg_seed_post((int) ($args[0] ?? 0), (string) ($assoc['lang'] ?? 'pl'), !empty($assoc['force']));
        if (is_int($res)) WP_CLI::success("Zapisano $res pól (strona {$args[0]}, język " . ($assoc['lang'] ?? 'pl') . ').');
        else WP_CLI::error($res);
    }, ['shortdesc' => 'Wczytuje treści startowe (PL/EN) do pól ACF strony z szablonem FAMUR Gearo.',
        'synopsis' => [
            ['type' => 'positional', 'name' => 'id_strony'],
            ['type' => 'assoc', 'name' => 'lang', 'optional' => true, 'default' => 'pl', 'options' => ['pl', 'en']],
            ['type' => 'flag', 'name' => 'force', 'optional' => true],
        ]]);
}

/** Akcja formularza z ustawień (admin-post.php). Zabezpieczenia: uprawnienia, nonce, jawne potwierdzenie nadpisania. */
add_action('admin_post_famur_gearo_seed', function () {
    if (!current_user_can('edit_pages')) wp_die(esc_html__('Brak uprawnień.', 'famur-gearo-landing'), 403);
    check_admin_referer('famur_gearo_seed');
    $post_id = absint($_POST['fg_post_id'] ?? 0);
    $lang = sanitize_key($_POST['fg_lang'] ?? 'pl');
    $force = !empty($_POST['fg_force']);
    $res = $post_id && current_user_can('edit_post', $post_id) ? fg_seed_post($post_id, $lang, $force) : 'Wybierz stronę, którą możesz edytować.';
    $url = add_query_arg(['page' => 'famur-gearo', 'fg_seed' => is_int($res) ? 'ok' : 'err', 'fg_msg' => rawurlencode(is_int($res) ? "Zapisano $res pól." : $res)], admin_url('options-general.php'));
    wp_safe_redirect($url);
    exit;
});
