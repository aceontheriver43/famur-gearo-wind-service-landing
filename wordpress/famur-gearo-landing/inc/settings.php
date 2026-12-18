<?php
/** Strona ustawień: Ustawienia → FAMUR Gearo LP. Żadnych kluczy API: tylko adresy, identyfikatory i przełączniki. */
defined('ABSPATH') || exit;

function fg_settings_defaults(): array {
    return ['site_env' => 'test', 'form_mode' => 'demo', 'form_adapter' => 'cf7', 'cf7_form_id' => '', 'form_endpoint' => '', 'gtm_id' => '',
        'emergency_phone' => '', 'privacy_url' => '', 'email' => 'famur@famur.com', 'phone' => '+48 32 359 63 00'];
}

function fg_settings_sanitize($in): array {
    $in = is_array($in) ? $in : [];
    $d = fg_settings_defaults();
    $gtm = strtoupper(sanitize_text_field($in['gtm_id'] ?? ''));
    return [
        'site_env' => ($in['site_env'] ?? '') === 'production' ? 'production' : 'test',
        'form_mode' => ($in['form_mode'] ?? '') === 'live' ? 'live' : 'demo',
        'form_adapter' => ($in['form_adapter'] ?? '') === 'generic-json' ? 'generic-json' : 'cf7',
        'cf7_form_id' => absint($in['cf7_form_id'] ?? 0) ?: '',
        'form_endpoint' => esc_url_raw($in['form_endpoint'] ?? ''),
        'gtm_id' => preg_match('/^GTM-[A-Z0-9]+$/', $gtm) ? $gtm : '',
        'emergency_phone' => sanitize_text_field($in['emergency_phone'] ?? ''),
        'privacy_url' => esc_url_raw($in['privacy_url'] ?? ''),
        'email' => sanitize_email($in['email'] ?? '') ?: $d['email'],
        'phone' => sanitize_text_field($in['phone'] ?? '') ?: $d['phone'],
    ];
}

add_action('admin_init', function () {
    register_setting('famur_gearo', 'famur_gearo_settings', ['type' => 'array', 'sanitize_callback' => 'fg_settings_sanitize', 'default' => fg_settings_defaults()]);
});

add_action('admin_menu', function () {
    add_options_page('FAMUR Gearo LP', 'FAMUR Gearo LP', 'manage_options', 'famur-gearo', 'fg_settings_page');
});

function fg_settings_page(): void {
    if (!current_user_can('manage_options')) return;
    $v = wp_parse_args(get_option('famur_gearo_settings', []), fg_settings_defaults());
    $row = function (string $key, string $label, string $html, string $help = '') {
        echo '<tr><th scope="row"><label for="fg-s-' . esc_attr($key) . '">' . esc_html($label) . '</label></th><td>' . $html . ($help ? '<p class="description">' . esc_html($help) . '</p>' : '') . '</td></tr>';
    };
    $input = fn($k, $type = 'text') => '<input class="regular-text" id="fg-s-' . esc_attr($k) . '" name="famur_gearo_settings[' . esc_attr($k) . ']" type="' . $type . '" value="' . esc_attr((string) $v[$k]) . '" />';
    $select = function ($k, array $opts) use ($v) {
        $o = '<select id="fg-s-' . esc_attr($k) . '" name="famur_gearo_settings[' . esc_attr($k) . ']">';
        foreach ($opts as $val => $lab) $o .= '<option value="' . esc_attr($val) . '"' . selected($v[$k], $val, false) . '>' . esc_html($lab) . '</option>';
        return $o . '</select>';
    };
    echo '<div class="wrap"><h1>FAMUR Gearo LP</h1><form method="post" action="options.php">';
    settings_fields('famur_gearo');
    echo '<table class="form-table" role="presentation">';
    $row('site_env', 'Środowisko', $select('site_env', ['test' => 'Testowe (noindex, baner)', 'production' => 'Produkcyjne']), 'Produkcyjne: usuwa noindex i baner testowy. Przełącz dopiero po zatwierdzeniu treści i zdjęć.');
    $row('form_mode', 'Formularz', $select('form_mode', ['demo' => 'Demo (nic nie wysyła)', 'live' => 'Wysyłka na serwer']), 'Tryb live działa tylko po skonfigurowaniu adaptera poniżej.');
    $row('form_adapter', 'Adapter formularza', $select('form_adapter', ['cf7' => 'Contact Form 7 (REST)', 'generic-json' => 'Własny adres (JSON)']));
    $row('cf7_form_id', 'ID formularza CF7', $input('cf7_form_id', 'number'), 'Liczba z shortcode [contact-form-7 id="…"]. Szablon formularza: wordpress/cf7-form-template.txt.');
    $row('form_endpoint', 'Adres własnego endpointu', $input('form_endpoint', 'url'), 'Tylko dla adaptera JSON. Endpoint po stronie serwera; w kodzie strony nie ma żadnych kluczy.');
    $row('gtm_id', 'Identyfikator GTM', $input('gtm_id'), 'Format GTM-XXXXXXX. Puste = Google Tag Manager nie jest ładowany (dataLayer działa).');
    $row('emergency_phone', 'Telefon awaryjny 24/7', $input('emergency_phone'), 'Pokazywany tylko, jeśli numer został potwierdzony.');
    $row('privacy_url', 'Adres polityki prywatności', $input('privacy_url', 'url'));
    $row('email', 'E-mail kontaktowy', $input('email', 'email'));
    $row('phone', 'Telefon kontaktowy', $input('phone'));
    echo '</table>';
    submit_button();
    echo '<p class="description">Każde ustawienie można też zablokować stałą w wp-config.php, np. <code>define(\'FAMUR_GEARO_SITE_ENV\', \'test\');</code></p></form>';

    // Treści startowe: wypełnia pola ACF wybranej strony tekstami z prototypu (do weryfikacji i zatwierdzenia przez marketing).
    echo '<hr /><h2>Treści startowe</h2>';
    if (isset($_GET['fg_seed'])) {
        $ok = $_GET['fg_seed'] === 'ok';
        echo '<div class="notice notice-' . ($ok ? 'success' : 'error') . '"><p>' . esc_html((string) ($_GET['fg_msg'] ?? '')) . '</p></div>';
    }
    $pages = get_posts(['post_type' => 'page', 'post_status' => ['publish', 'draft', 'private'], 'numberposts' => 50, 'meta_key' => '_wp_page_template', 'meta_value' => FAMUR_GEARO_TEMPLATE]);
    if (!$pages) {
        echo '<p>Brak stron z szablonem „FAMUR Gearo – Landing”. Utwórz stronę (osobno dla PL i EN), wybierz ten szablon, zapisz i wróć tutaj.</p>';
    } else {
        echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '"><input type="hidden" name="action" value="famur_gearo_seed" />';
        wp_nonce_field('famur_gearo_seed');
        echo '<p><label>Strona <select name="fg_post_id">';
        foreach ($pages as $p) echo '<option value="' . esc_attr((string) $p->ID) . '">' . esc_html($p->post_title . ' (#' . $p->ID . ')') . '</option>';
        echo '</select></label> <label>Język <select name="fg_lang"><option value="pl">PL</option><option value="en">EN</option></select></label> ';
        echo '<label><input type="checkbox" name="fg_force" value="1" /> Nadpisz istniejące treści tej strony</label></p>';
        submit_button('Wczytaj treści startowe', 'secondary');
        echo '</form>';
    }
    echo '</div>';
}
