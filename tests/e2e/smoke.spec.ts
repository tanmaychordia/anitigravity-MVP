import { expect, test } from '@playwright/test';

test('home page renders headline and value proposition', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Autopay Tracker');
  await expect(page.getByText(/Nothing leaves your device/i)).toBeVisible();
});
