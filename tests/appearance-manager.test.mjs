import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  NT_APPEARANCE_RECORD_KEY,
  createAppearanceManager,
  ntAppearanceBootstrapScript,
  ntAppearanceHeaderMenu,
  ntApplyInlineAppearance,
  ntCreateAppearanceController,
  ntCreateMemoryAppearanceStorage,
  ntHandleAppearanceHeaderAction,
  ntRenderAppearancePanel,
  ntRenderAppearanceRoot,
  ntRenderThemeMenu,
  ntRenderThemeSwitcher,
  ntValidateAppearanceConfig,
  ntValidateThemeDefinition,
  createAppearanceController,
} from '../dist/appearance/index.js';

function fakeDocument() {
  const attributes = new Map();
  const properties = new Map();
  return {
    cookie: '',
    documentElement: {
      setAttribute: (name, value) => attributes.set(name, String(value)),
      removeAttribute: (name) => attributes.delete(name),
      getAttribute: (name) => attributes.get(name) ?? null,
      style: {
        setProperty: (name, value) => properties.set(name, value),
        removeProperty: (name) => properties.delete(name),
        getPropertyValue: (name) => properties.get(name) ?? '',
      },
    },
    attr: (name) => attributes.get(name) ?? null,
    prop: (name) => properties.get(name) ?? null,
    props: () => Object.fromEntries(properties),
  };
}

function fakeMatchMedia(active = []) {
  return (query) => ({ matches: active.includes(query), addEventListener() {}, removeEventListener() {} });
}

const ocean = { id: 'ocean', label: 'Ocean', base: 'dark', tokens: { '--nt-bg-app': '#06121f', '--nt-bg-surface': '#0b1d31' } };

function setup(config = {}, { storage = ntCreateMemoryAppearanceStorage(), media = [] } = {}) {
  const doc = fakeDocument();
  const manager = createAppearanceManager(
    { persistence: { storage }, ...config },
    { documentRef: doc, matchMediaRef: fakeMatchMedia(media), cookieString: '' },
  );
  return { doc, manager, storage };
}

test('initializes configured defaults when nothing is stored', () => {
  const { doc, manager } = setup({ theme: 'light', accent: 'green', density: 'compact' });
  const state = manager.initialize();
  assert.equal(state.theme, 'light');
  assert.equal(doc.attr('data-nt-theme'), 'light');
  assert.equal(doc.attr('data-nt-accent'), 'green');
  assert.equal(doc.attr('data-nt-density'), 'compact');
  assert.deepEqual(state.availableThemes.map((option) => option.id), ['system', 'light', 'dark', 'high-contrast']);
});

test('system choice follows the OS color scheme', () => {
  const { doc, manager } = setup({}, { media: ['(prefers-color-scheme: dark)'] });
  assert.equal(manager.initialize().theme, 'system');
  assert.equal(doc.attr('data-nt-theme'), 'dark');
});

test('switching persists through the controller cache and a new manager restores it', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const first = setup({}, { storage });
  first.manager.initialize();
  assert.equal(first.manager.setTheme('dark'), true);
  assert.equal(first.doc.attr('data-nt-theme'), 'dark');

  const second = setup({ theme: 'light' }, { storage });
  assert.equal(second.manager.initialize().theme, 'dark', 'stored choice outranks the configured default');
});

test('high contrast is a theme choice that sets the contrast axis', () => {
  const { doc, manager } = setup();
  manager.initialize();
  assert.equal(manager.setTheme('high-contrast'), true);
  assert.equal(manager.getState().theme, 'high-contrast');
  assert.equal(doc.attr('data-nt-contrast'), 'high');
  manager.setTheme('light');
  assert.equal(doc.attr('data-nt-contrast'), 'normal');
});

test('custom themes apply tokens, persist, and are withheld under high contrast', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const { doc, manager } = setup({ themes: [ocean] }, { storage });
  manager.initialize();
  assert.ok(manager.getThemeOptions().some((option) => option.id === 'ocean' && option.kind === 'custom'));
  assert.equal(manager.setTheme('ocean'), true);
  assert.equal(doc.attr('data-nt-theme'), 'dark');
  assert.equal(doc.attr('data-nt-theme-custom'), 'ocean');
  assert.equal(doc.prop('--nt-bg-app'), '#06121f');
  assert.equal(JSON.parse(storage.getItem(NT_APPEARANCE_RECORD_KEY)).customTheme, 'ocean');

  manager.setTheme('high-contrast');
  assert.equal(doc.attr('data-nt-theme-custom'), null);
  assert.equal(doc.prop('--nt-bg-app'), null, 'inline tokens are removed so high contrast wins');

  manager.setTheme('ocean');
  const restored = setup({ themes: [ocean] }, { storage });
  assert.equal(restored.manager.initialize().theme, 'ocean');
  assert.equal(restored.doc.prop('--nt-bg-surface'), '#0b1d31');
});

