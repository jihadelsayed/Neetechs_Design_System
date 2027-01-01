import { expect, test } from '@playwright/test';

const MOTION = '/dist/behaviors/motion.js';
const CSS = '/dist/neetechs-ui.css';

async function open(page, body, { motion } = {}) {
  await page.goto('/tests/accessibility/gallery.html');
  await page.evaluate(([html, css, level]) => {
    document.body.innerHTML = html;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = css;
    document.head.append(link);
    if (level) document.documentElement.setAttribute('data-nt-motion', level);
    return new Promise((resolve) => link.addEventListener('load', resolve));
  }, [body, CSS, motion]);
}

test('hold-to-confirm: release cancels, full hold confirms, click only asks for explicit confirmation', async ({ page }) => {
  await open(page, '<button id="h" class="nt-button nt-hold"><span class="nt-hold__fill"></span>Delete</button>');
  await page.evaluate(async (path) => {
    const m = await import(path);
    window.log = [];
    window.hold = m.ntCreateHoldToConfirm({
      element: document.getElementById('h'), duration: 500,
      onConfirm: () => window.log.push('confirm'),
      onCancel: () => window.log.push('cancel'),
      onAlternate: () => window.log.push('alternate'),
    });
  }, MOTION);
  const box = await page.locator('#h').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.waitForTimeout(150);
  expect(await page.locator('#h').getAttribute('data-nt-hold')).toBe('holding');
  await page.mouse.up();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.log)).toEqual(['cancel']);

  // Sliding off the button cancels.
  await page.mouse.down();
  await page.mouse.move(cx + box.width, cy, { steps: 4 });
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.log)).toEqual(['cancel', 'cancel']);
  await page.mouse.up();

  // A full hold confirms exactly once.
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  expect((await page.evaluate(() => window.log)).filter((e) => e === 'confirm')).toHaveLength(1);

  // Keyboard tap (no hold) and AT click never confirm: they ask the app.
  await page.evaluate(() => { window.log = []; });
  await page.locator('#h').focus();
  await page.locator('#h').dispatchEvent('click');
  expect(await page.evaluate(() => window.log)).toEqual(['alternate']);

  // Keyboard hold confirms, release early cancels.
  await page.keyboard.down('Space');
  await page.waitForTimeout(150);
  await page.keyboard.up('Space');
  expect(await page.evaluate(() => window.log)).toEqual(['alternate', 'cancel']);
  await page.evaluate(() => window.hold.destroy());
  expect(await page.locator('#h').getAttribute('data-nt-hold')).toBeNull();
});

test('action button shows success only after the task resolves, error after it rejects, cancel aborts', async ({ page }) => {
  await open(page, '<button id="a" class="nt-button nt-action"><span class="nt-action__bar"></span>Save</button>');
  const result = await page.evaluate(async (path) => {
    const m = await import(path);
    const el = document.getElementById('a');
    const seen = [];
    const c = m.ntCreateActionButton({ element: el, settleMs: 30, onStateChange: (s) => seen.push(s) });
    let release;
    const first = c.run(({ progress }) => new Promise((res) => { release = () => { progress(0.5); res('ok'); }; }));
    const during = { state: c.state, busy: el.getAttribute('aria-busy'), second: await c.run(async () => 'x') };
    release();
    const value = await first;
    const afterOk = c.state;
    await new Promise((r) => setTimeout(r, 60));
    await c.run(async () => { throw new Error('nope'); });
    const afterFail = c.state;
    await new Promise((r) => setTimeout(r, 60));
    const cancelled = c.run(({ signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new Error('abort')))));
    c.cancel();
    await cancelled;
    const afterCancel = c.state;
    c.destroy();
    return { seen, during, value, afterOk, afterFail, afterCancel, attr: el.getAttribute('data-nt-action') };
  }, MOTION);
  expect(result.during).toEqual({ state: 'pending', busy: 'true', second: undefined });
  expect(result.value).toBe('ok');
  expect([result.afterOk, result.afterFail, result.afterCancel]).toEqual(['success', 'error', 'cancelled']);
  expect(result.seen.slice(0, 2)).toEqual(['pending', 'success']);
  expect(result.attr).toBeNull();
});

test('reduced motion removes press scale, squash, overlay scale and pointer effects', async ({ page }) => {
  await open(page, '<button id="t" class="nt-button nt-tap">Tap</button><div id="m" class="nt-magnetic">m</div>', { motion: 'reduced' });
  const vars = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return ['--nt-press-scale', '--nt-squash-stretch', '--nt-overlay-scale-from'].map((n) => s.getPropertyValue(n).trim());
  });
  expect(vars).toEqual(['1', '1', '1']);
  const active = await page.evaluate(async (path) => {
    const m = await import(path);
    return m.ntCreateMagnetic({ element: document.getElementById('m') }).active;
  }, MOTION);
  expect(active).toBe(false);
});

test('tap feedback scales while pressed in full motion and recovers', async ({ page }) => {
  await open(page, '<button id="t" class="nt-button nt-tap">Tap</button>', { motion: 'full' });
  const box = await page.locator('#t').boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.waitForTimeout(250);
  expect(await page.locator('#t').evaluate((e) => getComputedStyle(e).transform)).toContain('0.97');
  await page.mouse.up();
  await page.waitForTimeout(250);
  expect(await page.locator('#t').evaluate((e) => getComputedStyle(e).transform)).toBe('none');
});

test('search expand: opens and focuses, Escape clears then collapses and returns focus', async ({ page }) => {
  await open(page, `<div id="s" class="nt-search-expand"><button id="b" aria-label="Search">S</button>
    <div class="nt-search-expand__field"><input id="i" aria-label="Search query"></div></div>`, { motion: 'full' });
  await page.evaluate(async (path) => {
    const m = await import(path);
    m.ntCreateSearchExpand({ container: document.getElementById('s'), input: document.getElementById('i'), trigger: document.getElementById('b') });
  }, MOTION);
  await page.click('#b');
  await expect(page.locator('#i')).toBeFocused();
  expect(await page.locator('#b').getAttribute('aria-expanded')).toBe('true');
  await page.keyboard.type('abc');
  await page.keyboard.press('Escape');
  expect(await page.locator('#i').inputValue()).toBe('');
  await page.keyboard.press('Escape');
  expect(await page.locator('#s').getAttribute('data-nt-expanded')).toBe('false');
  await expect(page.locator('#b')).toBeFocused();
});
