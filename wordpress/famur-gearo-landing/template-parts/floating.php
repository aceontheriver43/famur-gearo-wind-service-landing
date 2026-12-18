<?php defined('ABSPATH') || exit; $t = $c['t']; $cfg = $c['config']; $contact = esc_attr($t['contact']['id']); ?>
<div class="famur-gearo-float" data-float data-visible="false" role="complementary" aria-label="<?= esc_attr($t['ui']['floatingCta']) ?>">
  <p><?= esc_html($t['ui']['floatingCta']) ?></p>
  <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= $contact ?>" data-cta="floating" data-prefill-context="floating" tabindex="-1" data-track="request_quote_click" data-track-location="floating"><?= esc_html($t['ui']['floatingCtaAction']) ?></a>
</div>
<div class="famur-gearo-bar" data-bar data-visible="false">
  <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= $contact ?>" data-cta="bottom-bar" data-prefill-context="bottomBar" tabindex="-1" data-track="request_quote_click" data-track-location="bottom_bar"><?= esc_html($t['ui']['requestQuote']) ?></a>
  <a class="famur-gearo-btn famur-gearo-btn--ghost famur-gearo-bar__tel" href="tel:<?= esc_attr($cfg['phoneHref']) ?>" aria-label="<?= esc_attr($t['contact']['phoneLabel'] . ' ' . $cfg['phone']) ?>" tabindex="-1" data-track="contact_phone_click" data-track-location="bottom_bar"><?= fg_icon('phone') ?></a>
</div>
