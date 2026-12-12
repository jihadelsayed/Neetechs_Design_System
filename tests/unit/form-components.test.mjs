import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NT_COMBOBOX_DEFAULT_LABELS,
  ntBuildMonthGrid,
  ntFileMatchesAccept,
  ntFilterComboboxItems,
  ntFormatFileSize,
  ntFormatIsoDate,
  ntIsSameDate,
  ntParseIsoDate,
  ntSliderFillPercent,
  ntValidateFiles,
} from '../../dist/index.js';

// Pure helpers behind the Phase 9 form components. DOM behavior is covered by
// tests/browser/forms.spec.mjs.

test('combobox filtering is case-insensitive, honors a custom filter and keeps order', () => {
  const items = [{ value: 'a', label: 'Argentina' }, { value: 'b', label: 'Brazil' }, { value: 'c', label: 'Canada' }];
  assert.deepEqual(ntFilterComboboxItems(items, 'AR').map((item) => item.value), ['a']);
  assert.deepEqual(ntFilterComboboxItems(items, '').map((item) => item.value), ['a', 'b', 'c']);
  assert.deepEqual(ntFilterComboboxItems(items, 'zz'), []);
  assert.deepEqual(ntFilterComboboxItems(items, 'x', (item) => item.value !== 'b').map((item) => item.value), ['a', 'c']);
  assert.equal(NT_COMBOBOX_DEFAULT_LABELS.results(1), '1 result available');
  assert.equal(NT_COMBOBOX_DEFAULT_LABELS.results(4), '4 results available');
});

test('slider fill is clamped and tolerates bad ranges', () => {
  assert.equal(ntSliderFillPercent(25, 0, 100), 25);
  assert.equal(ntSliderFillPercent(150, 0, 100), 100);
  assert.equal(ntSliderFillPercent(-5, 0, 100), 0);
  assert.equal(ntSliderFillPercent(5, 10, 20), 0);
  assert.equal(ntSliderFillPercent(15, 10, 20), 50);
  assert.equal(ntSliderFillPercent(5, 10, 10), 0);
  assert.equal(ntSliderFillPercent(Number.NaN, 0, 100), 0);
});

test('file accept rules match extensions, MIME types and wildcards', () => {
  const pdf = { name: 'Report.PDF', type: 'application/pdf' };
  const png = { name: 'a.png', type: 'image/png' };
  assert.equal(ntFileMatchesAccept(pdf, '.pdf'), true);
  assert.equal(ntFileMatchesAccept(pdf, 'image/*,.pdf'), true);
  assert.equal(ntFileMatchesAccept(png, 'image/*'), true);
  assert.equal(ntFileMatchesAccept(png, 'application/pdf'), false);
  assert.equal(ntFileMatchesAccept(png, ''), true);
  assert.equal(ntFileMatchesAccept(png, undefined), true);
});

test('file validation applies type, size and count in order, counting existing files', () => {
  const file = (name, size, type) => ({ name, size, type });
  const result = ntValidateFiles(
    [file('a.pdf', 10, 'application/pdf'), file('b.txt', 10, 'text/plain'), file('c.pdf', 5000, 'application/pdf'), file('d.pdf', 10, 'application/pdf'), file('e.pdf', 10, 'application/pdf')],
    { accept: '.pdf', maxSize: 1000, maxFiles: 2, existing: 0 },
  );
  assert.deepEqual(result.accepted.map((item) => item.name), ['a.pdf', 'd.pdf']);
  assert.deepEqual(result.rejected.map((item) => [item.file.name, item.reason]), [['b.txt', 'type'], ['c.pdf', 'size'], ['e.pdf', 'count']]);
  assert.deepEqual(ntValidateFiles([file('x.pdf', 1, 'application/pdf')], { maxFiles: 1, existing: 1 }).rejected.map((item) => item.reason), ['count']);
});

test('file sizes use binary units with sensible rounding', () => {
  assert.equal(ntFormatFileSize(0), '0 B');
  assert.equal(ntFormatFileSize(512), '512 B');
  assert.equal(ntFormatFileSize(1536), '1.5 KB');
  assert.equal(ntFormatFileSize(200 * 1024), '200 KB');
  assert.equal(ntFormatFileSize(5 * 1024 * 1024), '5 MB');
  assert.equal(ntFormatFileSize(-1), '');
});

test('ISO dates parse strictly and round-trip through local calendar fields', () => {
  const date = ntParseIsoDate('2026-03-15');
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 2);
  assert.equal(date.getDate(), 15);
  assert.equal(ntFormatIsoDate(date), '2026-03-15');
  assert.equal(ntParseIsoDate('2026-02-30'), null);
  assert.equal(ntParseIsoDate('2026-13-01'), null);
  assert.equal(ntParseIsoDate('2026-3-5'), null);
  assert.equal(ntParseIsoDate(''), null);
  assert.equal(ntParseIsoDate(null), null);
  assert.equal(ntParseIsoDate('2024-02-29') !== null, true);
  assert.equal(ntParseIsoDate('2026-02-29'), null);
  assert.equal(ntIsSameDate(date, new Date(2026, 2, 15, 23, 59)), true);
  assert.equal(ntIsSameDate(date, null), false);
});

test('the month grid is six full weeks that start on the chosen weekday', () => {
  const monday = ntBuildMonthGrid(2026, 2, 1); // March 2026 starts on a Sunday
  assert.equal(monday.length, 6);
  assert.ok(monday.every((week) => week.length === 7));
  assert.equal(ntFormatIsoDate(monday[0][0]), '2026-02-23');
  assert.equal(ntFormatIsoDate(monday[0][6]), '2026-03-01');
  const sunday = ntBuildMonthGrid(2026, 2, 0);
  assert.equal(ntFormatIsoDate(sunday[0][0]), '2026-03-01');
  assert.ok(monday.every((week) => week[0].getDay() === 1));
  assert.ok(sunday.every((week) => week[0].getDay() === 0));
  const days = monday.flat();
  assert.equal(new Set(days.map(ntFormatIsoDate)).size, 42);
  // Year and leap-day boundaries.
  assert.equal(ntFormatIsoDate(ntBuildMonthGrid(2024, 1, 1).flat().find((day) => day.getMonth() === 1 && day.getDate() === 29)), '2024-02-29');
  assert.equal(ntBuildMonthGrid(2026, 0, 1).flat()[0].getFullYear() <= 2026, true);
});
