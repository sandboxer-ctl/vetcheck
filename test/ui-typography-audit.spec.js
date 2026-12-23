const { test, expect } = require('@playwright/test');

test('remaining Patient Information typography uses the application text token', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => document.body.classList.add('setup-mode'), { once: true });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const root = page.locator('#patientSetup');
  await expect(root).toBeVisible();
  const patientInformation = root.locator('.setup-patient-info-card > summary');
  await expect(patientInformation).toBeVisible();
  await expect(patientInformation).toContainText('PATIENT INFORMATION');
  await patientInformation.click();
  const result = await page.evaluate(() => ({
    token: getComputedStyle(document.documentElement).getPropertyValue('--fv-text-size').trim(),
    body: getComputedStyle(document.body).fontSize,
    idInput: getComputedStyle(document.querySelector('#patientSetup input[name="record"]')).fontSize
  }));
  expect(result.token).toBe('14px');
  expect(result.body).toBe('12px');
  expect(result.idInput).toBe('14px');
});
