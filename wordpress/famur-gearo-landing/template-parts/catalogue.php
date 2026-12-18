<?php
defined('ABSPATH') || exit;
$t = $c['t']; $cat = $t['catalogue'];
$first = $c['groups'][0]['services'][0]['id'] ?? '';
?>
<section class="famur-gearo-section famur-gearo-section--light" id="<?= esc_attr($cat['id']) ?>" aria-labelledby="fg-cat-title" data-catalogue>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($t['nav']['items'][1]['label'] ?? '') ?></p>
      <h2 class="famur-gearo-h2" id="fg-cat-title"><?= esc_html($cat['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($cat['intro']) ?></p>
    </div>
    <div class="famur-gearo-cat__layout">
      <div class="famur-gearo-cat__list" data-cat-list>
        <?php foreach ($c['groups'] as $g) : ?>
          <p class="famur-gearo-cat__group-title"><?= esc_html($g['title']) ?></p>
          <?php foreach ($g['services'] as $s) : ?>
            <button type="button" class="famur-gearo-cat__tab" data-cat-tab="<?= esc_attr($s['id']) ?>" aria-controls="svc-<?= esc_attr($s['id']) ?>"<?= fg_attrs(['aria-current' => $s['id'] === $first ? 'true' : null]) ?>>
              <?= fg_icon($s['icon'] ?? 'scope') ?><span><?= esc_html($s['title'] ?? '') ?></span>
            </button>
          <?php endforeach; ?>
        <?php endforeach; ?>
      </div>
      <div class="famur-gearo-cat__panels">
        <?php foreach ($c['groups'] as $g) : foreach ($g['services'] as $s) : $open = $s['id'] === $first; ?>
          <article class="famur-gearo-cat__panel" id="svc-<?= esc_attr($s['id']) ?>" data-cat-panel="<?= esc_attr($s['id']) ?>" data-open="<?= $open ? 'true' : 'false' ?>"<?= fg_attrs(['data-confirm' => !empty($s['confirm']) ? 'true' : null]) ?>>
            <h3 class="famur-gearo-cat__acc-h" style="margin:0;font-size:inherit">
              <button type="button" class="famur-gearo-cat__acc" aria-expanded="<?= $open ? 'true' : 'false' ?>" aria-controls="svc-body-<?= esc_attr($s['id']) ?>" data-cat-acc="<?= esc_attr($s['id']) ?>"><?= esc_html($s['title'] ?? '') ?></button>
            </h3>
            <div class="famur-gearo-cat__body" id="svc-body-<?= esc_attr($s['id']) ?>">
              <h3><?= esc_html($s['title'] ?? '') ?></h3>
              <p class="famur-gearo-cat__sum"><?= esc_html($s['summary'] ?? '') ?></p>
              <p class="famur-gearo-cat__owner"><span class="famur-gearo-badge"><?= esc_html($t['ui']['performedBy'] . ': ' . ($t['ui']['owners'][$s['owner']] ?? '')) ?></span></p>
              <p class="famur-gearo-cat__scope-title"><?= esc_html($cat['scopeTitle']) ?></p>
              <ul class="famur-gearo-cat__scope">
                <?php foreach ((array) ($s['scope'] ?? []) as $x) : ?><li><?= esc_html($x) ?></li><?php endforeach; ?>
              </ul>
              <p class="famur-gearo-cat__proof"><?= esc_html($s['proof'] ?? '') ?></p>
              <?php if (!empty($s['image'])) : ?>
                <figure class="famur-gearo-cat__fig famur-gearo-figure"><?= fg_picture($c['lang'], $s['image'], ['sizes' => '(min-width: 960px) 56vw, 100vw']) ?></figure>
              <?php endif; ?>
              <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="service" data-prefill-service="<?= esc_attr($s['id']) ?>" data-prefill-component="<?= esc_attr($s['component']) ?>" data-prefill-context="<?= esc_attr('service:' . $s['id']) ?>" data-track="request_quote_click" data-track-location="catalogue" data-track-service="<?= esc_attr($s['id']) ?>"><?= esc_html($cat['ctaService']) ?></a>
            </div>
          </article>
        <?php endforeach; endforeach; ?>
      </div>
    </div>
  </div>
</section>
