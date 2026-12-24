import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Phase 11 overlays: one stack (drawer -> dialog -> popover), submenus,
// command palette, tooltip and notification center. Fixture: tests/pages/overlays.html.

async function load(page, { theme = 'light', dir = 'ltr', reduced = false } = {}) {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.goto(`/tests/pages/overlays.html?dir=${dir}`);
  await expect(page.locator('html')).toHaveAttribute('data-fixture-ready', 'true');
  await page.evaluate((value) => document.documentElement.setAttribute('data-nt-theme', value), theme);
}
const events = (page) => page.evaluate(() => window.fixture.events);
const htmlOverflow = (page) => page.evaluate(() => getComputedStyle(document.documentElement).overflow + '|' + getComputedStyle(document.body).overflow);

test.describe('accessibility', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'ltr'], ['high-contrast', 'ltr'], ['light', 'rtl'], ['dark', 'rtl']]) {
    test(`gallery has no axe violations: ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await load(page, { theme, dir });
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, results.violations.map(({ id, help, nodes }) => `${id}: ${help} -> ${nodes.map((node) => node.target.join(' ')).join(', ')}`).join('\n')).toEqual([]);
    });
  }

  test('open palette and open submenus have no axe violations', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 900 });
    await load(page, { reduced: true });
    await page.locator('#menu-trigger').click();
    await page.locator('#m-share').click();
    await expect(page.locator('#submenu')).toBeVisible();
    const menuResults = await new AxeBuilder({ page }).include('#menu').analyze();
    expect(menuResults.violations.map(({ id }) => id)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+k');
    await expect(page.locator('#palette')).toBeVisible();
    const paletteResults = await new AxeBuilder({ page }).include('#palette').analyze();
    expect(paletteResults.violations.map(({ id }) => id)).toEqual([]);
  });
});

test.describe('overlay stack', () => {
  test('Escape closes only the top layer and each layer restores focus', async ({ page }) => {
    await load(page);
    await page.locator('#open-drawer').click();
    await expect(page.locator('#drawer')).toBeVisible();
    await page.locator('#open-dialog').click();
    await expect(page.locator('#dialog')).toBeVisible();
    await page.locator('#open-popover').click();
    await expect(page.locator('#stack-popover')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('#stack-popover')).toBeHidden();
    await expect(page.locator('#dialog')).toBeVisible();
    await expect(page.locator('#drawer')).toBeVisible();
    await expect(page.locator('#open-popover')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog')).toBeHidden();
    await expect(page.locator('#drawer')).toBeVisible();
    await expect(page.locator('#open-dialog')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer')).toBeHidden();
    await expect(page.locator('#open-drawer')).toBeFocused();
  });

  test('scroll lock is reference-counted across layers', async ({ page }) => {
    await load(page);
    const initial = await htmlOverflow(page);
    await page.locator('#open-drawer').click();
    await page.locator('#open-dialog').click();
    expect(await htmlOverflow(page)).toContain('hidden');
    await page.keyboard.press('Escape'); // dialog closes, drawer remains
    await expect(page.locator('#dialog')).toBeHidden();
    expect(await htmlOverflow(page)).toContain('hidden');
    await page.keyboard.press('Escape');
    await expect(page.locator('#drawer')).toBeHidden();
    expect(await htmlOverflow(page)).toBe(initial);
  });

  test('lower layers are inert while a higher modal is open', async ({ page }) => {
    await load(page);
    await page.locator('#open-drawer').click();
    await page.locator('#open-dialog').click();
    expect(await page.locator('#drawer').evaluate((element) => element.inert)).toBe(true);
    expect(await page.locator('main').evaluate((element) => element.inert)).toBe(true);
    await page.keyboard.press('Escape');
    expect(await page.locator('#drawer').evaluate((element) => element.inert)).toBe(false);
    expect(await page.locator('main').evaluate((element) => element.inert)).toBe(true);
    await page.keyboard.press('Escape');
    expect(await page.locator('main').evaluate((element) => element.inert)).toBe(false);
  });

  test('tab focus stays inside the top modal', async ({ page }) => {
    await load(page);
    await page.locator('#open-drawer').click();
    await page.locator('#open-dialog').click();
    for (let step = 0; step < 6; step += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#dialog')))).toBe(true);
    }
  });

  test('layers use the named z-index scale in order', async ({ page }) => {
    await load(page);
    await page.locator('#open-drawer').click();
    await page.locator('#open-dialog').click();
    const z = await page.evaluate(() => ({
      drawer: Number(getComputedStyle(document.getElementById('drawer')).zIndex),
      dialogBackdrop: Number(getComputedStyle(document.getElementById('dialog-bd')).zIndex),
    }));
    expect(z.dialogBackdrop).toBeGreaterThan(z.drawer);
    expect(z.dialogBackdrop).toBeLessThan(1000);
  });
});

test.describe('menu submenus', () => {
  // Tall enough that the menu never scrolls the page while it animates in.
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 1100 });
  });

  test('keyboard opens and closes one level at a time', async ({ page }) => {
    await load(page);
    await page.locator('#menu-trigger').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#m-open')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#m-share')).toBeFocused();
    await expect(page.locator('#m-share')).toHaveAttribute('aria-haspopup', 'menu');
    await expect(page.locator('#m-share')).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#submenu')).toBeVisible();
    await expect(page.locator('#m-share')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#s-email')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#s-link')).toBeFocused();
    await page.keyboard.press('ArrowDown'); // the disabled item is skipped and focus wraps
    await expect(page.locator('#s-email')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.locator('#subsubmenu')).toBeVisible();
    await expect(page.locator('#ss-public')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.locator('#subsubmenu')).toBeHidden();
    await expect(page.locator('#submenu')).toBeVisible();
    await expect(page.locator('#s-link')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#submenu')).toBeHidden();
    await expect(page.locator('#m-share')).toBeFocused();
    await expect(page.locator('#menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#menu-trigger')).toBeFocused();
  });

  test('arrows swap in RTL and the submenu opens on the inline-end side', async ({ page }) => {
    await load(page, { dir: 'rtl' });
    await page.locator('#menu-trigger').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#submenu')).toBeVisible();
    const sides = await page.evaluate(() => ({
      menu: document.getElementById('menu').getBoundingClientRect(),
      sub: document.getElementById('submenu').getBoundingClientRect(),
    }));
    expect(sides.sub.right).toBeLessThanOrEqual(sides.menu.left + 8);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#submenu')).toBeHidden();
  });

  test('selecting a submenu item closes the whole menu; opening one does not', async ({ page }) => {
    await load(page);
    await page.locator('#menu-trigger').click();
    await page.locator('#m-share').click();
    await expect(page.locator('#menu')).toBeVisible();
    await expect(page.locator('#submenu')).toBeVisible();
    await page.locator('#s-email').click();
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#submenu')).toBeHidden();
    expect(await events(page)).toContain('select:s-email');
  });

  test('hover opens a submenu and clicking outside closes everything', async ({ page }) => {
    await load(page);
    await page.locator('#menu-trigger').click();
    await page.locator('#m-share').hover();
    await expect(page.locator('#submenu')).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.locator('#menu')).toBeHidden();
    await expect(page.locator('#submenu')).toBeHidden();
  });

  test('the parent menu keeps its own items separate from submenu items', async ({ page }) => {
    await load(page);
    await page.locator('#menu-trigger').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await expect(page.locator('#m-delete')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#m-open')).toBeFocused();
  });
});

test.describe('command palette', () => {
  test('Ctrl+K opens a modal combobox, filters, skips disabled commands and runs on Enter', async ({ page }) => {
    await load(page);
    await page.keyboard.press('Control+k');
    const input = page.locator('#palette-input');
    await expect(page.locator('#palette')).toBeVisible();
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('role', 'combobox');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#palette [role="option"]')).toHaveCount(4);
    await expect(page.locator('#palette [role="option"][aria-selected="true"]')).toHaveText(/New invoice/);
    await input.fill('bill'); // keyword match
    await expect(page.locator('#palette [role="option"]')).toHaveCount(1);
    await input.fill('');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#palette [role="option"][aria-selected="true"]')).toHaveText(/New customer/);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#palette [role="option"][aria-selected="true"]')).toHaveText(/Open settings/);
    await page.keyboard.press('ArrowDown'); // Archive is disabled: wraps to the first
    await expect(page.locator('#palette [role="option"][aria-selected="true"]')).toHaveText(/New invoice/);
    expect(await input.getAttribute('aria-activedescendant')).toBe(await page.locator('#palette [aria-selected="true"]').getAttribute('id'));
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await expect(page.locator('#palette')).toBeHidden();
    expect(await events(page)).toEqual(['run:open-settings']);
  });

  test('empty results are announced, Escape closes and restores focus', async ({ page }) => {
    await load(page);
    await page.locator('#palette-trigger').click();
    await page.locator('#palette-input').fill('zzz');
    await expect(page.locator('#palette [role="status"]')).toHaveText('No matching commands');
    await page.keyboard.press('Enter');
    await expect(page.locator('#palette')).toBeVisible();
    expect(await events(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#palette')).toBeHidden();
    await expect(page.locator('#palette-trigger')).toBeFocused();
  });

  test('pointer selection runs the command and disabled commands do not run', async ({ page }) => {
    await load(page);
    await page.locator('#palette-trigger').click();
    await page.getByRole('option', { name: /Archive invoice/ }).click({ force: true });
    await expect(page.locator('#palette')).toBeVisible();
    await page.getByRole('option', { name: /New customer/ }).click();
    expect(await events(page)).toEqual(['run:new-customer']);
  });
});

test.describe('tooltip', () => {
  test('shows on focus, describes the trigger, and Escape dismisses without moving focus', async ({ page }) => {
    await load(page);
    await page.locator('#tip-trigger').focus();
    await expect(page.locator('#tip')).toBeVisible();
    await expect(page.locator('#tip')).toHaveAttribute('role', 'tooltip');
    expect(await page.locator('#tip-trigger').getAttribute('aria-describedby')).toContain('tip');
    await page.keyboard.press('Escape');
    await expect(page.locator('#tip')).toBeHidden();
    await expect(page.locator('#tip-trigger')).toBeFocused();
  });

  test('is hoverable: stays open while the pointer is over it', async ({ page }) => {
    await load(page);
    await page.locator('#tip-trigger').hover();
    await expect(page.locator('#tip')).toBeVisible();
    const box = await page.locator('#tip').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await page.waitForTimeout(300);
    await expect(page.locator('#tip')).toBeVisible();
    await page.mouse.move(5, 400);
    await expect(page.locator('#tip')).toBeHidden();
  });
});

test.describe('layout', () => {
  test('a tooltip near the viewport edge is shifted inside it', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await load(page);
    await page.locator('#tip-trigger').focus();
    const box = await page.locator('#tip').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  });

  test('no horizontal overflow at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await load(page);
    await page.locator('#open-drawer').click();
    await page.locator('#open-dialog').click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('visual', () => {
  for (const [theme, dir] of [['light', 'ltr'], ['dark', 'rtl'], ['high-contrast', 'ltr']]) {
    test(`overlay gallery ${theme} ${dir}`, async ({ page }) => {
      await page.setViewportSize({ width: 960, height: 900 });
      await load(page, { theme, dir, reduced: true });
      await page.locator('#menu-trigger').click();
      await page.locator('#m-share').click();
      await expect(page.locator('#submenu')).toBeVisible();
      await page.evaluate(() => window.controllers.tooltip.show());
      await expect(page).toHaveScreenshot(`overlays-gallery-${theme}-${dir}.png`);
    });
  }
});

test('a native dialog is visible only while open', async ({ page }) => {
  await load(page);
  await page.evaluate(() => {
    for (const name of ['nt-dialog', 'nt-modal', 'nt-drawer']) {
      const dialog = document.createElement('dialog');
      dialog.id = `native-${name}`;
      dialog.className = name;
      dialog.textContent = name;
      document.body.append(dialog);
    }
  });
  for (const name of ['nt-dialog', 'nt-modal', 'nt-drawer']) {
    const dialog = page.locator(`#native-${name}`);
    await expect(dialog).toBeHidden();
    await dialog.evaluate((element) => element.showModal());
    await expect(dialog).toBeVisible();
    await dialog.evaluate((element) => element.close());
    await expect(dialog).toBeHidden();
  }
});