test('OS high contrast withholds custom tokens but keeps the choice', () => {
  const { doc, manager } = setup({ themes: [ocean], theme: 'ocean' }, { media: ['(prefers-contrast: more)'] });
  const state = manager.initialize();
  assert.equal(state.theme, 'ocean');
  assert.equal(state.customTheme, null);
  assert.equal(doc.prop('--nt-bg-app'), null);
});

test('a custom selection is dropped when the shared preference moves to another base', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const { manager } = setup({ themes: [ocean] }, { storage });
  manager.initialize();
  manager.setTheme('ocean');
  manager.controller.updatePreference({ theme: 'light' });
  assert.equal(manager.getState().theme, 'light');
  assert.equal(manager.getState().customTheme, null);
});

test('locked themes ignore stored choices and refuse switching', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const free = setup({}, { storage });
  free.manager.initialize();
  free.manager.setTheme('dark');
  const { doc, manager } = setup({ theme: 'light', allowThemeSwitching: false }, { storage });
  assert.equal(manager.initialize().theme, 'light');
  assert.equal(doc.attr('data-nt-theme'), 'light');
  assert.equal(manager.setTheme('dark'), false);
  assert.equal(ntRenderThemeSwitcher(manager.getState()), '', 'switchers are hidden when locked');
  assert.equal(ntAppearanceHeaderMenu(manager.getState(), 'Theme'), undefined);
});

test('availableThemes restricts and orders choices', () => {
  const { manager } = setup({ themes: [ocean], availableThemes: ['ocean', 'light'] });
  const state = manager.initialize();
  assert.deepEqual(state.availableThemes.map((option) => option.id), ['ocean', 'light']);
  assert.equal(state.theme, 'ocean', 'default falls back to the first available choice');
  assert.equal(manager.setTheme('dark'), false);
});

test('branding maps to the brand layer and runtime overrides persist', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const { doc, manager } = setup({ branding: { primaryColor: '#0f766e', fontFamily: 'Inter, sans-serif', borderRadius: 'small' } }, { storage });
  manager.initialize();
  assert.equal(doc.attr('data-nt-brand'), '');
  assert.equal(doc.prop('--nt-brand-primary'), '#0f766e');
  assert.equal(doc.prop('--nt-font-sans'), 'Inter, sans-serif');
  assert.equal(doc.attr('data-nt-radius'), 'small');

  const issues = manager.setBranding({ accentColor: '#7c3aed', primaryColor: 'url(x)' });
  assert.equal(issues.length, 1);
  assert.equal(doc.prop('--nt-brand-accent'), '#7c3aed');
  assert.equal(doc.prop('--nt-brand-primary'), '#0f766e', 'invalid values are dropped, not applied');
  assert.deepEqual(JSON.parse(storage.getItem(NT_APPEARANCE_RECORD_KEY)).branding, { accentColor: '#7c3aed' });

  manager.setBranding({ borderRadius: 1.5 });
  assert.equal(doc.prop('--nt-radius-scale'), '1.5');
  assert.equal(doc.attr('data-nt-radius'), null);
});

test('reset restores configured defaults and clears stored choices', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const { doc, manager } = setup({ theme: 'light', themes: [ocean] }, { storage });
  manager.initialize();
  manager.setTheme('ocean');
  manager.setDensity('spacious');
  manager.setBranding({ primaryColor: '#0f766e' });
  const state = manager.reset();
  assert.equal(state.theme, 'light');
  assert.equal(state.appearance.preference.density, 'comfortable');
  assert.equal(doc.prop('--nt-bg-app'), null);
  assert.equal(doc.attr('data-nt-brand'), null);
  assert.equal(storage.getItem(NT_APPEARANCE_RECORD_KEY), null);
  assert.equal(storage.getItem('nt_appearance_preference'), null);
});

