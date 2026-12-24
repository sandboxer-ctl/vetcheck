const { test, expect } = require("@playwright/test");

async function openPetInformation(page) {
  await page.goto("/");
  await expect(page.locator("#workspace")).toBeVisible();
  await page.locator("#admitpet > summary").click();
  await page.locator("#petInformationSection > summary").click();
}

test("serves the workspace and its extracted assets", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const response = await page.goto("/");
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle("fetchvet");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect(page.locator("#loginScreen")).toBeHidden();
  await expect(page.locator('link[href="/styles.css"]')).toHaveCount(1);
  await expect(page.locator('script[src="/app.js"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("dog unknown breed reveals the dog-size follow-up", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="dog"]').click();
  await expect(page.locator("#petBreedTrigger")).toBeVisible();
  await page.locator("#petBreedTrigger").click();
  await page.locator('[data-breed-choice="unknown"]').click();
  await expect(page.locator("#petDogSizeMenu")).toBeVisible();
  await expect(page.locator("#petCatCoatMenu")).toBeHidden();
});

test("cat unknown breed reveals the haircoat follow-up", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="cat"]').click();
  await page.locator("#petBreedTrigger").click();
  await page.locator('[data-breed-choice="unknown"]').click();
  await expect(page.locator("#petCatCoatMenu")).toBeVisible();
  await expect(page.locator("#petDogSizeMenu")).toBeHidden();
});

test("other pet type reveals its text entry and confirmation", async ({ page }) => {
  await openPetInformation(page);
  await page.locator('[data-pet-type="other"]').click();
  await expect(page.locator("#petTypeOther")).toBeVisible();
  await page.locator("#petTypeOther").fill("rabbit");
  await expect(page.locator("#confirmPetTypeOther")).toBeVisible();
});

test("does not persist CPR decisions in browser storage", async ({ page }) => {
  await page.goto("/");
  await page.locator("#admitpet > summary").click();
  await page.locator("#cprStatusSection > summary").click();
  await page.locator("#cprStatusSelect").selectOption("yes");
  await expect(page.locator("#cprConsentMessage")).toBeVisible();
  await page.locator("#cprConsentAgree").click();
  const keys = await page.evaluate(() => Object.keys(window.localStorage));
  expect(keys.some(key => key.toLowerCase().includes("consent"))).toBe(false);
});
