import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { NT_DEFAULT_APPEARANCE_PREFERENCE } from '../dist/appearance/index.js';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const hexLuminance = (hex) => {
  const channels = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045
    ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
};
const contrastRatio = (a, b) => {
  const luminances = [hexLuminance(a), hexLuminance(b)].sort((a, b) => b - a);
  return (luminances[0] + 0.05) / (luminances[1] + 0.05);
};

test('defaults to the brand purple without overriding a persisted user appearance', () => {
  assert.equal(NT_DEFAULT_APPEARANCE_PREFERENCE.accent, 'purple');
  assert.equal(NT_DEFAULT_APPEARANCE_PREFERENCE.theme, 'system');
});

test('graphite semantic palette remains centralized in the dark theme', async () => {
  const dark = await read('src/styles/themes/dark.css');
  const colors = await read('src/styles/tokens/color.css');
  for (const [role, primitive, value] of [
    ['--nt-bg-app', 'graphite-950', '#101218'],
    ['--nt-bg-sidebar', 'graphite-900', '#14161c'],
    ['--nt-bg-surface', 'graphite-850', '#1b1e27'],
    ['--nt-bg-surface-raised', 'graphite-800', '#252936'],
  ]) {
    assert.ok(dark.includes(`${role}: var(--nt-color-${primitive});`), `${role} should use the ${primitive} primitive`);
    assert.ok(colors.includes(`--nt-color-${primitive}: ${value};`), `${primitive} should be ${value}`);
  }
  assert.match(dark, /--nt-accent:\s*var\(--nt-color-purple-400\)/);
  assert.match(colors, /--nt-color-purple-600:\s*#6d3fc0/, 'the brand violet matches the native token source');
  assert.match(colors, /--nt-color-obsidian-950:\s*#0b0e14/, 'the previous ramp stays for the mark and native palettes');
  assert.match(colors, /--nt-color-brand-blue:\s*#528ef5/);
  assert.match(colors, /--nt-color-ai-lavender:\s*#a78bfa/);
});

test('legacy orange remains selectable in light and dark themes', async () => {
  const accent = await read('src/styles/appearance/accent.css');
  assert.match(accent, /\[data-nt-theme='light'\]\[data-nt-accent='orange'\]/);
  assert.match(accent, /\[data-nt-theme='dark'\]\[data-nt-accent='orange'\]/);
  assert.match(accent, /\[data-nt-theme='dark'\]\[data-nt-accent='blue'\]/);
});

test('default dark brand colors meet key contrast targets', () => {
  assert.ok(contrastRatio('#f8fafc', '#252936') >= 4.5, 'raised text must be readable');
  assert.ok(contrastRatio('#b6c2d2', '#252936') >= 4.5, 'secondary text must be readable');
  assert.ok(contrastRatio('#ffffff', '#7a4fd0') >= 4.5, 'button text must be readable');
  assert.ok(contrastRatio('#ddd6fe', '#252936') >= 4.5, 'AI text must be readable on raised panels');
});

test('amber controls and metadata remain readable', () => {
  assert.ok(contrastRatio('#94a3b8', '#252936') >= 4.5);
  assert.ok(contrastRatio('#0b0e14', '#f59e0b') >= 4.5);
  assert.ok(contrastRatio('#0b0e14', '#d97706') >= 4.5);
});
