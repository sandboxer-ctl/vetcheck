const { test, expect } = require('@playwright/test');

test('visible admission typography is uniform', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('#patientSetup')).toBeVisible();

  const report = await page.evaluate(() => {
    const root = document.querySelector('#patientSetup');
    const counts = {};
    const examples = {};
    const isVisible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
    };

    for (const element of root.querySelectorAll('*')) {
      if (!isVisible(element)) continue;
      if (element.closest('.signalment-group-accordion[data-group="sex"]')) continue;
      if (element.matches('.signalment-group-accordion[data-group="age"] .age-unit-field span')) continue;
      if (element.matches('.signalment-group-accordion[data-group="identity"] .setup-field, .signalment-group-accordion[data-group="identity"] .signalment-name, .signalment-group-accordion[data-group="identity"] .signalment-family, .sex-status-select-label')) continue;
      const directText = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent.trim())
        .filter(Boolean)
        .join(' ');
      const isControl = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(element.tagName);
      if (!directText && !isControl) continue;
      const size = getComputedStyle(element).fontSize;
      counts[size] = (counts[size] || 0) + 1;
      if (!examples[size]) examples[size] = [];
      if (examples[size].length < 5) {
        examples[size].push({
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === 'string' ? element.className.slice(0, 80) : '',
          text: directText.slice(0, 60)
        });
      }
    }

    return {
      token: getComputedStyle(document.documentElement).getPropertyValue('--fv-text-size').trim(),
      body: getComputedStyle(document.body).fontSize,
      counts,
      examples
    };
  });

  console.log('[fetchvet-typography-audit]', JSON.stringify(report));
  expect(report.token).toBe('14px');
  expect(report.body).toBe('14px');
  expect(Object.keys(report.counts)).toEqual(['14px']);
});
