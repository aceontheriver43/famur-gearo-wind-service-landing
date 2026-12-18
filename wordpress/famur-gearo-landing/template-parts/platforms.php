<?php
defined('ABSPATH') || exit;
$t = $c['t']; $p = $t['platforms']; $n = count($c['platforms']);
?>
<section class="famur-gearo-section famur-gearo-section--mist" id="<?= esc_attr($p['id']) ?>" aria-labelledby="fg-plat-title" data-platforms>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($p['eyebrow']) ?></p>
      <h2 class="famur-gearo-h2" id="fg-plat-title"><?= esc_html($p['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($p['intro']) ?></p>
    </div>
    <div class="famur-gearo-plat__tools" data-plat-tools hidden>
      <div class="famur-gearo-field">
        <label for="fg-plat-search"><?= esc_html($p['searchLabel']) ?></label>
        <input class="famur-gearo-input" id="fg-plat-search" type="search" placeholder="<?= esc_attr($p['searchPlaceholder']) ?>" autocomplete="off" data-plat-search />
      </div>
      <div class="famur-gearo-field">
        <span class="famur-gearo-label" id="fg-plat-filter-label"><?= esc_html($p['filterLabel']) ?></span>
        <div class="famur-gearo-chips" role="group" aria-labelledby="fg-plat-filter-label">
          <button type="button" class="famur-gearo-chip" aria-pressed="true" data-plat-tag=""><?= esc_html($t['ui']['all']) ?></button>
          <?php foreach ($c['s']['platformTags'] as $tag) : ?>
            <button type="button" class="famur-gearo-chip" aria-pressed="false" data-plat-tag="<?= esc_attr($tag) ?>"><?= esc_html($p['tags'][$tag] ?? $tag) ?></button>
          <?php endforeach; ?>
        </div>
      </div>
    </div>
    <p class="famur-gearo-plat__meta" aria-live="polite"><?= esc_html($p['count']) ?>: <span data-plat-count><?= (int) $n ?></span> / <?= (int) $n ?></p>
    <ul class="famur-gearo-plat__grid" data-plat-grid>
      <?php foreach ($c['platforms'] as $x) : $tags = (array) ($x['tags'] ?? []); ?>
        <li class="famur-gearo-plat__item" data-plat-item data-tags="<?= esc_attr(implode(' ', $tags)) ?>" data-search="<?= esc_attr(mb_strtolower(implode(' ', array_filter([$x['manufacturer'] ?? '', $x['model'] ?? ''], static fn($v) => $v !== '')))) ?>">
          <span class="famur-gearo-plat__name"><?php if (!empty($x['model'])) : ?><small><?= esc_html($x['manufacturer']) ?></small><?= esc_html($x['model']) ?><?php else : ?><?= esc_html($x['manufacturer'] ?? '') ?><?php endif; ?></span>
          <span class="famur-gearo-plat__tags">
            <?php foreach ($tags as $tag) : ?><span class="famur-gearo-badge"><?= esc_html($p['tags'][$tag] ?? $tag) ?></span><?php endforeach; ?>
          </span>
        </li>
      <?php endforeach; ?>
    </ul>
    <div class="famur-gearo-plat__empty" data-plat-empty hidden>
      <p><?= esc_html($p['empty']) ?></p>
      <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="platform-empty" data-prefill-context="platform:not-listed" data-track="request_quote_click" data-track-location="platforms"><?= esc_html($p['emptyCta']) ?></a>
    </div>
    <p class="famur-gearo-plat__note"><?= esc_html($p['note']) ?></p>
  </div>
</section>
