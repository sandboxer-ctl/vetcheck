const { test, expect } = require('@playwright/test');

const mobileWidths = [320, 375, 390, 402, 430];

test('only Patient Information and Patient ID are visible at mobile widths', async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => document.body.classList.add('setup-mode'), { once: true });
  });
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const root = page.locator('#patientSetup');
    await expect(root).toBeVisible();
    await expect(page.locator('#setupHeading')).toHaveText(/new patient admission/i);
    const patientInformation = root.locator('.setup-patient-info-card > summary');
    await expect(patientInformation).toBeVisible();
    await expect(patientInformation).toContainText('PATIENT INFORMATION');
    await patientInformation.click();
    await expect(root.locator('input[name="record"][aria-label="Patient ID"]')).toBeVisible();
    await expect(root.locator('input, select, textarea, button')).toHaveCount(1);
    await expect(root.locator('details.setup-patient-info-card')).toHaveCount(1);
    await expect(root.locator('.setup-admission-card, .setup-team-card, .setup-treatments-card')).toHaveCount(0);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(dimensions.document, 'Horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});
