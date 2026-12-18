<?php
/** Statyczny plakat SVG (rysunek poglądowy). Zmienne: $variant ('hero'|'journey'), $label. */
defined('ABSPATH') || exit;
$gid = 'fg-grid-' . $variant;
?>
<svg viewBox="0 0 640 520" role="img" aria-label="<?= esc_attr($label) ?>" xmlns="http://www.w3.org/2000/svg" data-poster="<?= esc_attr($variant) ?>">
  <defs>
    <pattern id="<?= esc_attr($gid) ?>" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#52c3f1" stroke-opacity="0.12" stroke-width="1"/></pattern>
  </defs>
  <rect width="640" height="520" fill="url(#<?= esc_attr($gid) ?>)"/>
  <g fill="none" stroke="#52c3f1" stroke-width="2" stroke-linejoin="miter">
    <path d="M300 248 L288 500 M340 248 L352 500 M284 500 H356"/>
    <path d="M296 330 H344 M292 410 H348" stroke-opacity="0.5"/>
    <path d="M232 214 H400 L424 232 V262 H232 Z" fill="#00324a"/>
    <path d="M250 214 V196 H330 V214" stroke-opacity="0.7"/>
    <circle cx="222" cy="238" r="20" fill="#00324a"/>
    <path d="M222 218 C214 160 216 90 222 36 C230 90 234 160 222 218 Z" fill="#00405e"/>
    <path d="M205 252 C150 290 100 350 76 400 C130 372 190 320 232 258 Z" fill="#00405e"/>
    <path d="M239 252 C258 300 240 360 214 430 C262 380 288 316 250 256 Z" fill="#00405e" stroke-opacity="0.35"/>
    <path d="M242 238 H392" stroke-width="3"/>
    <rect x="296" y="224" width="46" height="28" fill="#004a49" stroke-opacity="0.9"/>
    <rect x="360" y="228" width="30" height="20" stroke-opacity="0.9"/>
  </g>
  <g fill="#52c3f1">
    <circle cx="319" cy="238" r="3.5"/><circle cx="222" cy="238" r="3.5"/><circle cx="375" cy="238" r="3.5"/>
  </g>
</svg>
