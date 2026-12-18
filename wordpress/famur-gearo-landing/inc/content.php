<?php
/**
 * Składa treść strony: dane niezależne od języka (data/structure.json) + teksty z pól ACF.
 * Wynik ma ten sam kształt co getContent() w wersji Astro (src/lib/content.ts), dzięki czemu części szablonu
 * są wiernym odwzorowaniem komponentów.
 */
defined('ABSPATH') || exit;

function fg_json_file(string $rel): array {
    static $cache = [];
    if (!isset($cache[$rel])) $cache[$rel] = json_decode(file_get_contents(FAMUR_GEARO_DIR . $rel), true) ?: [];
    return $cache[$rel];
}

/** Zamienia wartość zwróconą przez get_field() na strukturę treści według schematu (data/field-schema.json). */
function fg_normalize($raw, array $n) {
    switch ($n['type']) {
        case 'text':
        case 'textarea':
            return is_scalar($raw) ? (string) $raw : '';
        case 'list':
            $out = [];
            foreach ((array) $raw as $row) $out[] = is_array($row) ? (string) ($row['text'] ?? '') : (string) $row;
            return $out;
        case 'array':
            $out = [];
            foreach ((array) $raw as $row) $out[] = fg_normalize_fields((array) $row, $n['fields']);
            return $out;
        case 'map':
            $out = [];
            foreach ((array) $raw as $row) {
                $k = is_array($row) ? (string) ($row['row_key'] ?? '') : '';
                if ($k === '') continue;
                $out[$k] = fg_normalize_fields($row, $n['fields']);
            }
            return $out;
        case 'strmap':
            $out = [];
            foreach ((array) $raw as $row) {
                $k = is_array($row) ? (string) ($row['row_key'] ?? '') : '';
                if ($k !== '') $out[$k] = (string) ($row['value'] ?? '');
            }
            return $out;
        case 'group':
            return fg_normalize_fields(is_array($raw) ? $raw : [], $n['fields']);
    }
    return null;
}
function fg_normalize_fields(array $row, array $fields): array {
    $o = [];
    foreach ($fields as $f) $o[$f['key']] = fg_normalize($row[$f['name']] ?? null, $f);
    return $o;
}

/** Wszystkie teksty strony (odpowiednik słownika landing.json) z pól ACF danej strony. */
function fg_texts(int $post_id): array {
    $lang = get_field('fg_lang', $post_id) === 'en' ? 'en' : 'pl';
    $t = ['lang' => $lang, 'locale' => $lang === 'pl' ? 'pl_PL' : 'en_GB'];
    foreach (fg_json_file('data/field-schema.json') as $key => $node) {
        $t[$key] = fg_normalize(get_field($node['name'], $post_id), $node);
    }
    return $t;
}

/** Adres strony w drugim języku: pole ACF → Polylang → WPML → pusty. */
function fg_alt_url(int $post_id, string $other): string {
    $acf = (string) get_field('fg_alt_url', $post_id);
    if ($acf !== '') return $acf;
    if (function_exists('pll_get_post')) { $id = pll_get_post($post_id, $other); if ($id) return (string) get_permalink($id); }
    $wpml = apply_filters('wpml_object_id', $post_id, 'page', false, $other);
    if ($wpml && (int) $wpml !== $post_id) return (string) get_permalink($wpml);
    return '';
}

/** Odpowiednik getContent() z src/lib/content.ts. */
function fg_content(int $post_id): array {
    $t = fg_texts($post_id);
    $lang = $t['lang'];
    $s = fg_json_file('data/structure.json');

    $services = [];
    foreach ($s['services'] as $id => $meta) {
        $services[$id] = array_merge(['id' => $id], $meta, $t['catalogue']['services'][$id] ?? []);
    }
    $groups = array_map(fn($g) => [
        'id' => $g['id'], 'title' => $t['catalogue']['groups'][$g['id']] ?? '',
        'services' => array_values(array_filter(array_map(fn($sid) => $services[$sid] ?? null, $g['services']))),
    ], $s['serviceGroups']);
    $problems = array_map(fn($p) => array_merge($p, $t['problem']['options'][$p['id']] ?? [], [
        'serviceItems' => array_values(array_filter(array_map(fn($sid) => $services[$sid] ?? null, $p['services']))),
    ]), $s['problems']);
    $hotspots = array_map(fn($h) => array_merge($h, $t['journey']['hotspots'][$h['id']] ?? []), $s['hotspots']);
    $states = [];
    foreach ($s['journeyStates'] as $index => $id) $states[] = array_merge(['id' => $id, 'index' => $index], $t['journey']['states'][$id] ?? []);
    $trust = array_map(function ($x) use ($t) {
        $txt = [];
        foreach ($t['trust']['items'] as $i) if (($i['id'] ?? '') === $x['id']) { $txt = $i; break; }
        return array_merge($x, $txt);
    }, $s['trust']);
    $platforms = array_map(fn($p) => array_merge($p, ['label' => trim(implode(' ', array_filter([$p['manufacturer'] ?? '', $p['model'] ?? ''])))]), $s['platforms']);
    $cases = array_map(fn($c) => array_merge($c, $t['cases']['items'][$c['id']] ?? [], ['countryName' => $t['cases']['countries'][$c['country']] ?? '']), $s['cases']);
    $stories = [];
    foreach ($t['stories'] as $key => $v) {
        $stories[] = array_merge(['key' => $key], $v, [
            'serviceItems' => array_values(array_filter(array_map(fn($sid) => $services[$sid] ?? null, $v['services'] ?? []))),
        ]);
    }

    // Pary identyfikatorów sekcji: bieżący język z pól ACF, drugi język z data/section-ids.json
    $ids = fg_json_file('data/section-ids.json');
    $other = $lang === 'pl' ? 'en' : 'pl';
    $a = array_merge([$t['problem']['id'], $t['journey']['id']], array_map(fn($x) => $x['id'], array_values($t['stories'])),
        [$t['catalogue']['id'], $t['platforms']['id'], $t['technology']['id'], $t['gearox']['id'], $t['cases']['id'], $t['why']['id'], $t['faq']['id'], $t['contact']['id']]);
    $b = $ids[$other] ?? [];
    $sectionMap = [];
    foreach ($a as $i => $id) if (isset($b[$i])) $sectionMap[$id] = $b[$i];

    return [
        'lang' => $lang, 't' => $t, 's' => $s, 'services' => $services, 'groups' => $groups, 'problems' => $problems,
        'hotspots' => $hotspots, 'states' => $states, 'trust' => $trust, 'platforms' => $platforms, 'cases' => $cases,
        'stories' => $stories, 'sectionMap' => $sectionMap, 'other' => $other, 'altUrl' => fg_alt_url($post_id, $other),
        'config' => fg_config(), 'postId' => $post_id,
    ];
}
