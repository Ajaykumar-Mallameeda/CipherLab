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
    page.getByRole("heading", { name: "Learn cryptography by doing." }),
  ).toBeVisible();
  await expect(page.getByText("Verified · recovered 65")).toBeVisible();
  await page.getByLabel("Plaintext").fill("42");
  await expect(page.getByText("Verified · recovered 42")).toBeVisible();
  await page.getByRole("link", { name: "Learning Paths", exact: true }).click();
  await page.getByRole("link", { name: "RSA orientation" }).click();
  await expect(
    page.getByRole("heading", { name: "Two keys, two roles" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Alice Sender" }).click();
  await page.getByRole("button", { name: "Bob Recipient" }).click();
  const complete = page.getByRole("button", {
    name: "Complete orientation step",
  });
  if (await complete.isVisible()) await complete.click();
  await expect(
    page.getByRole("button", { name: "Orientation reviewed" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next →" }).click();
  await expect(
    page.getByRole("heading", { name: "Meet Alice and Bob" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Alice Sender" }).click();
  await page.getByRole("button", { name: "Bob Recipient" }).click();
  if (await complete.isVisible()) await complete.click();
  await expect(
    page.getByRole("button", { name: "Orientation reviewed" }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("reviewed-progress.png"),
  });
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Orientation reviewed" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await page.getByRole("button", { name: "Collapse navigation" }).click();
  await expect(
    page.getByRole("button", { name: "Expand navigation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Expand navigation" }).click();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("searchbox").fill("Meet Alice");
  await expect(
    page.getByRole("link", { name: "Meet Alice and Bob" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Theme", exact: true }).click();
  await page.getByRole("link", { name: "Return to Main Dashboard" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose your workspace" }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "RSA & PKI laboratory" }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", { name: "Choose your workspace" }),
  ).toBeVisible();
  await page.goto("/workspace/cryptography/learn/rsa/actors");
  await expect(
    page.getByRole("heading", { name: "Meet Alice and Bob" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Orientation reviewed" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Return to Main Dashboard" }).click();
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
  await page.getByRole("link", { name: "Open Cryptography" }).click();
  await page.getByRole("button", { name: /Navigation/ }).click();
  await expect(
    page.getByRole("navigation", { name: "Cryptography workspace" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Learning Paths", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Learning paths" }),
  ).toBeVisible();
  const previousSession = (await page.context().cookies()).find(
    (cookie) => cookie.name === "cipherlab_session",
  );
  expect(previousSession).toBeDefined();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.context().addCookies([previousSession!]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
test("protected route requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
});
