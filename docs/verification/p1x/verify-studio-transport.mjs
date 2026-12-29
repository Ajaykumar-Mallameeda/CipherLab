import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const root = "docs/verification/p1x/reconstructed/journey/motion";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
context.setDefaultTimeout(7500);
const page = await context.newPage();
const evidence = {};
try {
  await page.goto("http://localhost:3200/login");
  await page.getByRole("button", { name: "Development sign in" }).click();
  await page.getByRole("link", { name: "Open Cryptography" }).waitFor();
  await page.goto("http://localhost:3200/workspace/cryptography/studio");
  const stage = page
    .getByRole("navigation", { name: "Experiment stages" })
    .getByRole("button");
  const run = page.getByRole("button", { name: "Run experiment", exact: true });
  const play = page.getByRole("button", { name: "Play", exact: true });
  const pause = page.getByRole("button", { name: "Pause", exact: true });
  await stage.nth(5).click();
  await play.click();
  const payload = page.locator('[data-transmitting="true"]');
  await payload.waitFor();
  assert.equal(await stage.nth(6).getAttribute("aria-current"), "step");
  await pause.click();
  evidence.paused = await payload.evaluate((element) =>
    element.getAnimations().map((animation) => animation.playState),
  );
  assert.deepEqual(evidence.paused, ["paused"]);
  await page.screenshot({ path: root + "/studio-paused.png" });
  await page.waitForTimeout(950);
  assert.equal(await stage.nth(6).getAttribute("aria-current"), "step");
  await play.click();
  await page.waitForFunction(
    () => document.querySelector('[aria-current="step"]')?.textContent === "9",
  );
  await page
    .locator("[data-teach-math]")
    .getByText("Trusted", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await payload.count(), 0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await stage.nth(6).click();
  assert.equal(
    await payload.evaluate((element) => element.getAnimations().length),
    0,
  );
  assert.match(await payload.textContent(), /2790/);
  await run.click();
  await page
    .getByRole("button", { name: "Save experiment", exact: true })
    .click();
  await page
    .getByText("Saved to your local notebook.", { exact: true })
    .waitFor();
  await page.getByLabel("Plaintext m", { exact: true }).fill("42");
  await page.getByRole("link", { name: "Open in Sandbox" }).click();
  await page.waitForURL("**/sandbox?**");
  assert.equal(new URL(page.url()).searchParams.get("m"), "42");
  const sandboxMessage = page.getByLabel("Message m", { exact: true });
  await sandboxMessage.waitFor();
  evidence.handoffText = await sandboxMessage.inputValue();
  assert.equal(evidence.handoffText, "42");
} finally {
  await writeFile(
    root + "/studio-interactions.json",
    JSON.stringify(evidence, null, 2),
  );
  await browser.close();
}
