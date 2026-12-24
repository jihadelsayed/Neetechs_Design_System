import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NT_FOOTER_DEFAULT_LABELS,
  NT_FOOTER_REGIONS,
  NT_FOOTER_VARIANTS,
  ntCreateFooterConfig,
  ntFooterNavigationRegions,
  ntIsFooterVariant,
  ntRenderFooter,
} from '../../dist/index.js';
import { ntCreateNavigation } from '../../dist/navigation/index.js';

// Demonstration fixtures: links for an example site, not product data.
const menus = [
  { id: 'products', label: 'Products', children: [
    { id: 'billing', label: 'Billing', route: '/billing' },
    { id: 'more', label: 'More tools', children: [{ id: 'docs', label: 'Docs', href: 'https://docs.example.test', target: '_blank' }] },
  ] },
  { kind: 'section', id: 'company', label: 'Company', children: [
    { id: 'about', label: 'About', route: '/about' },
    { id: 'contact', label: 'Contact', action: 'open-contact' },
  ] },
  { id: 'status', label: 'Status', href: 'https://status.example.test', badge: { value: 'New', label: 'New page' } },
];
const legalMenus = [
  { id: 'privacy', label: 'Privacy policy', route: '/privacy' },
  { id: 'terms', label: 'Terms of service', route: '/terms' },
];
const socialMenus = [
  { id: 'mail', label: 'Email us', href: 'mailto:hello@example.test', icon: 'mail' },
  { id: 'code', label: 'Source code', href: 'https://code.example.test', icon: 'code', target: '_blank' },
  { id: 'blog', label: 'Blog', route: '/blog' },
];

function footer(options = {}, path = '/about') {
  const all = { menus, legalMenus, socialMenus, branding: { name: 'Example', tagline: 'Example tagline' }, copyright: { holder: 'Example Ltd', year: 2026 }, ...options };
  const engine = ntCreateNavigation({ regions: ntFooterNavigationRegions(all), currentPath: path });
  const config = ntCreateFooterConfig(all, {
    columns: engine.region(NT_FOOTER_REGIONS.main).items,
    legal: engine.region(NT_FOOTER_REGIONS.legal).items,
    social: engine.region(NT_FOOTER_REGIONS.social).items,
  });
  return { engine, config, html: config ? ntRenderFooter(config, { icons: engine.icons }) : '' };
}

test('defaults resolve to a standard footer with every region', () => {
  const config = ntCreateFooterConfig();
  assert.equal(config.variant, 'standard');
  assert.deepEqual(config.labels, NT_FOOTER_DEFAULT_LABELS);
  assert.ok(Object.values(config.regions).every(Boolean));
  assert.equal(ntRenderFooter(config), '<footer class="nt-footer nt-footer--standard" id="nt-footer" data-nt-footer></footer>');
  assert.equal(ntCreateFooterConfig({ enabled: false }), null);
});

test('columns, nested lists, legal, social, brand and copyright render on the nt-footer contract', () => {
  const { html } = footer();
  assert.match(html, /<div class="nt-footer__brand"><a class="nt-footer__brand-link" href="\/" data-nt-footer-brand data-nt-footer-internal><span class="nt-footer__brand-name">Example<\/span><\/a><p class="nt-footer__tagline">Example tagline<\/p>/);
  assert.match(html, /<nav class="nt-footer__nav" aria-label="Footer">/);
  assert.match(html, /<div class="nt-footer__column"><h2 class="nt-footer__heading" id="nt-footer-products-heading">Products<\/h2><ul class="nt-footer__list" aria-labelledby="nt-footer-products-heading">/);
  assert.match(html, /<li><span class="nt-footer__subheading" id="nt-footer-more-heading">More tools<\/span><ul class="nt-footer__list nt-footer__list--nested" aria-labelledby="nt-footer-more-heading">/);
  assert.match(html, /<h2 class="nt-footer__heading" id="nt-footer-company-heading">Company<\/h2>/);
  assert.match(html, /<a class="nt-footer__link" data-nt-nav-id="about" data-nt-footer-area="main" href="\/about" aria-current="page">About<\/a>/);
  assert.match(html, /<button type="button" class="nt-footer__link nt-footer__link--action" data-nt-nav-id="contact" data-nt-footer-area="main">Contact<\/button>/);
  assert.match(html, /data-nt-nav-id="docs"[^>]*target="_blank" rel="noopener noreferrer">Docs<span class="nt-sr-only"> \(opens in a new tab\)<\/span>/);
  // Loose top-level entries share a column without a heading.
  assert.match(html, /<div class="nt-footer__column"><ul class="nt-footer__list"><li><a class="nt-footer__link" data-nt-nav-id="status"/);
  assert.match(html, /<span class="nt-sr-only">New page<\/span>/);
  assert.match(html, /<ul class="nt-footer__social" aria-label="Social media"><li><a class="nt-footer__social-link" data-nt-nav-id="mail" data-nt-footer-area="social" href="mailto:hello@example.test" aria-label="Email us" title="Email us"><svg/);
  assert.match(html, /aria-label="Source code \(opens in a new tab\)"/);
  assert.match(html, /data-nt-nav-id="blog"[^>]*><span class="nt-footer__social-initial" aria-hidden="true">B<\/span>/);
  assert.match(html, /<div class="nt-footer__bottom"><p class="nt-footer__copyright">© 2026 Example Ltd<\/p><ul class="nt-footer__legal" aria-label="Legal"><li><a class="nt-footer__link" data-nt-nav-id="privacy" data-nt-footer-area="legal" href="\/privacy">/);
});

