import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import {
  ntCheckBrandContrast,
  ntContrastRatio,
  ntParseColor,
  ntRelativeLuminance,
} from '../dist/appearance/index.js';
import { APPLICATION_INPUT_TOKENS, analyzeCssText } from '../scripts/check-design-tokens.mjs';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const declared = (css) => new Set(analyzeCssText(css).declarations.map(({ token }) => token));

test('parses hex and opaque rgb colors, rejects the rest', () => {
  assert.deepEqual(ntParseColor('#fff'), { r: 255, g: 255, b: 255 });
  assert.deepEqual(ntParseColor('#528EF5'), { r: 82, g: 142, b: 245 });
  assert.deepEqual(ntParseColor('rgb(1, 2, 3)'), { r: 1, g: 2, b: 3 });
  assert.deepEqual(ntParseColor('rgb(1 2 3 / 1)'), { r: 1, g: 2, b: 3 });
  assert.equal(ntParseColor('rgba(1, 2, 3, 0.5)'), null);
  assert.equal(ntParseColor('rgb(300, 0, 0)'), null);
  assert.equal(ntParseColor('red'), null);
  assert.equal(ntParseColor('#12345'), null);
});

test('computes WCAG luminance and contrast ratios', () => {
  assert.equal(ntRelativeLuminance({ r: 0, g: 0, b: 0 }), 0);
  assert.equal(ntRelativeLuminance({ r: 255, g: 255, b: 255 }), 1);
  assert.equal(ntContrastRatio('#000', '#fff'), 21);
  assert.equal(ntContrastRatio('#fff', '#000'), 21);
  assert.equal(ntContrastRatio('#777', '#777'), 1);
  assert.equal(ntContrastRatio('#767676', '#ffffff'), 4.54);
  assert.equal(ntContrastRatio('nope', '#fff'), null);
});

test('brand contrast check passes an accessible brand and reports both canvases', () => {
  const report = ntCheckBrandContrast({ primary: '#1d4ed8' });
  assert.equal(report.ok, false, '#1d4ed8 is too dark for focus rings on the dark canvas');
  assert.ok(report.textOnPrimary >= 4.5);
  assert.deepEqual(report.issues.map((i) => [i.check, i.theme]), [['primary-on-canvas', 'dark']]);

  const lightOnly = ntCheckBrandContrast({ primary: '#1d4ed8', themes: ['light'] });
  assert.equal(lightOnly.ok, true);
  assert.deepEqual(lightOnly.issues, []);
});

test('brand contrast check flags unreadable button text and invalid input', () => {
  const pale = ntCheckBrandContrast({ primary: '#fde68a' });
  assert.ok(pale.issues.some((i) => i.check === 'text-on-primary' && i.required === 4.5));
  assert.ok(pale.issues.some((i) => i.check === 'primary-on-canvas' && i.theme === 'light'));

  const fixed = ntCheckBrandContrast({ primary: '#f59e0b', primaryContrast: '#0b0e14', themes: ['dark'] });
  assert.equal(fixed.ok, true);

  const invalid = ntCheckBrandContrast({ primary: 'var(--x)' });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.issues[0].check, 'invalid-color');
});

test('the library never declares application input tokens and always reads them with a fallback', async () => {
  const brand = await read('src/styles/appearance/brand.css');
  const analysis = analyzeCssText(brand);
  const declaredInputs = analysis.declarations.filter(({ token }) => APPLICATION_INPUT_TOKENS.includes(token));
  assert.deepEqual(declaredInputs, []);
  const reads = analysis.usages.filter(({ token }) => APPLICATION_INPUT_TOKENS.includes(token));
  assert.ok(reads.length >= 3);
  assert.ok(reads.every((usage) => usage.hasFallback));
});

test('brand layer excludes explicit high contrast and forced colors', async () => {
  const brand = await read('src/styles/appearance/brand.css');
  assert.match(brand, /@media not \(forced-colors: active\)/);
  assert.match(brand, /\[data-nt-brand\]:not\(\[data-nt-contrast='high'\]\)/);
  const index = await read('src/styles/index.css');
  const order = ['accent.css', 'density.css', 'shape.css', 'brand.css', 'high-contrast.css'].map((f) => index.indexOf(f));
  assert.ok(order.every((at) => at > 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'brand loads after accents and before high contrast');
});

test('every theme defines the highlight role family', async () => {
  const roles = ['--nt-highlight-preset', '--nt-highlight', '--nt-highlight-bg', '--nt-highlight-border', '--nt-highlight-text'];
  for (const theme of ['dark', 'light', 'high-contrast']) {
    const tokens = declared(await read(`src/styles/themes/${theme}.css`));
    for (const role of roles) assert.ok(tokens.has(role), `${theme} is missing ${role}`);
  }
});

test('layout and customization tokens keep their names and defaults', async () => {
  const layout = await read('src/styles/tokens/layout.css');
  for (const [token, value] of [
    ['--nt-header-height', '4rem'],
    ['--nt-sidebar-width', '16rem'],
    ['--nt-sidebar-width-collapsed', '4.5rem'],
    ['--nt-content-max-width', '90rem'],
  ]) {
    assert.match(layout, new RegExp(`${token}: ${value.replace('.', '\\.')};`));
  }
  const radius = await read('src/styles/tokens/radius.css');
  assert.match(radius, /--nt-radius-scale: 1;/);
  assert.match(radius, /--nt-radius-button: calc\(var\(--nt-radius-md\) \* var\(--nt-radius-scale\)\);/);
  assert.match(radius, /--nt-radius-pill: var\(--nt-radius-full\);/);
  const typography = await read('src/styles/tokens/typography.css');
  assert.match(typography, /--nt-font-heading: var\(--nt-font-sans\);/);
});

test('color-bearing component tokens re-resolve inside nested appearance scopes', async () => {
  const scope = /:root,\s*\[data-nt-theme\],\s*\[data-nt-accent\],\s*\[data-nt-contrast\],\s*\[data-nt-brand\] \{/;
  for (const name of ['header', 'sidebar', 'footer', 'input', 'card']) {
    const css = await read(`src/styles/tokens/components/${name}.css`);
    assert.match(css, scope, `${name} component colors must use the theme scope selector`);
  }
});

test('dark theme surfaces use the graphite primitives instead of literals', async () => {
  const dark = await read('src/styles/themes/dark.css');
  for (const literal of ['#101218', '#14161c', '#1b1e27', '#252936', '#2d3140', '#3b4052', '#5b6375']) {
    assert.ok(!dark.toLowerCase().includes(literal), `${literal} should be a primitive`);
  }
});
