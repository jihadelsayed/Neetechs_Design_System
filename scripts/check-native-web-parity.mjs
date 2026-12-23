#!/usr/bin/env node
// DS-009: parity between the native token source and the web --nt-* CSS.
// "same" rows must match numerically (the check fails on drift); "differs" rows are recorded decisions with a reason.
// The web CSS is never modified by this check. Usage: node scripts/check-native-web-parity.mjs [--write]
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = JSON.parse(readFileSync(resolve(root, 'tokens/neetechs.tokens.json'), 'utf8'));

// ---- web declarations (dark theme for colours) ----
const decl = {};
const dirs = ['src/styles/tokens', 'src/styles/themes'];
const files = [];
for (const d of dirs) for (const f of readdirSync(resolve(root, d))) if (f.endsWith('.css') && !(d.endsWith('themes') && f !== 'dark.css')) files.push(resolve(root, d, f));
for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/(--nt-[a-z0-9-]+)\s*:\s*([^;]+);/g)) decl[m[1]] ??= m[2].trim();
function web(name, depth = 0) {
  let v = decl[name];
  if (v === undefined || depth > 8) return undefined;
  v = v.replace(/\/\*.*?\*\//g, '').trim();
  const ref = v.match(/^var\((--nt-[a-z0-9-]+)\)$/);
  if (ref) return web(ref[1], depth + 1);
  const rem = v.match(/^(-?[\d.]+)rem$/); if (rem) return parseFloat(rem[1]) * 16;
  const px = v.match(/^(-?[\d.]+)px$/); if (px) return parseFloat(px[1]);
  const ms = v.match(/^(-?[\d.]+)ms$/); if (ms) return parseFloat(ms[1]);
  return v.toLowerCase();
}
const nat = (p) => p.split('.').reduce((o, k) => o?.[k], src)?.$value;
const darkNat = (p) => { let v = nat(p); while (typeof v === 'string' && /^\{.+\}$/.test(v)) v = nat(v.slice(1, -1)); return v && typeof v === 'object' ? v.dark : v; };

// [native token, web var, status, reason]
const rows = [
  ['space.xs', '--nt-space-1', 'same'], ['space.sm', '--nt-space-2', 'same'], ['space.md', '--nt-space-3', 'same'],
  ['space.lg', '--nt-space-4', 'same'], ['space.xl', '--nt-space-6', 'same'], ['space.xxl', '--nt-space-8', 'same'],
  ['radius.base', '--nt-radius-md', 'same'],
  ['radius.panel', '--nt-radius-lg', 'same', 'web --nt-radius-panel is 16px (xl); native panels use the 12px step'],
  ['radius.small', '--nt-radius-sm', 'differs', 'native 6px has no web step (web sm is 4px); candidate to add --nt-radius-1-5 or align native to 4/8'],
  ['breakpoint.expanded', '--nt-breakpoint-lg', 'same'],
  ['breakpoint.medium', '--nt-breakpoint-sm', 'differs', 'native compact<600; web phone bound is 640. Native tracks window width, web tracks viewport'],
  ['size.touch', '--nt-target-size-default', 'same'],
  ['size.touchHit', '--nt-target-size-primary', 'differs', 'native touch target 48px (platform guidance); web primary target is 44px'],
  ['font.body', '--nt-font-size-body-sm', 'same'], ['font.title', '--nt-font-size-title-md', 'same'],
  ['font.caption', '--nt-font-size-body-xs', 'differs', 'native caption 12px; web smallest body step is 13px'],
  ['motion.close', '--nt-duration-normal', 'same'], ['motion.workspace', '--nt-duration-layout', 'same'],
  ['motion.feedback', '--nt-duration-fast', 'differs', 'plan timing token feedback=100ms; web fast=120ms (keep web value as legacy alias)'],
  ['motion.launcher', '--nt-duration-slow', 'differs', 'plan launcher=200ms; web slow=260ms'],
  ['color.text', '--nt-text-primary', 'same'],
  ['color.textSecond', '--nt-text-secondary', 'differs', 'near-identical dark values (#b9c2d0 vs #b6c2d2); native also themed for light/high contrast'],
  ['color.accent', '--nt-accent', 'differs', 'palette decision pending: web default accent is blue #528ef5, native brand is violet #6d3fc0 (no change to web defaults or saved accents)'],
  ['color.bar', '--nt-bg-sidebar', 'differs', 'neutral surface ladder differs (web obsidian navy vs native neutral); part of the palette decision'],
  ['color.surface', '--nt-bg-surface', 'differs', 'same palette decision'],
  ['color.danger', '--nt-danger', 'differs', 'native values are tuned for 4.5:1 text on surfaces; web --nt-danger is a fill colour (#ef4444)'],
  ['color.success', '--nt-success', 'differs', 'same reason as danger'],
  ['color.warning', '--nt-warning', 'differs', 'native dark #f59e0b (brand amber) vs web #fb923c'],
];

const results = [];
let failures = 0;
for (const [n, w, status, why] of rows) {
  const nv = darkNat(n);
  const wv = web(w);
  let note = why ?? '';
  if (nv === undefined) { failures++; note = `native token ${n} missing`; }
  else if (wv === undefined) { failures++; note = `web var ${w} missing`; }
  const equal = typeof nv === 'string' ? String(nv).toLowerCase() === String(wv) : nv === wv;
  if (status === 'same' && !equal) { failures++; note = `DRIFT: native ${nv} vs web ${wv}`; }
  if (status === 'differs' && equal) note = 'values now match; promote this row to "same"';
  results.push({ n, w, nv, wv, status, equal, note });
}

const table = results.map((r) => `| \`${r.n}\` | \`${r.w}\` | ${r.nv} | ${r.wv} | ${r.status === 'same' ? (r.equal ? 'same' : '**DRIFT**') : 'differs'} | ${r.note} |`).join('\n');
const doc = `# Web ↔ native token parity (DS-009)

Generated by \`scripts/check-native-web-parity.mjs --write\`; do not edit. Compares \`tokens/neetechs.tokens.json\` (dark values) with the web \`--nt-*\` CSS. The web CSS is not modified, defaults and saved preferences are untouched. Dimensions are px, durations ms.

"same" rows are enforced by \`npm run check:native-parity\`; "differs" rows are recorded decisions awaiting owner review (palette: DS-001).

| Native token | Web variable | Native | Web | Status | Note |
|---|---|---|---|---|---|
${table}
`;
const out = resolve(root, 'docs/tokens/WEB_NATIVE_PARITY.md');
if (process.argv.includes('--write')) { writeFileSync(out, doc); console.log('wrote docs/tokens/WEB_NATIVE_PARITY.md'); }
else if (!existsSync(out) || readFileSync(out, 'utf8').replace(/\r\n/g, '\n') !== doc) { console.error('parity doc is stale: run with --write'); failures++; }
const same = results.filter((r) => r.status === 'same').length;
console.log(`parity: ${same} enforced rows, ${results.length - same} recorded differences, ${failures} problems`);
for (const r of results) if (r.note.startsWith('DRIFT') || r.note.includes('missing') || r.note.startsWith('values now')) console.error(`${r.n}: ${r.note}`);
process.exit(failures ? 1 : 0);
