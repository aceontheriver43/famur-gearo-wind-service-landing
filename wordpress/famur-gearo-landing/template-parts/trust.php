<?php defined('ABSPATH') || exit; ?>
<section class="famur-gearo-trust" aria-labelledby="fg-trust-title">
  <div class="famur-gearo-container">
    <h2 class="famur-gearo-trust__title" id="fg-trust-title"><?= esc_html($c['t']['trust']['title']) ?></h2>
    <ul class="famur-gearo-trust__list">
      <?php foreach ($c['trust'] as $i) : ?>
        <li class="famur-gearo-trust__item"<?= fg_attrs(['data-confirm' => !empty($i['confirm']) ? 'true' : null]) ?>>
          <span class="famur-gearo-trust__value"><?= esc_html($i['value'] ?? '') ?></span>
          <span class="famur-gearo-trust__label"><?= esc_html($i['label'] ?? '') ?></span>
        </li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
