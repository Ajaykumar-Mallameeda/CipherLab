
import { test, expect } from "@playwright/test";

test("database-backed learning progress survives reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", {name: /Get started/}).click();
  await page.getByRole("button", {name: "Development sign in"}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole("link", {name: /Open Cryptography/}).click();
  await expect(page.getByRole("heading", {name: "Learn cryptography by doing."})).toBeVisible();
  await page.locator("#open-lab").click();
  await page.getByRole("navigation", {name: "Lesson scene timeline"})
    .getByRole("button", {name: /^Scene 10:/}).click();
  const saved = page.waitForResponse(response =>
    response.request().method() === "PUT" && response.url().includes("/api/v1/progress/"));
  await page.getByRole("button", {name: "Run & mark reviewed"}).click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByRole("status").filter({hasText: "2790"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", {name: "Encrypt the message", exact: true})).toBeVisible();
  await expect(page.getByText(/[1-9][0-9]* \/ 16 scenes reviewed/)).toBeVisible();
  await page.getByRole("link", {name: "Domains", exact: true}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.setViewportSize({width: 390, height: 844});
  await expect(page.getByRole("link", {name: /Open Cryptography/})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const previousSession = (await page.context().cookies()).find(cookie => cookie.name === "cipherlab_session");
  expect(previousSession).toBeDefined();
  await page.getByRole("button", {name: "Sign out", exact: true}).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.context().addCookies([previousSession!]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
});

test("protected route requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
});
