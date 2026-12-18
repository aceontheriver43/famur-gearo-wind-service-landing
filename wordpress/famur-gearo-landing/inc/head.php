<?php
/** Znaczniki <head>: SEO, Open Graph, hreflang, JSON-LD, dataLayer/GTM. Odpowiednik layoutu Landing.astro. */
defined('ABSPATH') || exit;

/** Gdy aktywna jest wtyczka SEO (Yoast, Rank Math, SEOPress), to ona odpowiada za title/canonical/OG; wtyczka tylko dokłada hreflang i JSON-LD. */
function fg_seo_plugin_active(): bool {
    if (apply_filters('famur_gearo_force_own_seo_meta', false)) return false;
    return defined('WPSEO_VERSION') || defined('RANK_MATH_VERSION') || defined('SEOPRESS_VERSION');
}

function fg_json_ld(array $c, string $page): array {
    $t = $c['t']; $lang = $c['lang']; $cfg = $c['config']; $home = trailingslashit(home_url('/'));
    return [
        ['@context' => 'https://schema.org', '@type' => 'Organization', '@id' => $home . '#organization', 'name' => $t['schema']['orgName'], 'url' => $page,
            'email' => $cfg['email'], 'telephone' => $cfg['phone'],
            'address' => ['@type' => 'PostalAddress', 'streetAddress' => 'ul. T. Kościuszki 245', 'postalCode' => '40-608', 'addressLocality' => 'Katowice', 'addressCountry' => 'PL']],
        ['@context' => 'https://schema.org', '@type' => 'Service', 'name' => $t['schema']['serviceName'], 'serviceType' => $t['schema']['serviceType'],
            'provider' => ['@id' => $home . '#organization'], 'areaServed' => $t['schema']['area'], 'url' => $page, 'inLanguage' => $lang],
        ['@context' => 'https://schema.org', '@type' => 'FAQPage', 'inLanguage' => $lang,
            'mainEntity' => array_map(fn($i) => ['@type' => 'Question', 'name' => $i['q'] ?? '', 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $i['a'] ?? '']], $t['faq']['items'])],
    ];
}

function fg_head(array $c): void {
    $t = $c['t']; $lang = $c['lang']; $cfg = $c['config'];
    $page = (string) get_permalink($c['postId']);
    $self = $page; $alt = $c['altUrl'];
    $plUrl = $lang === 'pl' ? $self : $alt; $enUrl = $lang === 'en' ? $self : $alt;
    $ogImage = FAMUR_GEARO_URL . 'assets/og/famur-gearo-landing-og.jpg';
    $own = !fg_seo_plugin_active();
    if ($own) {
        echo '<title>' . esc_html($t['meta']['title']) . "</title>\n";
        echo '<meta name="description" content="' . esc_attr($t['meta']['description']) . "\" />\n";
        echo '<link rel="canonical" href="' . esc_url($page) . "\" />\n";
        if (fg_is_test_env()) echo "<meta name=\"robots\" content=\"noindex, nofollow\" />\n";
        echo "<meta name=\"theme-color\" content=\"#00405e\" />\n";
        echo "<meta property=\"og:type\" content=\"website\" />\n<meta property=\"og:site_name\" content=\"FAMUR Gearo\" />\n";
        echo '<meta property="og:locale" content="' . esc_attr($t['locale']) . "\" />\n";
        echo '<meta property="og:locale:alternate" content="' . esc_attr($lang === 'pl' ? 'en_GB' : 'pl_PL') . "\" />\n";
        echo '<meta property="og:title" content="' . esc_attr($t['meta']['ogTitle']) . "\" />\n";
        echo '<meta property="og:description" content="' . esc_attr($t['meta']['ogDescription']) . "\" />\n";
        echo '<meta property="og:url" content="' . esc_url($page) . "\" />\n";
        echo '<meta property="og:image" content="' . esc_url($ogImage) . "\" />\n";
        echo '<meta property="og:image:alt" content="' . esc_attr($t['meta']['ogImageAlt']) . "\" />\n";
        echo "<meta name=\"twitter:card\" content=\"summary_large_image\" />\n";
        echo '<link rel="icon" href="' . esc_url(FAMUR_GEARO_URL . 'assets/favicon.svg') . "\" type=\"image/svg+xml\" />\n";
    } elseif (fg_is_test_env()) {
        echo "<meta name=\"robots\" content=\"noindex, nofollow\" />\n";
    }
    // hreflang: tylko gdy znamy adres drugiej wersji
    if ($alt !== '') {
        echo '<link rel="alternate" hreflang="pl" href="' . esc_url($plUrl) . "\" />\n";
        echo '<link rel="alternate" hreflang="en" href="' . esc_url($enUrl) . "\" />\n";
        echo '<link rel="alternate" hreflang="x-default" href="' . esc_url($plUrl) . "\" />\n";
    }
    foreach (['400', '800'] as $w) {
        echo '<link rel="preload" as="font" type="font/woff2" href="' . esc_url(FAMUR_GEARO_URL . "assets/dist/fonts/plus-jakarta-sans-latin-{$w}-normal.woff2") . "\" crossorigin />\n";
    }
    foreach (fg_json_ld($c, $page) as $obj) echo '<script type="application/ld+json">' . fg_json($obj) . "</script>\n";
    // dataLayer zawsze; GTM tylko po podaniu identyfikatora (domyślnie pusty: brak połączeń z zewnętrznymi usługami)
    echo "<script>window.dataLayer = window.dataLayer || [];\n";
    if ($cfg['gtmId'] !== '' && preg_match('/^GTM-[A-Z0-9]+$/', $cfg['gtmId'])) {
        echo 'var gtmId = ' . fg_json($cfg['gtmId']) . ";\n";
        echo "window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });\n";
        echo "var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtmId); document.head.appendChild(s);\n";
    }
    echo "</script>\n";
}
