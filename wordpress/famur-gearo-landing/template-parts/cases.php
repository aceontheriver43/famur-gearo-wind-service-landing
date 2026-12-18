<?php
defined('ABSPATH') || exit;
$t = $c['t']; $k = $t['cases'];
$tags = [];
foreach ($c['cases'] as $x) foreach ((array) ($x['tags'] ?? []) as $tag) if (!in_array($tag, $tags, true)) $tags[] = $tag;
?>
<section class="famur-gearo-section famur-gearo-section--mist" id="<?= esc_attr($k['id']) ?>" aria-labelledby="fg-cases-title" data-cases>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($t['nav']['items'][3]['label'] ?? '') ?></p>
      <h2 class="famur-gearo-h2" id="fg-cases-title"><?= esc_html($k['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($k['intro']) ?></p>
    </div>
    <div class="famur-gearo-cases__filters" role="group" aria-label="<?= esc_attr($k['filterLabel']) ?>" data-cases-filters hidden>
      <button type="button" class="famur-gearo-chip" aria-pressed="true" data-case-tag=""><?= esc_html($t['ui']['all']) ?></button>
      <?php foreach ($tags as $tag) : ?><button type="button" class="famur-gearo-chip" aria-pressed="false" data-case-tag="<?= esc_attr($tag) ?>"><?= esc_html($k['filters'][$tag] ?? $tag) ?></button><?php endforeach; ?>
    </div>
    <div class="famur-gearo-cases__grid" data-cases-grid>
      <?php foreach ($c['cases'] as $x) : ?>
        <article class="famur-gearo-case" data-case="<?= esc_attr($x['id']) ?>" data-tags="<?= esc_attr(implode(' ', (array) ($x['tags'] ?? []))) ?>">
          <div class="famur-gearo-case__top">
            <span class="famur-gearo-badge"><?= esc_html($x['countryName'] ?? '') ?></span>
            <?php foreach ((array) ($x['tags'] ?? []) as $tag) : ?><span class="famur-gearo-badge"><?= esc_html($k['filters'][$tag] ?? $tag) ?></span><?php endforeach; ?>
          </div>
          <h3><?= esc_html($x['title'] ?? '') ?></h3>
          <dl>
            <div><dt><?= esc_html($k['labels']['scope']) ?></dt><dd><?= esc_html($x['scope'] ?? '') ?></dd></div>
            <div><dt><?= esc_html($k['labels']['result']) ?></dt><dd><?= esc_html($x['result'] ?? '') ?></dd></div>
            <div><dt><?= esc_html($k['labels']['owner']) ?></dt><dd><?= esc_html($t['ui']['owners'][$x['owner']] ?? '') ?></dd></div>
          </dl>
        </article>
      <?php endforeach; ?>
    </div>
    <?php if (fg_is_test_env()) : ?><p class="famur-gearo-cases__note"><?= esc_html($k['note']) ?></p><?php endif; ?>
  </div>
</section>
