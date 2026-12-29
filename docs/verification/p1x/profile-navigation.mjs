import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = "docs/verification/p1x/reconstructed/performance";
const app = "http://localhost:3200";
const viewport = { width: 1440, height: 900 };
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const results = {
  browser: browser.version(),
  viewport,
  samplesPerCondition: 10,
  routes: {},
};

async function observeReady(page, original) {
  await page.addInitScript(
    (selector) => {
      const observer = new MutationObserver(() => {
        const output = document.querySelector(selector);
        if (!output?.getClientRects().length) return;
        observer.disconnect();
        void document.fonts.ready.then(() =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              performance.mark("cipherlab-audit-ready"),
            ),
          ),
        );
      });
      observer.observe(document, {
        attributes: true,
        childList: true,
        subtree: true,
      });
    },
    original
      ? ".u-dashboard .converter output"
      : ".dashboard-hero .converter output",
  );
}

async function sample(context, page, url, original) {
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  const start = performance.now();
  await page.goto(url);
  if (original && (await page.locator("#enter").isVisible()))
    await page.locator("#enter").click();
  await page.locator(".converter output").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const readyMs = performance.now() - start;
  await page.waitForFunction(
    () => performance.getEntriesByName("cipherlab-audit-ready").length > 0,
  );
  const navigation = await page.evaluate(() => {
    const event = performance.getEntriesByType("navigation")[0];
    return {
      responseStart: event.responseStart,
      domContentLoaded: event.domContentLoadedEventEnd,
      load: event.loadEventEnd,
      resourceCount: performance.getEntriesByType("resource").length,
      renderReadyMs: performance.getEntriesByName("cipherlab-audit-ready")[0]
        .startTime,
      paint: performance
        .getEntriesByType("paint")
        .map(({ name, startTime }) => ({ name, startTime })),
    };
  });
  const { metrics } = await cdp.send("Performance.getMetrics");
  await cdp.detach();
  return {
    readyMs,
    navigation,
    metrics: metrics.filter(({ name }) =>
      [
        "LayoutCount",
        "RecalcStyleCount",
        "TaskDuration",
        "ScriptDuration",
        "JSHeapUsedSize",
      ].includes(name),
    ),
  };
}
try {
  const signIn = await browser.newContext({ viewport });
  const login = await signIn.newPage();
  await login.goto(app + "/login");
  await login.getByRole("button", { name: "Development sign in" }).click();
  await login.getByRole("link", { name: "Open Cryptography" }).waitFor();
  const storageState = await signIn.storageState();
  await signIn.close();
  for (const [side, url] of [
    ["original", pathToFileURL(resolve("template-03-Wise-Unified.html")).href],
    ["reconstructed", app + "/workspace/cryptography"],
  ]) {
    const original = side === "original";
    const options = {
      viewport,
      storageState: original ? undefined : storageState,
    };
    const cold = [];
    for (let index = 0; index < 10; index++) {
      const context = await browser.newContext(options);
      try {
        const page = await context.newPage();
        await observeReady(page, original);
        cold.push(await sample(context, page, url, original));
      } finally {
        await context.close();
      }
    }
    const context = await browser.newContext(options);
    const page = await context.newPage();
    await observeReady(page, original);
    const warm = [];
    try {
      await sample(context, page, url, original);
      for (let index = 0; index < 10; index++)
        warm.push(await sample(context, page, url, original));
    } finally {
      await context.close();
    }
    for (const [condition, samples] of [
      ["coldBrowserContext", cold],
      ["warmSameTab", warm],
    ]) {
      const sorted = samples
        .map(({ readyMs }) => readyMs)
        .toSorted((a, b) => a - b);
      const browserSorted = samples
        .map(({ navigation }) => navigation.renderReadyMs)
        .toSorted((a, b) => a - b);
      results.routes[side + ":" + condition] = {
        medianReadyMs: (sorted[4] + sorted[5]) / 2,
        p95ReadyMs: sorted[9],
        medianRenderReadyMs: (browserSorted[4] + browserSorted[5]) / 2,
        p95RenderReadyMs: browserSorted[9],
        samples,
      };
    }
  }
} finally {
  await writeFile(root + "/navigation.json", JSON.stringify(results, null, 2));
  await browser.close();
}
