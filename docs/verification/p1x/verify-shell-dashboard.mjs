import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = "docs/verification/p1x/reconstructed/shell-dashboard";
const base = "/workspace/cryptography";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
context.setDefaultTimeout(6000);
const original = await context.newPage();
const current = await context.newPage();
const measurements = {};
try {
  await original.goto(
    pathToFileURL(resolve("template-03-Wise-Unified.html")).href,
  );
  await original.locator("#enter").click();
  await current.goto("http://localhost:3200/login");
  await current.getByRole("button", { name: "Development sign in" }).click();
  await current.getByRole("link", { name: "Open Cryptography" }).click();

  const inputs = [
    [original, original.locator("#preview-message")],
    [
      current,
      current.getByRole("region", { name: "RSA preview" }).getByRole("textbox"),
    ],
  ];
  for (const [page, input] of inputs) {
    const side = page === original ? "original" : "current";
    await input.fill("65");
    await page.evaluate(() => document.fonts.ready);
    measurements[side] = {};
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [360, 800],
    ]) {
      await page.setViewportSize({ width, height });
      const sample = await page.evaluate(() => {
        const boxes = [
          ["navigation", "#unified-nav, #workspace-navigation"],
          ["header", ".topbar, .workspace-header"],
          ["heading", "#home-title, .dashboard-hero h1"],
          ["preview", ".converter"],
          ["recommendations", ".u-grid, .dashboard-lower"],
        ].map(([name, selector]) => {
          const { x, y, width, height } = document
            .querySelector(selector)
            .getBoundingClientRect();
          return [name, { x, y, width, height }];
        });
        return {
          boxes: Object.fromEntries(boxes),
          documentWidth: document.documentElement.scrollWidth,
        };
      });
      measurements[side][width] = sample;
      assert(
        sample.documentWidth <= width,
        side + " document overflows at " + width,
      );
      await page.screenshot({ path: root + "/" + side + "-" + width + ".png" });
    }
  }

  const preview = current.getByRole("region", { name: "RSA preview" });
  const plaintext = preview.getByRole("textbox");
  await plaintext.fill("0");
  await current
    .locator(".converter output")
    .filter({ hasText: /^0$/ })
    .waitFor();
  await plaintext.fill("3233");
  await preview.getByText("Invalid plaintext", { exact: true }).waitFor();
  assert.equal(await plaintext.getAttribute("aria-invalid"), "true");
  await plaintext.fill("65");

  await current.getByRole("button", { name: /open navigation/i }).click();
  const nav = current.getByRole("navigation", {
    name: "Cryptography workspace",
  });
  await nav.getByRole("button", { name: "Close navigation" }).waitFor();
  assert.equal(
    await current
      .getByRole("button", { name: /open navigation/i })
      .getAttribute("aria-expanded"),
    "true",
  );
  await current.screenshot({ path: root + "/current-mobile-navigation.png" });
  await current.keyboard.press("Escape");
  assert.equal(
    await current
      .locator("#workspace-menu")
      .evaluate((button) => button === document.activeElement),
    true,
  );
  await current.setViewportSize({ width: 1440, height: 900 });

  const search = current.getByRole("button", { name: "Search", exact: true });
  await search.click();
  const dialog = current.getByRole("dialog", { name: "Search CipherLab" });
  const query = dialog.getByRole("searchbox");
  await query.fill("modulus");
  await dialog
    .getByRole("link", { name: "Calculate the modulus", exact: true })
    .waitFor();
  await current.screenshot({ path: root + "/current-search.png" });
  await current.keyboard.press("ArrowDown");
  assert.equal(await dialog.locator("a:focus").count(), 1);
  await current.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    await search.evaluate((button) => button === document.activeElement),
    true,
  );

  await nav.getByRole("button", { name: "Collapse navigation" }).click();
  await nav
    .getByRole("link", { name: "Experiment Studio", exact: true })
    .click();
  await current.waitForURL("**" + base + "/studio");
  assert.equal(Math.round((await nav.boundingBox()).width), 66);
  await nav.getByRole("button", { name: "Expand navigation" }).click();
  await nav.getByRole("link", { name: "Dashboard", exact: true }).click();
  await current.waitForURL("**" + base);
  await current.getByRole("button", { name: "Theme", exact: true }).click();
  await current.screenshot({ path: root + "/current-dark.png" });
  await current.addScriptTag({
    path: resolve("node_modules/axe-core/axe.min.js"),
  });
  for (const theme of ["dark", "light"]) {
    if (theme === "light")
      await current.getByRole("button", { name: "Theme", exact: true }).click();
    const violations = await current.evaluate(async () => {
      const result = await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
        },
      });
      return result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      }));
    });
    measurements[theme + "Axe"] = violations;
    assert.deepEqual(violations, []);
  }
} finally {
  await writeFile(
    root + "/measurements.json",
    JSON.stringify(measurements, null, 2),
  );
  await browser.close();
}
