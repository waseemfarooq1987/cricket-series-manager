const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/");
});

test("app opens and shows the main scoring interface", async ({ page }) => {
  await expect(page.getByRole("heading", { name: /Cricket Tournament Manager/i })).toBeVisible();
  await expect(page.locator("#score")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Record complete delivery" })).toBeVisible();
  await expect(page.locator("#matchSelect option")).toHaveCount(1);
});

test("same-team fixture is rejected without changing fixture count", async ({ page }) => {
  await page.locator('#bottomNav button[data-tab="setup"]').click();
  const before = await page.locator("#fixtureList .stat").count();
  await page.locator("#fixtureA").selectOption({ label: "NKN Tigers" });
  await page.locator("#fixtureB").selectOption({ label: "NKN Tigers" });
  await page.getByRole("button", { name: "Add fixture" }).click();
  await expect(page.locator("#fixtureList .stat")).toHaveCount(before);
});

test("a distinct-team fixture can be added", async ({ page }) => {
  await page.locator('#bottomNav button[data-tab="setup"]').click();
  await page.locator("#fixtureA").selectOption({ label: "NKN Tigers" });
  await page.locator("#fixtureB").selectOption({ label: "Jaipur Superkings" });
  await page.locator("#fixtureRound").fill("Browser test");
  await page.getByRole("button", { name: "Add fixture" }).click();
  await expect(page.locator("#fixtureList")).toContainText("NKN Tigers vs Jaipur Superkings");
});

test("placeholder cleanup control is available in setup", async ({ page }) => {
  await page.locator('#bottomNav button[data-tab="setup"]').click();
  await expect(page.getByRole("button", { name: /Remove placeholder players/i })).toBeVisible();
});

test("points table and player leaderboard sections render", async ({ page }) => {
  await page.locator('#bottomNav button[data-tab="series"]').click();
  await expect(page.getByRole("heading", { name: /Points table & Net Run Rate/i })).toBeVisible();
  await expect(page.locator("#pointsTable")).not.toBeEmpty();
  await expect(page.locator("#leaderboard")).toBeVisible();
});
