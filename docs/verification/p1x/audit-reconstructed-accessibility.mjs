import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const root = "docs/verification/p1x/reconstructed/accessibility";
const app = "http://localhost:3200";
const base = app + "/workspace/cryptography";
const surfaces = [
  ["dashboard", ""],
  ["lesson", "/learn/rsa/orientation"],
  ["assessment", "/learn/rsa/assessment"],
  ["studio", "/studio"],
  ["playground", "/playground"],
  ["sandbox", "/sandbox"],
  ["challenges", "/challenges"],
  ["notebook", "/notebook"],
  ["pki", "/pki"],
  ["resources", "/resources"],
];
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.setDefaultTimeout(10000);
const evidence = [];
try {
  await page.goto(app + "/login");
  await page.getByRole("button", { name: "Development sign in" }).click();
  await page.getByRole("link", { name: "Open Cryptography" }).waitFor();
  for (const [width, height, theme] of [
    [1440, 900, "light"],
    [1440, 900, "dark"],
    [390, 844, "light"],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(
      (value) => localStorage.setItem("cipherlab-theme", value),
      theme,
    );
    for (const [name, path] of [...surfaces, ["settings", "/settings"]]) {
      await page.goto((name === "settings" ? app : base) + path);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({
        path: resolve("node_modules/axe-core/axe.min.js"),
      });
      const findings = await page.evaluate(async () => {
        const { violations, incomplete } = await window.axe.run({
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
          },
        });
        return {
          documentWidth: document.documentElement.scrollWidth,
          violations: violations.map(({ id, impact, nodes }) => ({
            id,
            impact,
            nodes: nodes.map(({ target, failureSummary }) => ({
              target,
              failureSummary,
            })),
          })),
          manualReview: incomplete.map(({ id, nodes }) => ({
            id,
            nodes: nodes.length,
          })),
        };
      });
      evidence.push({ name, width, height, theme, ...findings });
    }
  }
} finally {
  await writeFile(root + "/axe.json", JSON.stringify(evidence, null, 2));
  await browser.close();
}
