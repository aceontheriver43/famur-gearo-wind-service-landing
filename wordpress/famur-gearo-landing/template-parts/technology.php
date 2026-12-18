<?php defined('ABSPATH') || exit; $t = $c['t']; $tech = $t['technology']; ?>
<section class="famur-gearo-section famur-gearo-section--navy" id="<?= esc_attr($tech['id']) ?>" aria-labelledby="fg-tech-title" data-technology>
  <?php fg_part('deckart', ['pos' => 'left']); ?>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($t['nav']['items'][2]['label'] ?? '') ?></p>
      <h2 class="famur-gearo-h2" id="fg-tech-title"><?= esc_html($tech['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($tech['intro']) ?></p>
    </div>
    <h3 class="famur-gearo-sr-only"><?= esc_html($tech['processTitle']) ?></h3>
    <ol class="famur-gearo-tech__process">
      <?php foreach ($tech['steps'] as $s) : ?>
        <li class="famur-gearo-tech__step"><h3><?= esc_html($s['title'] ?? '') ?></h3><p><?= esc_html($s['text'] ?? '') ?></p></li>
      <?php endforeach; ?>
    </ol>
    <h3 class="famur-gearo-h3" style="margin-bottom:1.4rem"><?= esc_html($tech['facilitiesTitle']) ?></h3>
    <div class="famur-gearo-tech__facilities">
      <?php foreach ($tech['facilities'] as $f) : ?>
        <article class="famur-gearo-fac" data-facility="<?= esc_attr($f['id'] ?? '') ?>">
          <?= fg_picture($c['lang'], (string) ($f['image'] ?? ''), ['sizes' => '(min-width: 1100px) 33vw, (min-width: 760px) 50vw, 100vw']) ?>
          <div class="famur-gearo-fac__body">
            <h3><?= esc_html($f['title'] ?? '') ?></h3>
            <p><?= esc_html($f['text'] ?? '') ?></p>
            <div class="famur-gearo-fac__figs">
              <?php foreach ((array) ($f['figures'] ?? []) as $x) : ?><span class="famur-gearo-badge"><?= esc_html($x) ?></span><?php endforeach; ?>
            </div>
          </div>
        </article>
      <?php endforeach; ?>
    </div>
    <div class="famur-gearo-funds">
      <?= fg_picture($c['lang'], 'eu-funds', ['alt' => $tech['fundsAlt'], 'sizes' => '640px']) ?>
    </div>
  </div>
</section>
