import { expect, test } from '@playwright/test';

test.describe('GridCraft Keyboard Navigation, Inline Editing & 50k Virtualization', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('navigates cells with Arrow keys, inline-edits with Enter, and undoes with Ctrl+Z', async ({
    page,
  }) => {
    const firstCompanyCell = page.locator('[role="gridcell"][data-row-index="0"][data-col-index="1"]');
    await firstCompanyCell.click();
    await expect(firstCompanyCell).toBeFocused();

    await page.keyboard.press('ArrowRight');
    const statusCell = page.locator('[role="gridcell"][data-row-index="0"][data-col-index="2"]');
    await expect(statusCell).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(firstCompanyCell).toBeFocused();

    const originalText = (await firstCompanyCell.innerText()).trim();
    await page.keyboard.press('Enter');

    const editorInput = page.getByRole('textbox', { name: 'Edit Company' });
    await expect(editorInput).toBeFocused();
    await editorInput.fill('Updated Enterprise Name');
    await page.keyboard.press('Enter');

    await expect(firstCompanyCell).toContainText('Updated Enterprise Name');

    await firstCompanyCell.focus();
    await page.keyboard.press('Control+z');
    await expect(firstCompanyCell).toContainText(originalText);
  });

  test('virtualizes 50,000 rows and updates URL query params on sort', async ({ page }) => {
    const grid = page.getByRole('grid', { name: 'Enterprise revenue accounts grid' });
    await expect(grid).toBeVisible();

    const mountedRowsCount = await page.locator('[role="row"][aria-rowindex]').count();
    expect(mountedRowsCount).toBeLessThan(40);

    await page.getByRole('button', { name: 'ARR' }).click();
    await expect(page).toHaveURL(/gc_sort=arr%3Aasc/);

    await grid.evaluate((el) => {
      el.scrollTop = 1_200_000;
    });
    await page.waitForTimeout(150);

    const scrolledRowIndexAttr = await page
      .locator('[role="row"][aria-rowindex]')
      .nth(2)
      .getAttribute('aria-rowindex');
    expect(Number(scrolledRowIndexAttr)).toBeGreaterThan(25_000);
  });
});
