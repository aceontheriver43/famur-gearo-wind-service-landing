<?php
defined('ABSPATH') || exit;
$t = $c['t']; $j = $t['journey']; $contact = esc_attr($t['contact']['id']);
// Do której sekcji prowadzi link w danym etapie podróży
$stepTarget = [
    'gearbox' => $t['stories']['gearbox']['id'] ?? '', 'gearbox-service' => $t['stories']['gearbox']['id'] ?? '', 'disassembly' => $t['stories']['gearbox']['id'] ?? '',
    'main-shaft' => $t['stories']['shaft']['id'] ?? '', 'main-shaft-exploded' => $t['stories']['shaft']['id'] ?? '',
    'service-view' => $t['stories']['uptower']['id'] ?? '', 'other-areas' => $t['stories']['blades']['id'] ?? '',
];
$total = count($c['states']);
?>
<section class="famur-gearo-journey" id="<?= esc_attr($j['id']) ?>" aria-labelledby="fg-journey-title" data-journey data-mode="static" data-art-src="<?= esc_url(FAMUR_GEARO_URL . 'assets/art/fgearo-4-8-126.svg') ?>" style="--fg-steps:<?= (int) $total ?>">
  <div class="famur-gearo-container famur-gearo-journey__head">
    <p class="famur-gearo-eyebrow">FAMUR Gearo</p>
    <h2 class="famur-gearo-h2" id="fg-journey-title"><?= esc_html($j['title']) ?></h2>
    <p class="famur-gearo-lead"><?= esc_html($j['intro']) ?></p>
    <a class="famur-gearo-btn famur-gearo-btn--text famur-gearo-journey__skip" href="#<?= esc_attr($t['catalogue']['id']) ?>" data-journey-skip><?= esc_html($t['ui']['skipJourney']) ?></a>
  </div>

  <div class="famur-gearo-journey__track" data-journey-track>
    <div class="famur-gearo-journey__stage" data-journey-stage>
      <div class="famur-gearo-journey__poster"><?php fg_part('poster', ['variant' => 'journey', 'label' => $j['title']]); ?></div>
      <div class="famur-gearo-journey__canvas" data-journey-canvas aria-hidden="true"></div>
      <div class="famur-gearo-journey__callouts" aria-hidden="true">
        <?php foreach (['planetary', 'lube', 'output'] as $cid) : ?>
          <span class="famur-gearo-callout" data-callout="<?= esc_attr($cid) ?>" data-visible="false"><span><?= esc_html($j['callouts'][$cid] ?? '') ?></span></span>
        <?php endforeach; ?>
      </div>
      <div class="famur-gearo-journey__hotspots" data-journey-hotspots>
        <?php foreach ($c['hotspots'] as $h) : ?>
          <button type="button" class="famur-gearo-hotspot" data-hotspot="<?= esc_attr($h['id']) ?>" data-hidden="true" aria-pressed="false" aria-label="<?= esc_attr($h['label'] ?? '') ?>"><span><?= esc_html($h['label'] ?? '') ?></span></button>
        <?php endforeach; ?>
      </div>
      <div class="famur-gearo-journey__overlay">
        <div class="famur-gearo-container">
          <ol class="famur-gearo-journey__steps" data-journey-steps>
            <?php foreach ($c['states'] as $i => $s) : ?>
              <li class="famur-gearo-journey__step" data-step="<?= esc_attr($s['id']) ?>" data-index="<?= (int) $i ?>" data-active="<?= $i === 0 ? 'true' : 'false' ?>">
                <p class="famur-gearo-journey__count"><span class="famur-gearo-sr-only"><?= esc_html($t['ui']['journeyProgress']) ?> </span><?= esc_html(sprintf('%02d / %02d', $i + 1, $total)) ?></p>
                <h3><?= esc_html($s['title'] ?? '') ?></h3>
                <p><?= esc_html($s['text'] ?? '') ?></p>
                <?php if (!empty($s['chips'])) : ?><ul class="famur-gearo-journey__chips"><?php foreach ($s['chips'] as $x) : ?><li><?= esc_html($x) ?></li><?php endforeach; ?></ul><?php endif; ?>
                <?php if (!empty($stepTarget[$s['id']])) : ?>
                  <a class="famur-gearo-btn famur-gearo-btn--text" href="#<?= esc_attr($stepTarget[$s['id']]) ?>" data-track="service_selected" data-track-origin="journey" data-track-step="<?= esc_attr($s['id']) ?>"><?= esc_html($t['ui']['readMore']) ?></a>
                <?php endif; ?>
                <?php if ($s['id'] === 'final') : ?>
                  <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= $contact ?>" data-cta="journey" data-prefill-context="journey:final" data-track="request_quote_click" data-track-location="journey"><?= esc_html($t['ui']['requestQuote']) ?></a>
                <?php endif; ?>
              </li>
            <?php endforeach; ?>
          </ol>
          <div class="famur-gearo-journey__hud" data-journey-hud>
            <div class="famur-gearo-journey__dots" role="group" aria-label="<?= esc_attr($j['title']) ?>">
              <?php foreach ($c['states'] as $i => $s) : ?>
                <button type="button" class="famur-gearo-journey__dot" data-go="<?= (int) $i ?>" aria-label="<?= esc_attr($t['ui']['journeyProgress'] . ' ' . ($i + 1) . ' ' . $t['ui']['of'] . ' ' . $total . ': ' . ($s['title'] ?? '')) ?>"<?= fg_attrs(['aria-current' => $i === 0 ? 'step' : null]) ?>></button>
              <?php endforeach; ?>
            </div>
            <p class="famur-gearo-journey__legend"><?= esc_html($t['ui']['modelDisclaimer']) ?></p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="famur-gearo-container famur-gearo-explore" data-explore>
    <h3 class="famur-gearo-explore__title"><?= esc_html($j['hotspotsTitle']) ?></h3>
    <p class="famur-gearo-explore__hint"><?= esc_html($j['hotspotsHint']) ?></p>
    <div class="famur-gearo-explore__grid">
      <div class="famur-gearo-explore__tabs" role="group" aria-label="<?= esc_attr($j['hotspotsTitle']) ?>">
        <?php foreach ($c['hotspots'] as $i => $h) : ?>
          <button type="button" class="famur-gearo-explore__tab" data-explore-tab="<?= esc_attr($h['id']) ?>" aria-pressed="<?= $i === 0 ? 'true' : 'false' ?>" aria-controls="fg-explore-<?= esc_attr($h['id']) ?>"><?= esc_html($h['label'] ?? '') ?></button>
        <?php endforeach; ?>
      </div>
      <div class="famur-gearo-explore__panels">
        <?php foreach ($c['hotspots'] as $i => $h) : ?>
          <div class="famur-gearo-explore__panel" id="fg-explore-<?= esc_attr($h['id']) ?>" data-explore-panel="<?= esc_attr($h['id']) ?>"<?= fg_attrs(['hidden' => $i !== 0 ? true : null]) ?>>
            <h3><?= esc_html($h['title'] ?? '') ?></h3>
            <p><?= esc_html($h['text'] ?? '') ?></p>
            <div class="famur-gearo-explore__chips">
              <?php foreach ((array) ($h['services'] ?? []) as $sid) : if (!isset($c['services'][$sid])) continue; ?>
                <a class="famur-gearo-badge" href="#svc-<?= esc_attr($sid) ?>" data-service-link="<?= esc_attr($sid) ?>" data-track="service_selected" data-track-service="<?= esc_attr($sid) ?>" data-track-origin="hotspot"><?= esc_html($c['services'][$sid]['title'] ?? '') ?></a>
              <?php endforeach; ?>
            </div>
            <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= $contact ?>" data-cta="hotspot" data-prefill-component="<?= esc_attr($h['component'] ?? '') ?>" data-prefill-context="<?= esc_attr('hotspot:' . $h['id']) ?>" data-track="request_quote_click" data-track-location="hotspot" data-track-component="<?= esc_attr($h['id']) ?>"><?= esc_html($j['hotspotCta']) ?></a>
          </div>
        <?php endforeach; ?>
      </div>
    </div>
  </div>
</section>
