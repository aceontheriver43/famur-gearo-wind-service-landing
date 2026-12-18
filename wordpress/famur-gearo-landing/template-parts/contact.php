<?php
defined('ABSPATH') || exit;
$t = $c['t']; $s = $c['s']; $k = $t['contact']; $f = $k['fields']; $cfg = $c['config']; $lang = $c['lang'];
$opt = function (array $ids, array $labels) { return array_map(fn($id) => ['id' => $id, 'label' => $labels[$id] ?? $id], $ids); };
$problemOpts = $opt($s['formProblemOptions'], $k['problemOptions']);
$componentOpts = $opt($s['formComponentOptions'], $t['ui']['components']);
$statusOpts = $opt($s['formStatusOptions'], $k['statusOptions']);
$demo = $cfg['formMode'] === 'demo' || $cfg['formEndpoint'] === '';
$mode = $demo ? 'demo' : 'live';
$messages = [
    'errors' => $k['errors'], 'successTitle' => $k['successTitle'], 'successText' => $k['successText'], 'errorTitle' => $k['errorTitle'], 'errorText' => $k['errorText'],
    'demoTitle' => $k['demoResultTitle'], 'demoText' => $k['demoResultText'], 'contextPrefix' => $lang === 'pl' ? 'Zapytanie dotyczy' : 'Your enquiry concerns',
    'problems' => $k['problemOptions'], 'services' => array_map(fn($v) => $v['title'] ?? '', $c['services']), 'components' => $t['ui']['components'],
    'hotspots' => array_combine(array_column($c['hotspots'], 'id'), array_map(fn($h) => $h['label'] ?? '', $c['hotspots'])),
    'stories' => array_combine(array_column($c['stories'], 'key'), array_map(fn($x) => $x['eyebrow'] ?? '', $c['stories'])),
];
?>
<section class="famur-gearo-section famur-gearo-contact" id="<?= esc_attr($k['id']) ?>" aria-labelledby="fg-contact-title" data-contact>
  <?php fg_part('deckart', ['pos' => 'bottom']); ?>
  <div class="famur-gearo-container">
    <div class="famur-gearo-head" data-reveal>
      <p class="famur-gearo-eyebrow"><?= esc_html($t['nav']['items'][4]['label'] ?? '') ?></p>
      <h2 class="famur-gearo-h2" id="fg-contact-title"><?= esc_html($k['title']) ?></h2>
      <p class="famur-gearo-lead"><?= esc_html($k['intro']) ?></p>
    </div>
    <div class="famur-gearo-contact__grid">
      <form class="famur-gearo-form" id="famur-gearo-form" method="post" action="#" novalidate
        data-form data-mode="<?= esc_attr($mode) ?>" data-adapter="<?= esc_attr($cfg['formAdapter']) ?>"<?= fg_attrs(['data-endpoint' => $cfg['formEndpoint'] ?: null, 'data-unit-tag' => $cfg['unitTag'] ?: null]) ?> data-lang="<?= esc_attr($lang) ?>">
        <p class="famur-gearo-form__ctx" data-form-ctx hidden>
          <span><strong data-form-ctx-label></strong></span>
          <button type="button" data-form-ctx-clear><?= esc_html($t['ui']['close']) ?></button>
        </p>
        <div class="famur-gearo-form__row famur-gearo-form__row--2">
          <div class="famur-gearo-field">
            <label for="fg-name"><?= esc_html($f['name']) ?> <span aria-hidden="true">*</span></label>
            <input class="famur-gearo-input" id="fg-name" name="name" type="text" autocomplete="name" required aria-describedby="fg-name-err" />
            <p class="famur-gearo-form__err" id="fg-name-err" data-err-for="name"></p>
          </div>
          <div class="famur-gearo-field">
            <label for="fg-company"><?= esc_html($f['company']) ?></label>
            <input class="famur-gearo-input" id="fg-company" name="company" type="text" autocomplete="organization" />
          </div>
        </div>
        <div class="famur-gearo-field">
          <label for="fg-email"><?= esc_html($f['email']) ?> <span aria-hidden="true">*</span></label>
          <input class="famur-gearo-input" id="fg-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="fg-email-err" />
          <p class="famur-gearo-form__err" id="fg-email-err" data-err-for="email"></p>
        </div>
        <div class="famur-gearo-field">
          <label for="fg-problem"><?= esc_html($f['problem']) ?></label>
          <select class="famur-gearo-select" id="fg-problem" name="problem">
            <option value=""><?= esc_html($k['choose']) ?></option>
            <?php foreach ($problemOpts as $o) : ?><option value="<?= esc_attr($o['id']) ?>"><?= esc_html($o['label']) ?></option><?php endforeach; ?>
          </select>
        </div>
        <div class="famur-gearo-field">
          <label for="fg-message"><?= esc_html($f['message']) ?> <span aria-hidden="true">*</span></label>
          <textarea class="famur-gearo-textarea" id="fg-message" name="message" rows="5" required aria-describedby="fg-message-hint fg-message-err"></textarea>
          <p class="famur-gearo-form__hint" id="fg-message-hint"><?= esc_html($f['messageHint']) ?></p>
          <p class="famur-gearo-form__err" id="fg-message-err" data-err-for="message"></p>
        </div>

        <button type="button" class="famur-gearo-btn famur-gearo-btn--text famur-gearo-form__toggle" aria-expanded="false" aria-controls="fg-more" data-form-more data-label-show="<?= esc_attr($f['moreToggle']) ?>" data-label-hide="<?= esc_attr($f['moreToggleHide']) ?>"><?= esc_html($f['moreToggle']) ?></button>
        <div class="famur-gearo-form__more" id="fg-more" hidden data-form-more-panel>
          <div class="famur-gearo-form__row famur-gearo-form__row--2">
            <div class="famur-gearo-field"><label for="fg-phone"><?= esc_html($f['phone']) ?></label><input class="famur-gearo-input" id="fg-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" /></div>
            <div class="famur-gearo-field"><label for="fg-country"><?= esc_html($f['country']) ?></label><input class="famur-gearo-input" id="fg-country" name="country" type="text" autocomplete="country-name" /></div>
          </div>
          <div class="famur-gearo-form__row famur-gearo-form__row--2">
            <div class="famur-gearo-field"><label for="fg-manufacturer"><?= esc_html($f['manufacturer']) ?></label><input class="famur-gearo-input" id="fg-manufacturer" name="manufacturer" type="text" /></div>
            <div class="famur-gearo-field"><label for="fg-model"><?= esc_html($f['model']) ?></label><input class="famur-gearo-input" id="fg-model" name="model" type="text" /></div>
          </div>
          <div class="famur-gearo-form__row famur-gearo-form__row--2">
            <div class="famur-gearo-field">
              <label for="fg-component"><?= esc_html($f['component']) ?></label>
              <select class="famur-gearo-select" id="fg-component" name="component">
                <option value=""><?= esc_html($k['choose']) ?></option>
                <?php foreach ($componentOpts as $o) : ?><option value="<?= esc_attr($o['id']) ?>"><?= esc_html($o['label']) ?></option><?php endforeach; ?>
              </select>
            </div>
            <div class="famur-gearo-field"><label for="fg-component-model"><?= esc_html($f['componentModel']) ?></label><input class="famur-gearo-input" id="fg-component-model" name="componentModel" type="text" /></div>
          </div>
          <div class="famur-gearo-form__row famur-gearo-form__row--2">
            <div class="famur-gearo-field"><label for="fg-count"><?= esc_html($f['count']) ?></label><input class="famur-gearo-input" id="fg-count" name="turbineCount" type="number" min="1" inputmode="numeric" /></div>
            <div class="famur-gearo-field"><label for="fg-date"><?= esc_html($f['date']) ?></label><input class="famur-gearo-input" id="fg-date" name="date" type="text" /></div>
          </div>
          <div class="famur-gearo-field">
            <label for="fg-status"><?= esc_html($f['status']) ?></label>
            <select class="famur-gearo-select" id="fg-status" name="status">
              <option value=""><?= esc_html($k['choose']) ?></option>
              <?php foreach ($statusOpts as $o) : ?><option value="<?= esc_attr($o['id']) ?>"><?= esc_html($o['label']) ?></option><?php endforeach; ?>
            </select>
          </div>
          <?php if ($demo || $cfg['formAdapter'] === 'cf7') : ?>
            <div class="famur-gearo-field">
              <label for="fg-files"><?= esc_html($f['attachments']) ?></label>
              <input class="famur-gearo-input" id="fg-files" name="attachments" type="file" multiple<?= fg_attrs(['disabled' => $demo ? true : null]) ?> aria-describedby="fg-files-hint" />
              <p class="famur-gearo-form__hint" id="fg-files-hint"><?= $demo ? esc_html($f['attachmentsHint']) : '' ?></p>
            </div>
          <?php endif; ?>
        </div>

        <input type="hidden" name="context" value="" data-ctx-context />
        <input type="hidden" name="service" value="" data-ctx-service />
        <input type="hidden" name="page" value="" data-ctx-page />
        <input type="hidden" name="utm" value="" data-ctx-utm />
        <input type="hidden" name="formLang" value="<?= esc_attr($lang) ?>" />
        <div class="famur-gearo-hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" /></label></div>

        <div class="famur-gearo-field">
          <label class="famur-gearo-check" for="fg-consent">
            <input id="fg-consent" name="consent" type="checkbox" required aria-describedby="fg-consent-err" />
            <span><?= esc_html($f['consent']) ?>
              <?php if ($cfg['privacyUrl'] !== '') : ?> <a href="<?= esc_url($cfg['privacyUrl']) ?>" target="_blank" rel="noopener"><?= esc_html($f['privacy']) ?></a>
              <?php else : ?> <span data-todo="privacy-url">(<?= esc_html($f['privacy']) ?>)</span><?php endif; ?>
            </span>
          </label>
          <p class="famur-gearo-form__err" id="fg-consent-err" data-err-for="consent"></p>
        </div>

        <button type="submit" class="famur-gearo-btn famur-gearo-btn--primary" data-form-submit data-label="<?= esc_attr($f['submit']) ?>" data-label-sending="<?= esc_attr($f['sending']) ?>"><?= esc_html($f['submit']) ?></button>
        <?php if ($demo) : ?><p class="famur-gearo-form__notice" data-demo-notice><?= esc_html($k['demoNotice']) ?></p><?php endif; ?>
        <div class="famur-gearo-form__status" role="status" aria-live="polite" tabindex="-1" data-form-status hidden></div>
        <script type="application/json" data-form-messages><?= fg_json($messages) ?></script>
      </form>

      <aside class="famur-gearo-direct" aria-labelledby="fg-direct-title">
        <h3 id="fg-direct-title"><?= esc_html($k['directTitle']) ?></h3>
        <address><?php foreach ($k['address'] as $l) : ?><?= esc_html($l) ?><br /><?php endforeach; ?></address>
        <dl>
          <div><dt><?= esc_html($k['emailLabel']) ?></dt><dd><a href="mailto:<?= esc_attr($cfg['email']) ?>" data-track="contact_email_click"><?= esc_html($cfg['email']) ?></a></dd></div>
          <div><dt><?= esc_html($k['phoneLabel']) ?></dt><dd><a href="tel:<?= esc_attr($cfg['phoneHref']) ?>" data-track="contact_phone_click"><?= esc_html($cfg['phone']) ?></a></dd></div>
          <?php if ($cfg['emergencyPhone'] !== '') : ?><div><dt><?= esc_html($k['emergencyLabel']) ?></dt><dd><a href="tel:<?= esc_attr(preg_replace('/[^+\d]/', '', $cfg['emergencyPhone'])) ?>" data-track="contact_phone_click" data-track-kind="emergency"><?= esc_html($cfg['emergencyPhone']) ?></a></dd></div><?php endif; ?>
        </dl>
      </aside>
    </div>
  </div>
</section>
