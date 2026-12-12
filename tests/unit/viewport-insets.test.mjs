import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ntComputeKeyboardInset, ntTrackKeyboardInset } from '../../dist/index.js';

test('keyboard inset is the covered part of the layout viewport', () => {
  assert.equal(ntComputeKeyboardInset(800, 500, 0), 300);
  assert.equal(ntComputeKeyboardInset(800, 800, 0), 0);
  assert.equal(ntComputeKeyboardInset(800, 500, 100), 200);
});

test('keyboard inset ignores zoom, overscroll and bad numbers', () => {
  assert.equal(ntComputeKeyboardInset(800, 900, 0), 0);
  assert.equal(ntComputeKeyboardInset(800, 700, 150), 0);
  assert.equal(ntComputeKeyboardInset(Number.NaN, 500, 0), 0);
  assert.equal(ntComputeKeyboardInset(800, 500.4, 0), 300);
});

test('tracking without a visual viewport is a safe no-op', () => {
  const doc = { defaultView: null };
  const stop = ntTrackKeyboardInset(doc);
  assert.equal(typeof stop, 'function');
  stop();
});
