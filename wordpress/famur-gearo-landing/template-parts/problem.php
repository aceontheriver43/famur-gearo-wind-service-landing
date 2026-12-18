<?php defined('ABSPATH') || exit; $t = $c['t']; $p = $t['problem']; $contact = esc_attr($t['contact']['id']); ?>
<section class="famur-gearo-section famur-gearo-section--light" id="<?= esc_attr($p['id']) ?>" aria-labelledby="fg-problem-title" data-problem>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($t['nav']['items'][0]['label'] ?? '') ?></p>
      <h2 class="famur-gearo-h2" id="fg-problem-title"><?= esc_html($p['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($p['intro']) ?></p>
    </div>
    <div class="famur-gearo-problem__grid" role="group" aria-label="<?= esc_attr($p['title']) ?>" data-problem-options>
      <?php foreach ($c['problems'] as $o) : ?>
        <button type="button" class="famur-gearo-problem__opt" aria-pressed="false" data-problem-id="<?= esc_attr($o['id']) ?>">
          <?= fg_icon($o['icon'] ?? 'scope') ?>
          <strong><?= esc_html($o['label'] ?? '') ?></strong>
          <span><?= esc_html($o['hint'] ?? '') ?></span>
        </button>
      <?php endforeach; ?>
    </div>
    <div class="famur-gearo-result-wrap" aria-live="polite" data-problem-live>
      <?php foreach ($c['problems'] as $o) : ?>
        <div class="famur-gearo-result" data-problem-result="<?= esc_attr($o['id']) ?>" data-component="<?= esc_attr($o['component']) ?>">
          <h3 class="famur-gearo-result__title"><?= esc_html($o['label'] ?? '') ?></h3>
          <p class="famur-gearo-lead" style="margin-top:0.6rem"><?= esc_html($o['hint'] ?? '') ?></p>
          <p class="famur-gearo-result__title" style="margin-top:1.6rem"><?= esc_html($p['resultTitle']) ?></p>
          <ul class="famur-gearo-result__list">
            <?php foreach ($o['serviceItems'] as $s) : ?>
              <li class="famur-gearo-result__card">
                <strong class="famur-gearo-h3" style="font-size:1.05rem"><?= esc_html($s['title'] ?? '') ?></strong>
                <p><?= esc_html($s['summary'] ?? '') ?></p>
                <a class="famur-gearo-btn--text famur-gearo-btn" href="#svc-<?= esc_attr($s['id']) ?>" data-service-link="<?= esc_attr($s['id']) ?>" data-track="service_selected" data-track-service="<?= esc_attr($s['id']) ?>" data-track-origin="problem_selector"><?= esc_html($t['ui']['readMore']) ?></a>
              </li>
            <?php endforeach; ?>
          </ul>
          <div class="famur-gearo-result__foot">
            <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= $contact ?>" data-cta="problem" data-prefill-problem="<?= esc_attr($o['id']) ?>" data-prefill-component="<?= esc_attr($o['component']) ?>" data-prefill-context="<?= esc_attr('problem:' . $o['id']) ?>" data-track="request_quote_click" data-track-location="problem_selector"><?= esc_html($p['cta']) ?></a>
            <button type="button" class="famur-gearo-btn famur-gearo-btn--text" data-problem-reset><?= esc_html($p['reset']) ?></button>
            <p class="famur-gearo-result__note"><?= esc_html($p['resultNote']) ?></p>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </div>
</section>
