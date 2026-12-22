import { test, expect } from "@playwright/test";
test("database-backed learning progress survives reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Enter CipherLab" }).click();
  await page.getByRole("button", { name: "Development sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your workspace" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Open Cryptography" }).click();
  await expect(
    page.getByRole("heading", { name: "RSA", exact: true }),
  ).toBeVisible();
  const lessonResponse = await page.request.get("/api/v1/modules/rsa/lessons");
  expect(lessonResponse.ok()).toBeTruthy();
  const [lesson] = await lessonResponse.json();
  const started = await page.request.put(`/api/v1/progress/${lesson.id}`, {
    data: { status: "started" },
    headers: { origin: new URL(page.url()).origin },
  });
  expect(started.ok()).toBeTruthy();
  await page.getByRole("link", { name: "RSA orientation" }).click();
  await expect(page.getByText("Progress: started")).toBeVisible();
  await page.getByRole("button", { name: "Mark metadata reviewed" }).click();
  await expect(page.getByText("Progress: reviewed")).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("reviewed-progress.png"),
  });
  await page.reload();
  await expect(page.getByText("Progress: reviewed")).toBeVisible();
  await page.getByRole("link", { name: "Return to Main Dashboard" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your workspace" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("link", { name: "Open Cryptography" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: test.info().outputPath("mobile-dashboard.png"),
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});
test("protected route requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