test('persistence disabled writes nothing', () => {
  const storage = ntCreateMemoryAppearanceStorage();
  const { manager } = setup({ persistence: { enabled: false, storage }, themes: [ocean] });
  manager.initialize();
  manager.setTheme('ocean');
  manager.setDensity('compact');
  assert.equal(storage.getItem(NT_APPEARANCE_RECORD_KEY), null);
  assert.equal(storage.getItem('nt_appearance_preference'), null);
});

test('subscriptions fire on change and stop after unsubscribe and destroy', () => {
  const { manager } = setup();
  manager.initialize();
  const seen = [];
  const off = manager.subscribe((state) => seen.push(state.theme));
  manager.setTheme('dark');
  off();
  manager.setTheme('light');
  assert.deepEqual(seen, ['dark']);
  manager.subscribe((state) => seen.push(state.theme));
  manager.destroy();
  manager.setTheme('dark');
  assert.deepEqual(seen, ['dark']);
});

test('runtime theme registration and removal', () => {
  const { manager } = setup();
  manager.initialize();
  assert.deepEqual(manager.registerTheme({ id: 'system', label: 'X', base: 'dark', tokens: {} }).map((i) => i.code), ['reserved-theme-id']);
  assert.deepEqual(manager.registerTheme(ocean), []);
  manager.setTheme('ocean');
  assert.equal(manager.unregisterTheme('ocean'), true);
  assert.equal(manager.getState().theme, 'dark', 'falls back to the base theme');
  assert.equal(manager.unregisterTheme('ocean'), false);
});

test('theme definitions reject unsafe values and brand inputs', () => {
  const result = ntValidateThemeDefinition({
    id: 'risky', label: 'Risky', base: 'light',
    tokens: {
      '--nt-bg-app': 'url(https://example.invalid/track)',
      '--nt-text-primary': 'red; } body { display: none',
      '--nt-brand-primary': '#000',
      'color': 'red',
      '--nt-color-gray-50': '#fff',
      '--nt-bg-surface': '#ffffff',
    },
  });
  assert.deepEqual(Object.keys(result.value.tokens), ['--nt-color-gray-50', '--nt-bg-surface']);
  assert.deepEqual(result.issues.map((i) => [i.code, i.severity]), [
    ['unsafe-token-value', 'error'],
    ['unsafe-token-value', 'error'],
    ['invalid-token-name', 'error'],
    ['invalid-token-name', 'error'],
    ['invalid-token-name', 'warning'],
  ]);
});

test('config validation reports and replaces invalid values with safe defaults', () => {
  const { value, issues } = ntValidateAppearanceConfig({
    theme: 'neon', accent: 'pink', density: 'tight', availableThemes: ['dark', 'nope'],
    branding: { primaryColor: 'blue', borderRadius: 9 }, persistence: { storageKey: 'bad key!' },
  });
  assert.equal(value.theme, 'system');
  assert.equal(value.accent, 'purple');
  assert.equal(value.density, 'comfortable');
  assert.deepEqual(value.availableThemes, ['dark']);
  assert.deepEqual(value.branding, {});
  assert.equal(value.persistence.storageKey, NT_APPEARANCE_RECORD_KEY);
  assert.deepEqual(new Set(issues.map((i) => i.code)), new Set([
    'invalid-theme-choice', 'invalid-accent', 'invalid-density', 'invalid-color', 'invalid-radius', 'invalid-storage-key',
  ]));
});

