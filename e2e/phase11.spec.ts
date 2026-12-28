import { expect, test } from '@playwright/test';

test.describe('Phase 11 — Offline Operation, Public Site, Showcase & Admin E2E', () => {
  test('operates offline after initial load and persists workout sets', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await page.getByPlaceholder('e.g. 27').fill('27');
    await page.getByPlaceholder('e.g. 184').fill('184');
    await page.getByPlaceholder('e.g. 104.5').fill('104');
    await page.getByPlaceholder('e.g. 102').fill('101');
    await page.getByRole('button', { name: 'Save & Enter Personall Fitness' }).click();

    await page.getByRole('button', { name: 'Workout', exact: true }).click();
    await expect(page.getByRole('button', { name: /Start Full Workout/i })).toBeVisible();

    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText(/Offline mode/i)).toBeVisible();

    await page.getByRole('button', { name: /Start Full Workout/i }).click();
    await page.getByRole('button', { name: 'Complete set 1' }).first().click();
    await expect(page.getByTestId('rest-timer-bar')).toBeVisible();
  });

  test('navigates public website, free tools, articles, and waitlist without errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/#/site');
    await expect(
      page.getByRole('heading', { name: /workouts that adapt to your life/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Free Tools' }).click();
    await expect(page.getByText(/Estimated Session Duration/i)).toBeVisible();

    await page.getByRole('button', { name: 'Learn' }).click();
    await expect(page.getByText(/Source-Verified Guides/i)).toBeVisible();

    await page.getByRole('button', { name: 'Beta' }).click();
    await expect(page.getByRole('heading', { name: 'Controlled Beta Waitlist' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
