<?php defined('ABSPATH') || exit; $t = $c['t']; $cfg = $c['config']; ?>
<footer class="famur-gearo-footer">
  <div class="famur-gearo-container famur-gearo-footer__in">
    <p><?= esc_html($t['footer']['company']) ?></p>
    <nav class="famur-gearo-footer__links" aria-label="Footer">
      <?php if ($cfg['privacyUrl'] !== '') : ?><a href="<?= esc_url($cfg['privacyUrl']) ?>"><?= esc_html($t['footer']['privacy']) ?></a><?php else : ?><span><?= esc_html($t['footer']['privacy']) ?></span><?php endif; ?>
      <a href="#top"><?= esc_html($t['footer']['backToTop']) ?></a>
    </nav>
    <?php if (fg_is_test_env()) : ?><p class="famur-gearo-footer__legal"><?= esc_html($t['footer']['legal']) ?></p><?php endif; ?>
  </div>
</footer>