test('SSR root attributes are deterministic and match the manager presentation', () => {
  const config = { theme: 'ocean', themes: [ocean], branding: { primaryColor: '#0f766e' } };
  const first = ntRenderAppearanceRoot(config);
  assert.deepEqual(first, ntRenderAppearanceRoot(config));
  assert.equal(first.attributes['data-nt-theme'], 'dark');
  assert.equal(first.attributes['data-nt-theme-custom'], 'ocean');
  assert.equal(first.attributes['data-nt-brand'], '');
  assert.match(first.style, /--nt-bg-app: #06121f/);
  assert.match(first.style, /--nt-brand-primary: #0f766e/);

  const { doc, manager } = setup(config);
  manager.initialize();
  for (const [name, value] of Object.entries(first.attributes)) {
    if (name !== 'data-nt-theme-preference') assert.equal(doc.attr(name), value, name);
  }

  const locked = ntRenderAppearanceRoot({ theme: 'light', allowThemeSwitching: false }, {
    preference: { theme: 'dark', accent: 'green', density: 'compact', reduceMotion: 'system', highContrast: 'system' },
  });
  assert.equal(locked.attributes['data-nt-theme'], 'light');
  assert.equal(locked.attributes['data-nt-accent'], 'green');
});

test('inline bootstrap restores a stored custom theme before the app boots', () => {
  const doc = fakeDocument();
  const storage = ntCreateMemoryAppearanceStorage({
    nt_appearance_preference: JSON.stringify({ theme: 'dark', accent: 'blue', density: 'comfortable', reduceMotion: 'system', highContrast: 'system' }),
    [NT_APPEARANCE_RECORD_KEY]: JSON.stringify({ version: 1, customTheme: 'ocean', branding: { primaryColor: '#0f766e' } }),
  });
  ntApplyInlineAppearance(doc, { localStorage: storage, matchMedia: fakeMatchMedia([]) }, 'dark', {
    key: NT_APPEARANCE_RECORD_KEY, themes: { ocean: { base: 'dark', tokens: ocean.tokens } }, branding: {},
  });
  assert.equal(doc.attr('data-nt-theme-custom'), 'ocean');
  assert.equal(doc.prop('--nt-bg-app'), '#06121f');
  assert.equal(doc.prop('--nt-brand-primary'), '#0f766e');
  assert.equal(doc.attr('data-nt-brand'), '');
});

test('bootstrap script embeds theme data without breaking out of the script element', () => {
  const script = ntAppearanceBootstrapScript({ themes: [{ ...ocean, label: '</script><script>alert(1)</script>' }] });
  assert.ok(!script.includes('</script>'));
  assert.ok(script.includes('"ocean"'));
  assert.ok(!ntAppearanceBootstrapScript().includes('"themes"'), 'no extras without themes or branding');
});

test('renderers escape labels and the header bridge routes theme actions', () => {
  const { manager } = setup({ themes: [{ ...ocean, label: '<img src=x onerror=alert(1)>' }] }, {});
  manager.initialize();
  const state = manager.getState();
  for (const html of [ntRenderAppearancePanel(state), ntRenderThemeMenu(state)]) {
    assert.ok(!html.includes('<img'), 'labels are escaped');
  }
  const menu = ntAppearanceHeaderMenu(state, 'Theme');
  assert.equal(menu.choices.length, 5);
  assert.equal(ntHandleAppearanceHeaderAction(manager, menu.choices[2].action), true);
  assert.equal(manager.getState().theme, 'dark');
  assert.equal(ntHandleAppearanceHeaderAction(manager, 'logout'), false);
});

test('nt-prefixed aliases point at the existing implementations', () => {
  assert.equal(ntCreateAppearanceController, createAppearanceController);
});

test('token values reject resource-loading functions and attribute-breaking characters', async () => {
  const { ntIsSafeTokenValue, ntSerializeAppearanceStyle, ntValidateBranding } = await import('../dist/appearance/index.js');
  for (const value of [
    'image-set("https://example.test/a.png" 1x)', 'cross-fade(red, blue)', 'image(red)', 'src(x)', 'element(#a)',
    'paint(worklet)', 'url(x)', 'URL (x)', 'expression(alert(1))', 'red" onmouseover="x', 'a&quot;b', '@import x', 'a' + String.fromCharCode(92) + '61',
  ]) assert.equal(ntIsSafeTokenValue(value), false, value);
  for (const value of ['#0f766e', 'rgb(1 2 3 / 50%)', 'color-mix(in srgb, var(--nt-accent) 20%, transparent)', 'calc(1rem + 2px)', '0.5rem'])
    assert.equal(ntIsSafeTokenValue(value), true, value);
  assert.equal(ntSerializeAppearanceStyle({ '--nt-a': 'red', '--nt-b': 'x" onclick="y', 'color': 'red' }), '--nt-a: red');
  const branding = ntValidateBranding({ fontFamily: '"Inter", sans-serif' });
  assert.equal(branding.value.fontFamily, undefined, 'double-quoted font stacks are rejected');
  assert.equal(ntValidateBranding({ fontFamily: "'Segoe UI', sans-serif" }).value.fontFamily, "'Segoe UI', sans-serif");
});
