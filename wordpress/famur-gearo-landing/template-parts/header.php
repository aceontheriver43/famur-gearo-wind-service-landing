<?php
defined('ABSPATH') || exit;
$t = $c['t']; $lang = $c['lang']; $other = $c['other'];
$logo = FAMUR_GEARO_URL . 'assets/logo/famur-gearo-horizontal-white.svg';
$altHref = $c['altUrl'] !== '' ? $c['altUrl'] : '#';
?>
<header class="famur-gearo-header" data-header>
  <div class="famur-gearo-container famur-gearo-header__in">
    <a class="famur-gearo-header__logo" href="#top" aria-label="FAMUR Gearo">
      <img src="<?= esc_url($logo) ?>" alt="" width="412" height="103" />
    </a>
    <nav class="famur-gearo-nav" aria-label="<?= esc_attr($t['nav']['aria']) ?>">
      <ul>
        <?php foreach ($t['nav']['items'] as $i) : ?>
          <li><a href="<?= fg_href($i['href']) ?>" data-nav="<?= esc_attr(ltrim($i['href'], '#')) ?>"><?= esc_html($i['label']) ?></a></li>
        <?php endforeach; ?>
      </ul>
    </nav>
    <div class="famur-gearo-header__tools">
      <div class="famur-gearo-lang" role="group" aria-label="Language / Język">
        <span aria-current="true" lang="<?= esc_attr($lang) ?>"><?= esc_html($t['ui']['langCurrent']) ?></span>
        <a href="<?= esc_url($altHref) ?>" hreflang="<?= esc_attr($other) ?>" lang="<?= esc_attr($other) ?>" aria-label="<?= esc_attr($t['ui']['langSwitch']) ?>" data-lang-switch data-sections="<?= esc_attr(fg_json($c['sectionMap'])) ?>"><?= esc_html($t['ui']['langOther']) ?></a>
      </div>
      <a class="famur-gearo-btn famur-gearo-btn--primary famur-gearo-header__cta" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="header" data-track="request_quote_click" data-track-location="header"><?= esc_html($t['ui']['requestQuote']) ?></a>
      <button class="famur-gearo-burger" type="button" aria-expanded="false" aria-controls="famur-gearo-drawer" data-burger aria-label="<?= esc_attr($t['ui']['menu']) ?>">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
    </div>
  </div>
  <div class="famur-gearo-drawer" id="famur-gearo-drawer" hidden data-drawer>
    <?php foreach ($t['nav']['items'] as $i) : ?>
      <a href="<?= fg_href($i['href']) ?>" data-drawer-link><?= esc_html($i['label']) ?></a>
    <?php endforeach; ?>
    <a class="famur-gearo-btn famur-gearo-btn--primary" href="#<?= esc_attr($t['contact']['id']) ?>" data-cta="header-drawer" data-track="request_quote_click" data-track-location="drawer" data-drawer-link><?= esc_html($t['ui']['requestQuote']) ?></a>
  </div>
</header>
