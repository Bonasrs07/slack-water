import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}

test.beforeEach(({ page }) => page.goto('/'));

test('repairs the whole week, one allowed move at a time', async ({ page }) => {
  const repair = (sentence: RegExp) =>
    page.getByRole('listitem').filter({ hasText: sentence }).getByRole('button', { name: 'Repair' }).click();

  await expect(page.getByRole('heading', { name: '4 rules are broken' })).toBeVisible();
  await repair(/^Friday night has nobody/);
  await page.getByRole('button', { name: 'Add: Nia Brook' }).click();
  await expect(page.getByRole('status')).toHaveText('Nia Brook takes Friday night. One rule is no longer broken.');

  await page.getByRole('button', { name: 'Petra Holm, Wednesday evening' }).click();
  await page.getByRole('button', { name: 'Hand over: Nia Brook' }).click();

  await repair(/^Sami Okoro finishes Wednesday evening/);
  await page.getByRole('button', { name: 'Swap: Quentin Shaw, for Thursday evening' }).click();

  await page.getByRole('button', { name: 'Tilda Wren, Monday morning' }).click();
  await page.getByRole('button', { name: 'Swap: Omar Castell, for Sunday night' }).click();
  await expect(page.getByRole('heading', { name: 'No rule is broken' })).toBeVisible();
  await expect(page.locator('.broken')).toHaveCount(0);

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: '1 rule is broken' })).toBeVisible();
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('heading', { name: '4 rules are broken' })).toBeVisible();
});

test('says why someone cannot take a shift', async ({ page }) => {
  await page.getByRole('button', { name: /^Friday night, 0\/1/ }).click();
  await page.getByText('7 would break a rule').click();
  const omar = page.locator('.refused', { hasText: 'Omar Castell' });
  await expect(omar).toContainText('finishes Friday evening at 22:00 and starts Friday night at 22:00, with no rest at all');
  await expectAccessible(page);
});

test('works with the keyboard, and the focus follows to the answer', async ({ page }) => {
  await page.getByRole('button', { name: 'Tilda Wren, Friday morning' }).focus();
  await page.keyboard.press('Enter');
  const title = page.getByRole('heading', { name: 'Tilda Wren, Friday morning' });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
});

test('is accessible at the start and nothing sticks out of the screen', async ({ page }) => {
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
