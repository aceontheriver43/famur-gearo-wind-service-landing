<?php defined('ABSPATH') || exit; $t = $c['t']; $icons = ['layers', 'clock', 'gearbox', 'globe', 'shield', 'people']; ?>
<section class="famur-gearo-section famur-gearo-section--navy" id="<?= esc_attr($t['why']['id']) ?>" aria-labelledby="fg-why-title">
  <?php fg_part('deckart', ['pos' => 'right']); ?>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow">FAMUR Gearo</p>
      <h2 class="famur-gearo-h2" id="fg-why-title"><?= esc_html($t['why']['title']) ?></h2>
    </div>
    <ul class="famur-gearo-why__grid">
      <?php foreach ($t['why']['items'] as $n => $i) : ?>
        <li class="famur-gearo-why__item"><?= fg_icon($icons[$n % count($icons)]) ?><h3><?= esc_html($i['title'] ?? '') ?></h3><p><?= esc_html($i['text'] ?? '') ?></p></li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
