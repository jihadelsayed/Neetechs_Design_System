import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const CSS = '/dist/neetechs-ui.css';
const MOTION = '/dist/behaviors/motion.js';

const SHOWCASE = `
<main id="showcase" style="padding:16px;display:grid;gap:12px;max-inline-size:28rem;background:var(--nt-surface-page, transparent);color:var(--nt-text-primary)">
  <h1 style="margin:0;font:var(--nt-text-heading-sm, inherit)">Motion patterns</h1>
  <button class="nt-button nt-button--secondary nt-tap">Tap feedback</button>
  <label class="nt-switch nt-switch--squash"><input class="nt-switch__input" type="checkbox" role="switch" checked>
    <span class="nt-switch__track"><span class="nt-switch__thumb"></span></span>
    <span class="nt-switch__body"><span class="nt-switch__label">Squash switch</span></span></label>
  <button id="hold" class="nt-button nt-button--danger nt-hold" data-nt-hold="holding"><span class="nt-hold__fill"></span>Hold to delete</button>
  <button id="act" class="nt-button nt-button--primary nt-action" data-nt-action="pending" data-nt-progress="determinate" style="--nt-action-progress:0.6" aria-busy="true"><span class="nt-action__bar"></span>Saving</button>
  <div id="srch" class="nt-search-expand" data-nt-expanded="true"><button class="nt-button nt-button--ghost" aria-label="Search" aria-expanded="true">Search</button>
    <div class="nt-search-expand__field"><input class="nt-input" aria-label="Search query" placeholder="Search"></div></div>
  <div class="nt-handoff" data-nt-loaded="true"><div class="nt-handoff__skeleton"><div class="nt-skeleton nt-skeleton--text"></div></div><div class="nt-handoff__content">Loaded content</div></div>
  <button class="nt-button nt-button--ghost nt-heart" aria-pressed="true" aria-label="Favourite">Favourite</button>
</main>`;

async function load(page, { theme, dir, motion }) {
  await page.goto('/tests/accessibility/gallery.html');
  await page.evaluate(([html, css, theme, dir, motion]) => {
    document.documentElement.dir = dir;
    document.documentElement.setAttribute('data-nt-theme', theme);
    document.documentElement.setAttribute('data-nt-motion', motion);
    document.body.innerHTML = html;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = css;
    document.head.append(link);
    return new Promise((r) => link.addEventListener('load', r));
  }, [SHOWCASE, CSS, theme, dir, motion]);
  await page.evaluate(() => document.fonts.ready);
}

for (const theme of ['light', 'dark', 'high-contrast']) {
  for (const dir of ['ltr', 'rtl']) {
    test(`showcase ${theme} ${dir}: no axe violations and stable screenshot`, async ({ page }) => {
      await page.setViewportSize({ width: 480, height: 720 });
      await load(page, { theme, dir, motion: 'reduced' });
      const results = await new AxeBuilder({ page }).include('#showcase').analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      await expect(page.locator('#showcase')).toHaveScreenshot(`motion-patterns-${theme}-${dir}.png`, {
        animations: 'disabled', threshold: 0.3, maxDiffPixelRatio: 0.04,
      });
    });
  }
}

test('RTL: hold fill and action bar grow from the inline start (right edge)', async ({ page }) => {
  await load(page, { theme: 'dark', dir: 'rtl', motion: 'full' });
  const origins = await page.evaluate(() => ({
    hold: getComputedStyle(document.querySelector('.nt-hold__fill')).transformOrigin,
    bar: getComputedStyle(document.querySelector('.nt-action__bar')).transformOrigin,
  }));
  for (const value of Object.values(origins)) expect(parseFloat(value)).toBeGreaterThan(50); // x > 0 means right side
  await load(page, { theme: 'dark', dir: 'ltr', motion: 'full' });
  const ltr = await page.evaluate(() => getComputedStyle(document.querySelector('.nt-hold__fill')).transformOrigin);
  expect(parseFloat(ltr)).toBe(0);
});

