const { test, expect } = require('@playwright/test');

const mobileWidths = [320, 375, 390, 402, 430];

async function openAdmission(page, width) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto('/');
  await expect(page.locator('#patientSetup')).toBeVisible();
  await expect(page.locator('#setupHeading')).toHaveText(/new patient admission/i);

  // Open every accordion so nested boxes have measurable rendered geometry.
  await page.locator('#patientSetup details').evaluateAll((items) => {
    items.forEach((item) => { item.open = true; });
  });
}

async function readAccordionEdges(page) {
  return page.evaluate(() => {
    const root = document.querySelector('#patientSetup');
    const carePlan = root?.querySelector('details.setup-treatments-card');
    const carePlanBody = carePlan?.querySelector(':scope > .setup-accordion-body');
    const directSection = (title) => [...(carePlanBody?.querySelectorAll(':scope > details') || [])]
      .find((item) => item.querySelector(':scope > summary strong')?.textContent.trim().toUpperCase() === title);
    const patientName = root?.querySelector('details.signalment-group-accordion[data-group="identity"]');
    const diagnostics = directSection('DIAGNOSTICS');
    const imaging = [...(diagnostics?.querySelectorAll('details.diagnostic-group-accordion') || [])]
      .find((item) => item.querySelector(':scope > summary strong')?.textContent.trim().toUpperCase() === 'IMAGING');
    const sections = {
      'patient name': patientName,
      'vitals': directSection('VITALS'),
      'diagnostics': diagnostics,
      'imaging': imaging
    };
    return Object.fromEntries(Object.entries(sections).map(([name, element]) => {
      if (!element) return [name, null];
      const rect = element.getBoundingClientRect();
      const ancestors = [];
      let current = element;
      while (current && current !== root.parentElement) {
        const box = current.getBoundingClientRect();
        const style = getComputedStyle(current);
        ancestors.push({
          tag: current.tagName.toLowerCase(),
          className: typeof current.className === 'string' ? current.className : '',
          left: box.left,
          right: box.right,
          width: box.width,
          paddingLeft: style.paddingLeft,
          paddingRight: style.paddingRight,
          marginLeft: style.marginLeft,
          marginRight: style.marginRight,
          display: style.display,
          boxSizing: style.boxSizing
        });
        current = current.parentElement;
      }
      return [name, {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        top: rect.top,
        height: rect.height,
        ancestors
      }];
    }));
  });
}

for (const width of mobileWidths) {
  test(`patient care boxes align with patient name at ${width}px`, async ({ page }) => {
    await openAdmission(page, width);
    const boxes = await readAccordionEdges(page);

    for (const name of ['patient name', 'vitals', 'diagnostics', 'imaging']) {
      expect(boxes[name], `Missing visible ${name} accordion at viewport ${width}px`).not.toBeNull();
    }

    const reference = boxes['patient name'];
    for (const name of ['vitals', 'diagnostics', 'imaging']) {
      expect(
        Math.abs(boxes[name].left - reference.left),
        `${name} left edge differs from patient name at ${width}px: ${JSON.stringify(boxes)}`
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(boxes[name].right - reference.right),
        `${name} right edge differs from patient name at ${width}px: ${JSON.stringify(boxes)}`
      ).toBeLessThanOrEqual(1);
    }

    const overflow = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(
      overflow.document,
      `Horizontal page overflow at ${width}px: ${JSON.stringify(overflow)}`
    ).toBeLessThanOrEqual(overflow.viewport);
  });
}
