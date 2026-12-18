<?php defined('ABSPATH') || exit; $t = $c['t']; ?>
<section class="famur-gearo-section famur-gearo-section--light" id="<?= esc_attr($t['faq']['id']) ?>" aria-labelledby="fg-faq-title" data-faq>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow">FAQ</p>
      <h2 class="famur-gearo-h2" id="fg-faq-title"><?= esc_html($t['faq']['title']) ?></h2>
    </div>
    <div class="famur-gearo-faq__list">
      <?php foreach ($t['faq']['items'] as $n => $i) : ?>
        <div class="famur-gearo-faq__item" data-open="false" data-faq-item="<?= (int) $n ?>">
          <h3 class="famur-gearo-faq__q"><button type="button" class="famur-gearo-faq__btn" aria-expanded="false" aria-controls="fg-faq-a-<?= (int) $n ?>" id="fg-faq-q-<?= (int) $n ?>"><?= esc_html($i['q'] ?? '') ?></button></h3>
          <div class="famur-gearo-faq__a" id="fg-faq-a-<?= (int) $n ?>" role="region" aria-labelledby="fg-faq-q-<?= (int) $n ?>"><p><?= esc_html($i['a'] ?? '') ?></p></div>
        </div>
      <?php endforeach; ?>
    </div>
  </div>
</section>
