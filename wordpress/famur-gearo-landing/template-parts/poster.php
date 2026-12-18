<?php
/** Statyczny rysunek układu napędowego (wał główny i przekładnia turbiny wiatrowej). Zmienne: $variant ('hero'|'journey'), $label. */
defined('ABSPATH') || exit;
$hero = $variant === 'hero';
?>
<img class="famur-gearo-poster" src="<?= esc_url(FAMUR_GEARO_URL . 'assets/art/turbine-scene-drivetrain.svg') ?>" alt="<?= esc_attr($label) ?>" width="2988" height="2439" decoding="async" data-poster="<?= esc_attr($variant) ?>" fetchpriority="<?= $hero ? 'high' : 'low' ?>" loading="<?= $hero ? 'eager' : 'lazy' ?>" />
