<?php
/**
 * Szablon strony: FAMUR Gearo – Landing (samodzielny dokument, bez nagłówka i stopki motywu).
 * Strona jest tworzona w panelu jako zwykła „Strona” z tym szablonem; treści edytuje się w polach ACF.
 */
defined('ABSPATH') || exit;

$post_id = (int) get_the_ID();
$c = fg_content($post_id);
$lang = $c['lang'];
?>
<!doctype html>
<html lang="<?= esc_attr($lang) ?>" class="famur-gearo-html">
<head>
<meta charset="<?php bloginfo('charset'); ?>" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<?php fg_head($c); wp_head(); ?>
</head>
<body <?php body_class('famur-gearo-body'); ?> style="margin:0">
<?php if (function_exists('wp_body_open')) wp_body_open(); ?>
<div id="famur-gearo-landing" data-lang="<?= esc_attr($lang) ?>" data-test-env="<?= fg_is_test_env() ? 'true' : 'false' ?>">
  <script>document.getElementById('famur-gearo-landing').classList.add('famur-gearo-js');</script>
  <a class="famur-gearo-sr-only" href="#famur-gearo-main" data-skip><?= esc_html($c['t']['ui']['skipToContent']) ?></a>
  <?php if (fg_is_test_env()) : ?><div class="famur-gearo-testbar" role="note"><strong><?= esc_html($c['t']['ui']['demoBadge']) ?></strong><?= esc_html($c['t']['ui']['demoNotice']) ?></div><?php endif; ?>
  <div class="famur-gearo-progress" role="progressbar" aria-label="<?= esc_attr($c['t']['ui']['scrollProgress']) ?>" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-progress><div class="famur-gearo-progress__bar"></div></div>
  <?php fg_part('header', ['c' => $c]); ?>
  <main id="famur-gearo-main">
    <?php
    foreach (['hero', 'trust', 'problem', 'journey'] as $part) fg_part($part, ['c' => $c]);
    // Sześć historii usług: kolejność, motyw, zdjęcie i powiązania z formularzem są stałe (jak w wersji Astro)
    foreach ([
        ['gearbox', 'light', false, 'gearbox-overhaul', 'overhaul', 'gearbox'],
        ['shaft', 'mist', true, 'main-shaft', 'shaft-bearing', 'main-shaft'],
        ['uptower', 'light', false, 'service-team', 'uptower', 'main-bearing'],
        ['exchange', 'mist', true, 'production-hall', 'exchange', 'gearbox'],
        ['diagnostics', 'navy', false, 'uptower-technician', 'suspected-damage', 'gearbox'],
        ['blades', 'mist', true, 'rope-access-1', 'blades-tower', 'blades'],
    ] as [$key, $theme, $flip, $img, $problem, $component]) {
        fg_part('story', ['c' => $c, 'storyKey' => $key, 'theme' => $theme, 'flip' => $flip, 'img' => $img, 'problem' => $problem, 'component' => $component]);
    }
    foreach (['catalogue', 'platforms', 'technology', 'gearox', 'cases', 'why', 'faq', 'contact'] as $part) fg_part($part, ['c' => $c]);
    ?>
  </main>
  <?php fg_part('footer', ['c' => $c]); fg_part('floating', ['c' => $c]); ?>
</div>
<?php wp_footer(); ?>
</body>
</html>
