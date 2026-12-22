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
    const teamRow = [...(root?.querySelectorAll('.care-team-subsection') || [])]
      .find((item) => item.querySelector(':scope > summary')?.textContent.trim().toUpperCase() === 'ADMITTING DVM');
    const sections = {
      'patient name': patientName,
      'admitting dvm': teamRow,
      'vitals': directSection('VITALS'),
      'diagnostics': diagnostics,
      'treatments': directSection('TREATMENTS')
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

    for (const name of ['patient name', 'admitting dvm', 'vitals', 'diagnostics', 'treatments']) {
      expect(boxes[name], `Missing visible ${name} accordion at viewport ${width}px`).not.toBeNull();
    }

    const reference = boxes['patient name'];
    console.log(`EDGE_MEASUREMENTS ${width}px ${JSON.stringify(Object.fromEntries(
      Object.entries(boxes).map(([name, box]) => [name, box && {
        left: Number(box.left.toFixed(2)),
        right: Number(box.right.toFixed(2)),
        width: Number(box.width.toFixed(2))
      }])
    ))}`);
    for (const name of ['admitting dvm', 'vitals', 'diagnostics', 'treatments']) {
      expect(
        Math.abs(boxes[name].left - reference.left),
        `${name} left edge differs from patient name at ${width}px: ${JSON.stringify(boxes)}`
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(boxes[name].right - reference.right),
        `${name} right edge differs from patient name at ${width}px: ${JSON.stringify(boxes)}`
      ).toBeLessThanOrEqual(1);
    }

    const expectedGap = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fv-section-gap'))
    );
    const actualGap = boxes.diagnostics.top - (boxes.vitals.top + boxes.vitals.height);
    expect(
      Math.abs(actualGap - expectedGap),
      `VITALS-to-DIAGNOSTICS gap differs from the shared spacing token at ${width}px: ${actualGap}px vs ${expectedGap}px`
    ).toBeLessThanOrEqual(1);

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

test('admission accordion headers share typography without changing reproductive-status body geometry', async ({ page }) => {
  await openAdmission(page, 390);

  const measurements = await page.evaluate(() => {
    const root = document.querySelector('#patientSetup');
    const normalized = (value) => value.replace(/\\s+/g, ' ').trim().toUpperCase();
    const findText = (selector, label) => [...root.querySelectorAll(selector)]
      .find((element) => normalized(element.textContent) === label);
    const headers = [
      ['PATIENT ID', findText('summary.signalment-group-summary', 'PATIENT ID')],
      ['PATIENT NAME', findText('summary.signalment-group-summary', 'PATIENT NAME')],
      ['REPRODUCTIVE STATUS', findText('summary.signalment-group-summary', 'REPRODUCTIVE STATUS')],
      ['CURRENT STATUS', findText('.status-subsection > summary', 'CURRENT STATUS')],
      ['CODE STATUS', findText('.status-subsection > summary', 'CODE STATUS')],
      ['ADMITTING DVM', findText('.care-team-subsection > summary', 'ADMITTING DVM')],
      ['VITALS', root.querySelector('.treatment-vitals-section > .treatment-subhead')]
    ];
    const styles = headers.map(([label, element]) => {
      if (!element) return { label, missing: true };
      const css = getComputedStyle(element);
      return {
        label,
        fontSize: css.fontSize,
        fontWeight: css.fontWeight,
        textTransform: css.textTransform,
        letterSpacing: css.letterSpacing,
        lineHeight: css.lineHeight
      };
    });
    const sex = root.querySelector('.signalment-group-accordion[data-group="sex"]');
    const body = sex?.querySelector(':scope > .signalment-group-body');
    const geometry = () => {
      if (!body) return null;
      const rect = body.getBoundingClientRect();
      const css = getComputedStyle(body);
      const bodyMetrics = {
        width: rect.width, height: rect.height,
        padding: css.padding, margin: css.margin,
        boxSizing: css.boxSizing, display: css.display
      };
      const controls = [...body.querySelectorAll('input, select, button, .setup-role-toggle')].map((element) => {
        const box = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          tag: element.tagName,
          name: element.getAttribute('name') || element.getAttribute('aria-label') || String(element.className),
          x: box.x, width: box.width, height: box.height,
          margin: style.margin, padding: style.padding
        };
      });
      return { body: bodyMetrics, controls };
    };
    const styleTag = document.querySelector('#fetchvet-care-plan-spacing-parity-final');
    const sheet = styleTag?.sheet;
    const index = sheet ? [...sheet.cssRules].findIndex((rule) =>
      rule.selectorText?.includes('summary.signalment-group-summary') &&
      rule.selectorText?.includes('.treatment-vitals-section > .treatment-subhead')
    ) : -1;
    if (index < 0) throw new Error('Shared admission header typography rule was not found');
    const rule = sheet.cssRules[index].cssText;
    const withRule = geometry();
    sheet.deleteRule(index);
    const withoutRule = geometry();
    sheet.insertRule(rule, index);
    return { styles, withRule, withoutRule };
  });

  for (const header of measurements.styles) {
    expect(header.missing, `Missing header: ${header.label}`).toBeFalsy();
    expect(header.fontSize, header.label).toBe('14px');
    expect(header.fontWeight, header.label).toBe('700');
    expect(header.textTransform, header.label).toBe('uppercase');
    expect(header.letterSpacing, header.label).toBe('0.7px');
    expect(header.lineHeight, header.label).toBe('17.5px');
  }

  expect(measurements.withRule).not.toBeNull();
  expect(measurements.withoutRule).not.toBeNull();
  expect(measurements.withRule.body).toEqual(measurements.withoutRule.body);
  expect(measurements.withRule.controls).toEqual(measurements.withoutRule.controls);
});


