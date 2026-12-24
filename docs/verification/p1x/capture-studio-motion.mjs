import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = process.argv.includes("--reconstructed")
  ? "docs/verification/p1x/reconstructed/journey/motion"
  : "docs/verification/p1x/baseline/motion";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const result = { browser: browser.version(), viewport: { width: 1440, height: 900 }, states: {} };
try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const context = await browser.newContext({ viewport: result.viewport, deviceScaleFactor: 1, reducedMotion });
    context.setDefaultTimeout(5000);
    try {
      for (const side of ["original", "current"]) {
        const page = await context.newPage();
        const isOriginal = side === "original";
        if (isOriginal) {
          await page.goto(pathToFileURL(resolve("template-03-Wise-Unified.html")).href);
          await page.locator("#enter").click();
          await page.locator('#unified-nav [data-view="studio"]').click();
        } else {
          await page.goto("http://localhost:3200/login");
          await page.getByRole("button", { name: "Development sign in" }).click();
          await page.getByRole("link", { name: "Open Cryptography" }).waitFor();
          await page.goto("http://localhost:3200/workspace/cryptography/studio");
        }
        const stage = (index) => isOriginal
          ? page.locator("#u-timeline [data-jump]").nth(index)
          : page.getByRole("navigation", { name: "Experiment stages" }).getByRole("button").nth(index);
        const instrument = isOriginal ? page.locator("#u-visual") : page.locator("main .instrument");
        const name = side + "-" + reducedMotion;
        await stage(5).click();
        await instrument.screenshot({ path: root + "/" + name + "-studio-before.png" });
        await page.evaluate(() => {
          window.studioCapture = new Promise((done) => {
            const frames = [];
            const sample = (time) => {
              frames.push({
                time,
                animations: document.getAnimations().map((animation) => ({
                  property: animation.animationName ?? animation.transitionProperty,
                  progress: animation.effect?.getComputedTiming().progress,
                })),
              });
              if (time - frames[0].time < 800) requestAnimationFrame(sample);
              else done(frames);
            };
            requestAnimationFrame(sample);
          });
        });
        await stage(6).click();
        await instrument.screenshot({ path: root + "/" + name + "-studio-onset.png" });
        await page.waitForTimeout(160);
        await instrument.screenshot({ path: root + "/" + name + "-studio-mid.png" });
        const frames = await page.evaluate(() => window.studioCapture);
        await instrument.screenshot({ path: root + "/" + name + "-studio-settled.png" });
        result.states[name] = { frames, reducedMotion };
        await page.close();
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(root + "/studio-frame-samples.json", JSON.stringify(result, null, 2));
}
