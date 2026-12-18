<?php defined('ABSPATH') || exit; $t = $c['t']; $g = $t['gearox']; ?>
<section class="famur-gearo-section famur-gearo-section--light" id="<?= esc_attr($g['id']) ?>" aria-labelledby="fg-gx-title" data-gearox>
  <div class="famur-gearo-container">
    <div class="famur-gearo-gx__grid">
      <div data-reveal>
        <p class="famur-gearo-eyebrow"><?= esc_html($g['eyebrow']) ?></p>
        <h2 class="famur-gearo-h2" id="fg-gx-title"><?= esc_html($g['title']) ?></h2>
        <p class="famur-gearo-lead"><?= esc_html($g['text']) ?></p>
        <h3 class="famur-gearo-eyebrow" style="margin-top:2rem"><?= esc_html($g['specTitle']) ?></h3>
        <dl class="famur-gearo-gx__specs">
          <?php foreach ($g['specs'] as $s) : ?><div><dt><?= esc_html($s['label'] ?? '') ?></dt><dd><?= esc_html($s['value'] ?? '') ?></dd></div><?php endforeach; ?>
        </dl>
        <p style="margin-top:2rem"><a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="gearox" data-prefill-problem="exchange" data-prefill-component="gearbox" data-prefill-context="gearox" data-track="request_quote_click" data-track-location="gearox"><?= esc_html($g['cta']) ?></a></p>
      </div>
      <figure class="famur-gearo-gx__media famur-gearo-figure" data-reveal>
        <?= fg_picture($c['lang'], 'gearox-gearbox', ['sizes' => '(min-width: 900px) 46vw, 100vw']) ?>
      </figure>
    </div>
  </div>
</section>