test('variants are presets over one renderer', () => {
  for (const variant of Object.keys(NT_FOOTER_VARIANTS)) {
    assert.ok(ntIsFooterVariant(variant));
    if (variant === 'hidden') continue;
    assert.match(footer({ variant }).html, new RegExp(`<footer class="nt-footer nt-footer--${variant}"`));
  }
  assert.equal(ntCreateFooterConfig({ variant: 'huge' }).variant, 'standard');
  const compact = footer({ variant: 'compact' }).html;
  assert.doesNotMatch(compact, /nt-footer__inner/);
  assert.match(compact, /nt-footer__bottom/);
  const minimal = footer({ variant: 'minimal' }).html;
  assert.match(minimal, /nt-footer__brand-name/);
  assert.doesNotMatch(minimal, /nt-footer__nav|nt-footer__social/);
});

test('features and regions turn parts off individually', () => {
  const { html } = footer({ features: { social: false, copyright: false }, regions: { legal: false } });
  assert.doesNotMatch(html, /nt-footer__social|nt-footer__copyright|nt-footer__legal|nt-footer__bottom/);
  assert.match(html, /nt-footer__nav/);
  assert.doesNotMatch(footer({ features: { branding: false } }).html, /nt-footer__brand-link/);
  assert.doesNotMatch(footer({ copyright: { holder: 'Example Ltd' } }).html, /© \d/);
  assert.match(footer({ copyright: { holder: 'Example Ltd', notice: 'All rights reserved.' } }).html, /© Example Ltd All rights reserved.<\/p>/);
});

test('every engine composition mode reaches the columns', () => {
  const defaults = { main: [{ id: 'base', label: 'Base', route: '/base' }] };
  const extra = [{ id: 'extra', label: 'Extra', route: '/extra' }];
  const ids = (menuMode, menusInput = extra) => {
    const engine = ntCreateNavigation({ regions: ntFooterNavigationRegions({ menuMode, menus: menusInput }, defaults) });
    return engine.region('footer').items.map((item) => item.id);
  };
  assert.deepEqual(ids('default'), ['base']);
  assert.deepEqual(ids('append'), ['base', 'extra']);
  assert.deepEqual(ids('prepend'), ['extra', 'base']);
  assert.deepEqual(ids('replace'), ['extra']);
  assert.deepEqual(ids('none'), []);
  assert.deepEqual(ids(undefined), ['base', 'extra']);
});

test('slots: start, end and bottom append or replace', () => {
  const { config } = footer();
  const appended = ntRenderFooter({ ...config, outlets: { start: 'append', end: 'append', bottom: 'append' } });
  assert.match(appended, /<p class="nt-footer__tagline">Example tagline<\/p><ul class="nt-footer__social"[\s\S]*?<\/ul><div class="nt-footer__slot" data-nt-footer-slot="start"><\/div><\/div>/);
  assert.match(appended, /<div class="nt-footer__column nt-footer__column--slot"><div class="nt-footer__slot" data-nt-footer-slot="end"><\/div><\/div><\/nav>/);
  assert.match(appended, /<\/ul><div class="nt-footer__slot" data-nt-footer-slot="bottom"><\/div><\/div><\/footer>/);
  const replaced = ntRenderFooter({ ...config, outlets: { start: 'replace', end: 'replace', bottom: 'replace' } });
  assert.doesNotMatch(replaced, /nt-footer__brand-link|nt-footer__heading|nt-footer__copyright/);
  assert.match(replaced, /<div class="nt-footer__brand"><div class="nt-footer__slot" data-nt-footer-slot="start"><\/div><\/div><div class="nt-footer__nav"><div class="nt-footer__column nt-footer__column--slot">/);
});

test('output is escaped, URL-validated and deterministic', () => {
  const engine = ntCreateNavigation({ regions: ntFooterNavigationRegions({
    menus: [{ id: 'x', label: '<script>x</script>', href: 'javascript:alert(1)' }, { id: 'ok', label: 'A & B', route: '/a?b="c"' }],
    socialMenus: [{ id: 'bad', label: 'Bad', href: 'javascript:alert(1)', icon: 'mail' }],
  }) });
  const config = ntCreateFooterConfig({ branding: { name: '"Brand"', logo: 'data:image/svg+xml,<svg/>', homeRoute: 'javascript:void(0)' }, copyright: { holder: '<b>Holder</b>', year: '<i>2026</i>' } }, {
    columns: engine.region('footer').items,
    social: engine.region('footer-social').items,
  });
  const html = ntRenderFooter(config, { icons: engine.icons });
  assert.doesNotMatch(html, /javascript:|<script|data:image|<b>|<i>/);
  assert.match(html, /&lt;b&gt;Holder&lt;\/b&gt;/);
  assert.match(html, /&quot;Brand&quot;/);
  assert.equal(ntRenderFooter(config, { icons: engine.icons }), html);
  assert.throws(() => ntRenderFooter({ ...config, id: 'x"><y' }), /id must start with a letter/);
});

test('direction and custom labels', () => {
  const html = footer({ direction: 'rtl', labels: { navigation: 'Pied de page', legal: 'Mentions légales', social: 'Réseaux' } }).html;
  assert.match(html, /id="nt-footer" data-nt-footer dir="rtl">/);
  assert.match(html, /aria-label="Pied de page"/);
  assert.match(html, /aria-label="Mentions légales"/);
  assert.match(html, /aria-label="Réseaux"/);
});