test('patient name shows two stacked full-width prompt-only inputs', async ({ page }) => {
  await openAdmission(page, 390);
  const identity = page.locator('#patientSetup details.signalment-group-accordion[data-group="identity"]');
  const body = identity.locator(':scope > .signalment-group-body');
  const petName = body.locator('.signalment-name input');
  const familyName = body.locator('.signalment-family input');

  await expect(identity).toBeVisible();
  await expect(petName).toBeVisible();
  await expect(familyName).toBeVisible();
  await expect(petName).toHaveAttribute('placeholder', 'Pet Name');
  await expect(familyName).toHaveAttribute('placeholder', 'Family Name');
  await expect(body.locator('.name-field-label')).toHaveCount(0);

  const layout = await page.evaluate(() => {
    const body = document.querySelector('#patientSetup details.signalment-group-accordion[data-group="identity"] > .signalment-group-body');
    const pet = body?.querySelector('.signalment-name input');
    const family = body?.querySelector('.signalment-family input');
    if (!body || !pet || !family) return null;
    const style = getComputedStyle(body);
    const a = pet.getBoundingClientRect();
    const b = family.getBoundingClientRect();
    const parent = body.getBoundingClientRect();
    return {
      display: style.display,
      direction: style.flexDirection,
      gap: style.gap,
      padding: style.padding,
      pet: { left: a.left, right: a.right, top: a.top, width: a.width },
      family: { left: b.left, right: b.right, top: b.top, width: b.width },
      parent: { left: parent.left, right: parent.right }
    };
  });

  expect(layout).not.toBeNull();
  expect(layout.display).toBe('flex');
  expect(layout.direction).toBe('column');
  expect(layout.gap).toBe('10px');
  expect(layout.padding).toBe('12px');
  expect(layout.pet.top).toBeLessThan(layout.family.top);
  expect(Math.abs(layout.pet.left - layout.family.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(layout.pet.right - layout.family.right)).toBeLessThanOrEqual(1);
  expect(Math.abs(layout.pet.width - layout.family.width)).toBeLessThanOrEqual(1);
});

test('AGE estimate fields start blank with dash placeholders and months allow 0–12', async ({ page }) => {
  for (const width of mobileWidths) {
    await openAdmission(page, width);
    const age = page.locator('#patientSetup details.signalment-group-accordion[data-group="age"]');
    await expect(age.locator('[data-age-mode="estimate"]')).toHaveAttribute('aria-pressed', 'true');
    const years = age.locator('input[aria-label="years"]');
    const months = age.locator('input[aria-label="months"]');

    await expect(years).toBeVisible();
    await expect(months).toBeVisible();
    await expect(years).toHaveValue('');
    await expect(months).toHaveValue('');
    await expect(years).toHaveAttribute('placeholder', '-');
    await expect(months).toHaveAttribute('placeholder', '-');
    await expect(years).toHaveAttribute('inputmode', 'numeric');
    await expect(years).toHaveAttribute('pattern', '[0-9]*');
    await expect(years).toHaveAttribute('maxlength', '2');
    await expect(months).toHaveAttribute('inputmode', 'numeric');
    await expect(months).toHaveAttribute('pattern', '[0-9]*');
    await expect(months).toHaveAttribute('maxlength', '2');

    const geometry = await page.evaluate(() => {
      const a = document.querySelector('#patientSetup input[aria-label="years"]').getBoundingClientRect();
      const b = document.querySelector('#patientSetup input[aria-label="months"]').getBoundingClientRect();
      return { years: { left: a.left, right: a.right, top: a.top }, months: { left: b.left, right: b.right, top: b.top }, viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth };
    });
    expect(geometry.months.left).toBeGreaterThan(geometry.years.right);
    expect(Math.abs(geometry.years.top - geometry.months.top)).toBeLessThanOrEqual(1);
    expect(geometry.document, `Horizontal overflow at ${width}px: ${JSON.stringify(geometry)}`).toBeLessThanOrEqual(geometry.viewport);
    const inlineLayout = await page.evaluate(() => {
      const years = document.querySelector('#patientSetup input[aria-label="years"]');
      const months = document.querySelector('#patientSetup input[aria-label="months"]');
      const y = years.getBoundingClientRect(), m = months.getBoundingClientRect();
      const yl = years.parentElement.querySelector('span').getBoundingClientRect();
      const ml = months.parentElement.querySelector('span').getBoundingClientRect();
      return { years: y.toJSON(), months: m.toJSON(), yearsLabel: yl.toJSON(), monthsLabel: ml.toJSON() };
    });
    expect(inlineLayout.years.width).toBe(44);
    expect(inlineLayout.years.height).toBe(40);
    expect(inlineLayout.months.height).toBe(40);
    expect(inlineLayout.months.width).toBe(44);
    expect(inlineLayout.yearsLabel.left).toBeGreaterThanOrEqual(inlineLayout.years.right);
    expect(inlineLayout.monthsLabel.left).toBeGreaterThanOrEqual(inlineLayout.months.right);
    expect(await age.locator('.age-unit-field span').first().evaluate(el => getComputedStyle(el).fontSize)).toBe('12px');
    const ageBodyBottom = await age.locator('.signalment-group-body').evaluate(el => el.getBoundingClientRect().bottom);
    for (const rect of [inlineLayout.years, inlineLayout.months, inlineLayout.yearsLabel, inlineLayout.monthsLabel]) {
      expect(Math.abs((rect.top + rect.height / 2) - (inlineLayout.years.top + inlineLayout.years.height / 2))).toBeLessThanOrEqual(1);
      expect(rect.bottom).toBeLessThanOrEqual(ageBodyBottom);
    }

    await years.fill('1234a');
    await expect(years).toHaveValue('12');
    await months.fill('987b');
    await expect(months).toHaveValue('98');
  }
});

test('DOB inputs use MM/DD/YY placeholders, slash separators and match AGE estimate box dimensions', async ({ page }) => {
  for (const width of mobileWidths) {
    await openAdmission(page, width);
    const age = page.locator('#patientSetup details.signalment-group-accordion[data-group="age"]');
    await age.locator('[data-age-mode="known"]').click();
    const dob = [
      age.locator('input[aria-label="Birth month"]'),
      age.locator('input[aria-label="Birth date"]'),
      age.locator('input[aria-label="Birth year (two digits)"]')
    ];
    for (const input of dob) {
      await expect(input).toBeVisible();
      await expect(input).toHaveValue('');
      await expect(input).toHaveAttribute('placeholder', ['MM', 'DD', 'YY'][dob.indexOf(input)]);
    }
    await expect(age.locator('.dob-separator')).toHaveCount(2);
    await expect(age.locator('.dob-unit-field > span')).toHaveCount(0);
    const knownGeometry = await Promise.all(dob.map(input => input.evaluate(el => {
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height };
    })));
    for (const box of knownGeometry) {
      expect(box.width).toBe(44);
      expect(box.height).toBe(40);
    }
    await age.locator('[data-age-mode="estimate"]').click();
    const estimate = [
      age.locator('input[aria-label="years"]'),
      age.locator('input[aria-label="months"]')
    ];
    for (const input of estimate) {
      const box = await input.evaluate(el => {
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      });
      expect(box).toEqual({ width: 44, height: 40 });
    }
  }
});
