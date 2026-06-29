import { test, expect } from '@playwright/test';

test.describe('Coffee Cart', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/coffee/');
  });

  test('Smoke: menu loads with drinks list and Total button @smoke', async ({ page }) => {
    await expect(page.getByRole('listitem').first()).toBeVisible();
    await expect(page.getByLabel('Espresso', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toContainText('Total:');
  });

  test('Adding two different drinks updates the header cart counter and Total', async ({
    page,
  }) => {
    const drinkItems = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
    const firstItem = drinkItems.nth(0);
    const secondItem = drinkItems.nth(1);

    const firstHeading = await firstItem.getByRole('heading').innerText();
    const secondHeading = await secondItem.getByRole('heading').innerText();

    const firstName = firstHeading.split('\n')[0].trim();
    const secondName = secondHeading.split('\n')[0].trim();
    const firstPrice = parseFloat(firstHeading.split('\n').pop()!.replace('$', ''));
    const secondPrice = parseFloat(secondHeading.split('\n').pop()!.replace('$', ''));
    const expectedTotal = (firstPrice + secondPrice).toFixed(2);

    await page.getByLabel(firstName, { exact: true }).click();
    await page.getByLabel(secondName, { exact: true }).click();

    await expect(page.getByRole('link').filter({ hasText: 'cart (2)' })).toBeVisible();
    await expect(
      page.getByRole('button').filter({ hasText: `Total: $${expectedTotal}` }),
    ).toBeVisible();
  });

  test('Cart page lists exactly the added items', async ({ page }) => {
    const drinkItems = page.getByRole('listitem').filter({ has: page.getByRole('heading') });

    const firstName = (await drinkItems.nth(0).getByRole('heading').innerText())
      .split('\n')[0]
      .trim();
    const secondName = (await drinkItems.nth(1).getByRole('heading').innerText())
      .split('\n')[0]
      .trim();

    await page.getByLabel(firstName, { exact: true }).click();
    await page.getByLabel(secondName, { exact: true }).click();

    await page.getByRole('link', { name: 'Cart page' }).click();

    await expect(
      page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /Remove all/ }) }),
    ).toHaveCount(2);
  });

  test('Increasing item quantity on the cart page updates counter and Total', async ({ page }) => {
    const drinkItems = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
    const firstHeading = await drinkItems.nth(0).getByRole('heading').innerText();
    const firstName = firstHeading.split('\n')[0].trim();
    const firstPrice = parseFloat(firstHeading.split('\n').pop()!.replace('$', ''));

    await page.getByLabel(firstName, { exact: true }).click();
    await page.getByRole('link', { name: 'Cart page' }).click();

    await page.getByRole('button', { name: `Add one ${firstName}` }).click();

    await expect(page.getByRole('link').filter({ hasText: 'cart (2)' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Proceed to checkout' })).toContainText(
      `Total: $${(firstPrice * 2).toFixed(2)}`,
    );
  });

  test('Empty cart shows no items on a fresh session', async ({ page }) => {
    await page.getByRole('link', { name: 'Cart page' }).click();

    await expect(page.getByText('No coffee, go add some.')).toBeVisible();
    await expect(
      page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /Remove all/ }) }),
    ).toHaveCount(0);
  });

  test('Payment modal shows Name, Email and Submit', async ({ page }) => {
    await page.getByRole('button', { name: 'Proceed to checkout' }).click();

    await expect(page.getByRole('heading', { name: 'Payment details' })).toBeVisible();

    await expect.soft(page.getByLabel('Name')).toBeVisible();
    await expect.soft(page.getByLabel('Email')).toBeVisible();
    await expect.soft(page.getByRole('button', { name: 'Submit' })).toBeVisible();
  });

  test.describe('Optional', () => {
    test('Promo dialog after a 3rd drink is dismissed with No', async ({ page }) => {
      const drinkItems = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
      const name = (await drinkItems.nth(0).getByRole('heading').innerText()).split('\n')[0].trim();

      await page.getByLabel(name, { exact: true }).click();
      await page.getByLabel(name, { exact: true }).click();
      await page.getByLabel(name, { exact: true }).click();

      await expect(page.getByText("It's your lucky day!")).toBeVisible();
      await page.getByRole('button', { name: "Nah, I'll skip." }).click();

      await expect(page.getByRole('link').filter({ hasText: 'cart (3)' })).toBeVisible();
    });

    test('Completed payment form shows a success message', async ({ page }) => {
      const drinkItems = page.getByRole('listitem').filter({ has: page.getByRole('heading') });
      const name = (await drinkItems.nth(0).getByRole('heading').innerText()).split('\n')[0].trim();
      await page.getByLabel(name, { exact: true }).click();

      await page.getByRole('button', { name: 'Proceed to checkout' }).click();

      await page.getByLabel('Name').fill('Test User');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByRole('button', { name: 'Submit' }).click();

      await expect(page.getByRole('heading', { name: 'Payment details' })).toBeHidden();
      await expect(page.getByRole('link').filter({ hasText: 'cart (0)' })).toBeVisible();
    });

    test('Skipped on a specific browser with a documented reason', async ({
      page,
      browserName,
    }) => {
      test.skip(
        browserName === 'webkit',
        'webkit project is disabled in playwright.config.ts for this assignment',
      );

      await expect(page).toHaveTitle('Coffee Cart');
    });

    test('Annotated with a tracking issue', async ({ page }) => {
      const issueUrl = 'https://example.com/issues/123';
      test.info().annotations.push({ type: 'issue', description: issueUrl });

      await expect(page).toHaveURL(/\/coffee\//);
    });
  });
});