test('reduced motion: every pattern transitions in effectively zero time and nothing scales', async ({ page }) => {
  await load(page, { theme: 'dark', dir: 'ltr', motion: 'reduced' });
  const report = await page.evaluate(() => {
    const ms = (v) => Math.max(...v.split(',').map((t) => parseFloat(t) * (t.trim().endsWith('ms') ? 1 : 1000)));
    const sel = ['.nt-action__bar', '.nt-search-expand__field', '.nt-handoff__content', '.nt-heart', '.nt-tap'];
    return {
      durations: sel.map((s) => [s, ms(getComputedStyle(document.querySelector(s)).transitionDuration)]),
      heartAnimation: getComputedStyle(document.querySelector('.nt-heart')).animationName,
    };
  });
  for (const [selector, ms] of report.durations) expect(ms, selector).toBeLessThanOrEqual(1);
  expect(report.heartAnimation).toBe('none');
  // The hold fill is an honest clock and keeps its linear hold time; its snap-back is instant.
  const hold = await page.evaluate(() => {
    const fill = document.querySelector('.nt-hold__fill');
    const holding = getComputedStyle(fill);
    const kept = [holding.transitionTimingFunction, holding.transitionDuration];
    document.getElementById('hold').setAttribute('data-nt-hold', 'idle');
    return { kept, idle: getComputedStyle(fill).transitionDuration };
  });
  expect(hold.kept).toEqual(['linear', '1.2s']);
  expect(parseFloat(hold.idle)).toBeLessThan(0.001);
});

test('full motion: hold uses a linear fill for the hold time and a fast ease-out on cancel', async ({ page }) => {
  await load(page, { theme: 'dark', dir: 'ltr', motion: 'full' });
  const css = await page.evaluate(() => {
    const fill = document.querySelector('.nt-hold__fill');
    const holding = getComputedStyle(fill);
    const h = { fn: holding.transitionTimingFunction, dur: holding.transitionDuration };
    document.getElementById('hold').setAttribute('data-nt-hold', 'idle');
    const idle = getComputedStyle(fill);
    return { holding: h, idle: { fn: idle.transitionTimingFunction, dur: idle.transitionDuration } };
  });
  expect(css.holding.fn).toBe('linear');
  expect(css.holding.dur).toBe('1.2s');
  expect(css.idle.fn).not.toBe('linear');
  expect(parseFloat(css.idle.dur)).toBeLessThan(0.2);
});

test('skeleton handoff keeps its height and hides the skeleton from assistive tech and tab order', async ({ page }) => {
  await load(page, { theme: 'light', dir: 'ltr', motion: 'full' });
  const sizes = await page.evaluate(() => {
    const box = document.querySelector('.nt-handoff');
    const a = box.getBoundingClientRect().height;
    box.setAttribute('data-nt-loaded', 'false');
    const b = box.getBoundingClientRect().height;
    const skeleton = getComputedStyle(document.querySelector('.nt-handoff__skeleton'));
    return { a, b, vis: skeleton.visibility };
  });
  expect(Math.abs(sizes.a - sizes.b)).toBeLessThan(1);
  expect(sizes.vis).toBe('visible');
  await page.evaluate(() => document.querySelector('.nt-handoff').setAttribute('data-nt-loaded', 'true'));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.nt-handoff__skeleton')).visibility)).toBe('hidden');
});

test('origin-aware overlay grows from the trigger and stays unreachable while closed', async ({ page }) => {
  await page.goto('/tests/accessibility/gallery.html');
  await page.evaluate(([css]) => {
    document.body.innerHTML = '<button id="t" style="position:absolute;left:300px;top:40px">T</button><div id="o" class="nt-origin" style="position:absolute;left:200px;top:90px;width:200px;height:100px"><button id="inner">In</button></div>';
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = css; document.head.append(link);
    return new Promise((r) => link.addEventListener('load', r));
  }, [CSS]);
  const result = await page.evaluate(async (path) => {
    const m = await import(path);
    const o = document.getElementById('o');
    m.ntSetOverlayOrigin(o, document.getElementById('t'));
    const closed = getComputedStyle(o).visibility;
    o.setAttribute('data-state', 'open');
    await new Promise((r) => setTimeout(r, 300));
    return { closed, open: getComputedStyle(o).visibility, origin: getComputedStyle(o).transformOrigin, x: o.style.getPropertyValue('--nt-origin-x'), y: o.style.getPropertyValue('--nt-origin-y') };
  }, MOTION);
  expect(result.closed).toBe('hidden');
  expect(result.open).toBe('visible');
  expect(parseInt(result.x)).toBeGreaterThan(100); // trigger centre relative to the overlay's left edge
  expect(parseInt(result.x)).toBeLessThanOrEqual(200);
  expect(result.y).toBe('0px');
});
