/**
 * Builds dist/neetechs-ui.css: the whole design system as one flat stylesheet
 * with every relative @import inlined (each file once, in import order).
 * Runs after copy-assets, so it reads the CSS that ships in dist/.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const seen = new Set();
const IMPORT = /@import\s+(?:url\(\s*)?(['"])(\.{1,2}\/[^'"]+)\1\s*\)?\s*;/g;

function inline(file) {
  const key = resolve(file);
  if (seen.has(key)) return '';
  seen.add(key);
  if (!existsSync(key)) throw new Error(`Missing CSS import target: ${relative(dist, key)}`);
  const source = readFileSync(key, 'utf8').replace(/^﻿/, '');
  return source.replace(IMPORT, (_match, _quote, target) => inline(join(dirname(key), target)));
}

const body = inline(join(dist, 'index.css'));
if (/@import\s/.test(body.replace(/\/\*[\s\S]*?\*\//g, ''))) throw new Error('Unresolved @import remains in the flat stylesheet.');
// Safe size reduction only: drop comments, leading indentation and blank lines (no value rewriting).
const compact = body
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .join('\n');
writeFileSync(join(dist, 'neetechs-ui.css'), `/* @neetechs/ui: flat stylesheet generated from index.css. Do not edit. */\n${compact}\n`);
console.error(`dist/neetechs-ui.css: ${seen.size} files, ${(Buffer.byteLength(compact) / 1024).toFixed(0)} KiB`);
