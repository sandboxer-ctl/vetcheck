const { test, expect } = require('@playwright/test');

test('remaining Patient Information typography uses the application text token', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => document.body.classList.add('setup-mode'), { once: true });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const root = page.locator('#patientSetup');
  await expect(root).toBeVisible();
  await expect(root.getByRole('heading', { name: 'PATIENT INFORMATION' })).toBeVisible();
  const result = await page.evaluate(() => ({
    token: getComputedStyle(document.documentElement).getPropertyValue('--fv-text-size').trim(),
    body: getComputedStyle(document.body).fontSize,
    idInput: getComputedStyle(document.querySelector('#patientSetup input[name="record"]')).fontSize
  }));
  expect(result.token).toBe('12px');
  expect(result.body).toBe('12px');
  expect(result.idInput).toBe('13px');
});
