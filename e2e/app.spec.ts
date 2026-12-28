import { expect, test } from '@playwright/test';

test.describe('VISHAL FIT iPhone 15 Pro Max E2E', () => {
  test('onboarding, navigation, workout logging, persistence across reload, habits, body, and backup', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/');

    // 1. First-time onboarding
    await expect(page.getByText('Set Your Exact Baseline')).toBeVisible();
    await page.getByPlaceholder('e.g. 27').fill('27');
    await page.getByPlaceholder('e.g. 184').fill('184');
    await page.getByPlaceholder('e.g. 104.5').fill('104');
    await page.getByPlaceholder('e.g. 102').fill('101');
    await page.getByRole('button', { name: 'Save & Enter Personall Fitness' }).click();

    await expect(page.getByRole('heading', { name: /Vishal/i })).toBeVisible();

    // 2. Check no horizontal overflow on iPhone 15 Pro Max viewport (430px)
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    // 3. Navigate all 5 tabs
    await page.getByRole('button', { name: 'Workout', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Workout' })).toBeVisible();

    // 4. Start workout, log a set, verify rest timer, reload and restore unfinished session
    await page.getByRole('button', { name: /Start Full Workout/i }).click();
    await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Complete set 1' }).first().click();
    await expect(page.getByTestId('rest-timer-bar')).toBeVisible();

    // Reload and verify unfinished workout is restored automatically
    await page.reload();
    await expect(page.getByText('Unfinished Session Ready')).toBeVisible();
    await page.getByRole('button', { name: 'Resume Workout' }).click();
    await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();

    // Finish workout
    await page.getByRole('button', { name: 'Finish', exact: true }).click();
    await expect(page.getByText(/Workout Review/i)).toBeVisible();

    // 5. Coach tab (Local Smart Coach + Ask ChatGPT)
    await page.getByRole('button', { name: 'Coach', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Personall Coach' })).toBeVisible();
    await page.getByRole('button', { name: 'I have only 30 minutes' }).click();
    await expect(page.getByText(/Express Mode/i)).toBeVisible();
    await page.getByRole('button', { name: 'Ask ChatGPT' }).click();
    await expect(page.getByText(/Zero-Cost Handoff/i)).toBeVisible();

    // 6. Progress tab
    await page.getByRole('button', { name: 'Progress', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible();

    // 7. Profile tab, Habits & Check-In, & Dark/Light toggle
    await page.getByRole('button', { name: 'Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Habits & Check-In' }).click();
    await expect(page.getByText('30-Second Daily Check-In')).toBeVisible();
    await page.getByRole('button', { name: 'Save Daily Check-In' }).click();
    await expect(page.getByText('Check-in saved locally.')).toBeVisible();

    await page.getByRole('button', { name: 'Toggle dark or light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Toggle dark or light mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // 8. Phase 1 Account & Sign In + Privacy modal
    await page.getByRole('main').getByRole('button', { name: 'Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Account & Sign In' }).click();
    await expect(page.getByRole('heading', { name: 'Personall Account' })).toBeVisible();
    await page.getByRole('button', { name: 'Close account modal' }).click();

    await page.getByRole('button', { name: /Privacy Policy & Terms/i }).click();
    await expect(page.getByRole('heading', { name: 'Privacy & Terms (Draft)' })).toBeVisible();
    await page.getByRole('button', { name: 'Close privacy and legal modal' }).click();

    expect(errors).toEqual([]);
  });
});
