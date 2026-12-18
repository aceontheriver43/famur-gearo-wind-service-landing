<?php
/** Zmienne: $c, $storyKey, $theme (light|mist|navy), $flip, $img, $problem, $component. */
defined('ABSPATH') || exit;
$s = null;
foreach ($c['stories'] as $x) if ($x['key'] === $storyKey) { $s = $x; break; }
if (!$s) return;
$meta = fg_image_meta($img);
$portrait = $meta && $meta['ratio'] < 1;
$first = $s['serviceItems'][0] ?? null;
?>
<section class="famur-gearo-section famur-gearo-section--<?= esc_attr($theme) ?>" id="<?= esc_attr($s['id']) ?>" aria-labelledby="fg-story-<?= esc_attr($storyKey) ?>" data-story="<?= esc_attr($storyKey) ?>">
  <div class="famur-gearo-container">
    <div class="famur-gearo-story__grid <?= !empty($flip) ? 'famur-gearo-story--flip' : '' ?>">
      <div class="famur-gearo-story__text" data-reveal>
        <p class="famur-gearo-eyebrow"><?= esc_html($s['eyebrow'] ?? '') ?></p>
        <h2 class="famur-gearo-h2" id="fg-story-<?= esc_attr($storyKey) ?>"><?= esc_html($s['title'] ?? '') ?></h2>
        <p class="famur-gearo-story__body"><?= esc_html($s['text'] ?? '') ?></p>
        <ul class="famur-gearo-story__points">
          <?php foreach ((array) ($s['points'] ?? []) as $p) : ?><li><?= esc_html($p) ?></li><?php endforeach; ?>
        </ul>
        <div class="famur-gearo-story__actions">
          <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($c['t']['contact']['id']) ?>" data-cta="story-<?= esc_attr($storyKey) ?>" data-prefill-problem="<?= esc_attr($problem) ?>" data-prefill-component="<?= esc_attr($component) ?>" data-prefill-context="<?= esc_attr('story:' . $storyKey) ?>" data-track="request_quote_click" data-track-location="story_<?= esc_attr($storyKey) ?>"><?= esc_html($s['cta'] ?? '') ?></a>
          <?php if ($first) : ?>
            <a class="famur-gearo-btn famur-gearo-btn--text" href="#svc-<?= esc_attr($first['id']) ?>" data-service-link="<?= esc_attr($first['id']) ?>" data-track="service_selected" data-track-service="<?= esc_attr($first['id']) ?>" data-track-origin="story_<?= esc_attr($storyKey) ?>"><?= esc_html($c['t']['ui']['readMore']) ?></a>
          <?php endif; ?>
        </div>
      </div>
      <figure class="famur-gearo-story__media famur-gearo-figure"<?= fg_attrs(['data-portrait' => $portrait ? 'true' : null]) ?> data-reveal>
        <?= fg_picture($c['lang'], $img, ['sizes' => '(min-width: 900px) 46vw, 100vw']) ?>
      </figure>
    </div>
  </div>
</section>
