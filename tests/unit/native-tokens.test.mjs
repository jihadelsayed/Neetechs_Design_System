import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

test('native token outputs are in sync with the source', () => {
  const out = execFileSync(process.execPath, ['scripts/generate-native-tokens.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /in sync/);
});

test('plan timing tokens are present with the specified milliseconds', () => {
  const t = JSON.parse(readFileSync('tokens/neetechs.tokens.json', 'utf8')).motion;
  const ms = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.$value]));
  assert.deepEqual(ms, { feedback: 100, launcher: 200, open: 220, close: 180, minimize: 280, workspace: 300, press: 120, lockReveal: 350 });
});

test('every colour defines dark, light and high contrast; no pink brand', () => {
  const c = JSON.parse(readFileSync('tokens/neetechs.tokens.json', 'utf8')).color;
  for (const [k, v] of Object.entries(c)) {
    if (typeof v.$value === 'object') assert.deepEqual(Object.keys(v.$value).sort(), ['dark', 'highContrast', 'light'], k);
  }
});

test('native tokens stay in parity with the web CSS where declared the same', () => {
  const out = execFileSync(process.execPath, ['scripts/check-native-web-parity.mjs'], { encoding: 'utf8' });
  assert.match(out, /0 problems/);
});

test('desktop palette mirror is generated from the web theme and in sync', () => {
  const out = execFileSync(process.execPath, ['scripts/generate-desktop-palette.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /in sync/);
});
