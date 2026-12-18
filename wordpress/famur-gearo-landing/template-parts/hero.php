<?php defined('ABSPATH') || exit; $t = $c['t']; ?>
<section class="famur-gearo-hero" id="top" aria-labelledby="fg-hero-title">
  <div class="famur-gearo-container famur-gearo-hero__grid">
    <div class="famur-gearo-hero__copy">
      <p class="famur-gearo-eyebrow"><?= esc_html($t['hero']['eyebrow']) ?></p>
      <h1 class="famur-gearo-hero__title" id="fg-hero-title"><?= esc_html($t['hero']['title']) ?></h1>
      <p class="famur-gearo-hero__lead"><?= esc_html($t['hero']['lead']) ?></p>
      <div class="famur-gearo-hero__actions">
        <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="hero" data-prefill-context="hero" data-track="hero_cta_click" data-track-cta="primary"><?= esc_html($t['hero']['ctaPrimary']) ?></a>
        <a class="famur-gearo-btn famur-gearo-btn--ghost" href="#<?= esc_attr($t['problem']['id']) ?>" data-track="hero_cta_click" data-track-cta="secondary"><?= esc_html($t['hero']['ctaSecondary']) ?></a>
      </div>
      <ul class="famur-gearo-hero__chips">
        <?php foreach ($t['hero']['chips'] as $x) : ?><li><?= esc_html($x) ?></li><?php endforeach; ?>
      </ul>
    </div>
    <div class="famur-gearo-hero__stage" data-hero-stage data-ready="false">
      <div class="famur-gearo-hero__poster"><?php fg_part('poster', ['variant' => 'hero', 'label' => $t['hero']['sceneLabel']]); ?></div>
      <div class="famur-gearo-hero__canvas" data-hero-canvas aria-hidden="true"></div>
      <p class="famur-gearo-hero__note"><?= esc_html($t['ui']['modelDisclaimer']) ?></p>
    </div>
  </div>
</section>
