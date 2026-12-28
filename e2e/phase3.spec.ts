import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR =
  '/Users/vishal/.gemini/antigravity/brain/056cfff2-a31b-4ce1-a857-fb3afb3b42ac/screenshots';

const VIEWPORTS = [
  { name: 'iphone-15-pro-max', width: 430, height: 932 },
  { name: 'small-iphone', width: 375, height: 667 },
  { name: 'android-mobile', width: 412, height: 915 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
];

test.describe('Phase 3 — Responsive Viewports & Visual Screenshot Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`zero horizontal overflow on ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.getByText('Set Your Exact Baseline')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow).toBe(false);
    });
  }

  test('captures all 10 Phase 3 screenshots across dark and light themes', async ({ page }) => {
    await page.setViewportSize({ width: 430, height: 932 });
    await page.goto('/');

    // 02. Personalised onboarding (open 6-stage wizard)
    await page.getByRole('button', { name: /Guided Personalisation/i }).click();
    await expect(page.getByText('Personalise Personall Fitness')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-personalised-onboarding.png` });
    await page.getByRole('button', { name: 'Close guided onboarding' }).click();

    // Complete baseline onboarding
    await page.getByPlaceholder('e.g. 27').fill('27');
    await page.getByPlaceholder('e.g. 184').fill('184');
    await page.getByPlaceholder('e.g. 104.5').fill('104');
    await page.getByPlaceholder('e.g. 102').fill('101');
    await page.getByRole('button', { name: 'Save & Enter Personall Fitness' }).click();

    // 03. Home dashboard (dark theme)
    await expect(page.getByRole('heading', { name: /Vishal/i })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/03-home-dashboard.png` });

    // 04. Live Gym Mode + 05. Exercise replacement
    await page.getByRole('button', { name: 'Workout', exact: true }).click();
    await page.getByRole('button', { name: /Start Full Workout/i }).click();
    await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/04-live-gym-mode.png` });

    await page.getByRole('button', { name: 'Replace' }).first().click();
    await expect(page.getByText('Interactive Replacement Engine')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/05-exercise-replacement.png` });
    await page.getByRole('button', { name: 'Close replacement modal' }).click();

    // 07. Coach
    await page.getByRole('button', { name: 'Coach', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Personall Coach' })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/07-coach.png` });

    // 06. Muscle map + 08. Progress
    await page.getByRole('button', { name: 'Progress', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/06-muscle-map.png` });
    await page.getByText('Body Weight & 7-Day Rolling Average (kg)').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/08-progress.png` });

    // 01. Welcome and login + 09. Evidence verification + 10. Light theme
    await page.getByRole('button', { name: 'Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Account & Sign In' }).click();
    await expect(page.getByRole('heading', { name: 'Personall Account' })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-welcome-login.png` });
    await page.getByRole('button', { name: 'Close account modal' }).click();

    await page.getByRole('button', { name: 'Science' }).click();
    await expect(page.getByText('Personall Science — Evidence & Provenance')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/09-evidence-verification.png` });

    await page.getByRole('main').getByRole('button', { name: 'Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Toggle dark or light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/10-light-theme.png` });
  });
});
