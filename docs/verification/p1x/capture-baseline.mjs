import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = process.argv.includes("--reconstructed")
  ? "docs/verification/p1x/reconstructed/journey"
  : "docs/verification/p1x/baseline";
const reference = resolve("template-03-Wise-Unified.html");
const sourceHash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const expectedHash = "83a91ddd5141b6335ca954bddc73a05adc54fe6592b2dbf9aebcf97608aa28b7";
const source = await readFile(reference);
assert.equal(source.length, 313787);
assert.equal(sourceHash(source), expectedHash);

for (const folder of ["original", "current", "comparisons", "motion"]) {
  await mkdir(root + "/" + folder, { recursive: true });
}
const browser = await chromium.launch({ channel: "chrome" });
const viewport = { width: 1440, height: 900 };
const context = await browser.newContext({
  viewport, deviceScaleFactor: 1, locale: "en-US", timezoneId: "UTC",
  colorScheme: "light", reducedMotion: "no-preference",
  recordVideo: { dir: await mkdtemp(resolve(tmpdir(), "cipherlab-p1x-")), size: viewport },
});
context.setDefaultTimeout(4500);
const original = await context.newPage();
const current = await context.newPage();
const devtools = await context.newCDPSession(current);
const app = "http://localhost:3200";
const workspace = app + "/workspace/cryptography";
const side = (page) => page === original ? "original" : "current";
const metrics = { environment: { version: browser.version(), viewport, dpr: 1, reducedMotion: "no-preference" }, original: {}, current: {}, failures: [] };
const compare = [];
const responsive = [{ width: 1920, height: 1080 }, viewport, { width: 1366, height: 768 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 360, height: 800 }];
const watched = [
  ".topbar", "#unified-nav", "#workspace-navigation", "#home-title",
  ".u-dashboard", ".dashboard-hero", ".converter", ".amount", ".converter output",
  ".u-grid", ".dashboard-lower", ".u-panel", "#instrument", ".lab-instrument",
  "#diagram", ".theory", ".inspector", ".panel", "main", "h1", "h2", "dialog[open]",
  "#u-visual", "#u-timeline", ".scene-track", "#studio-work", ".instrument",
  "svg[viewBox]",
];

async function capture(page, name, scroll = true) {
  await page.evaluate(async (scrollToTop) => {
    await document.fonts.ready;
    if (scrollToTop) window.scrollTo(0, 0);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, scroll);
  metrics[side(page)][name] = await page.evaluate((selectors) => {
    const keys = [
      "display", "position", "width", "height", "minWidth", "maxWidth", "minHeight", "maxHeight",
      "gridTemplateColumns", "gridTemplateRows", "flexDirection", "alignItems", "justifyContent", "gap",
      "padding", "margin", "borderWidth", "borderRadius", "backgroundColor", "color", "fontFamily",
      "fontSize", "fontWeight", "lineHeight", "letterSpacing", "overflowX", "overflowY",
      "transitionProperty", "transitionDuration", "transitionDelay", "transitionTimingFunction",
      "animationName", "animationDuration", "animationTimingFunction",
    ];
    return {
      active: document.activeElement?.id || document.activeElement?.tagName,
      theme: document.documentElement.dataset.theme ?? "default",
      viewport: [innerWidth, innerHeight],
      documentWidth: document.documentElement.scrollWidth,
      fonts: [...document.fonts].map(({ family, status }) => ({ family, status })),
      boxes: selectors.flatMap((selector) => [...document.querySelectorAll(selector)].slice(0, 5).flatMap((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        if (!width || !height) return [];
        const style = getComputedStyle(element);
        return [{ selector, x, y, width, height, viewBox: element.getAttribute("viewBox"),
          styles: Object.fromEntries(keys.map((key) => [key, style[key]])) }];
      })),
      runningAnimations: document.getAnimations().map((animation) => ({
        name: animation.animationName ?? animation.transitionProperty,
        time: animation.currentTime,
        state: animation.playState,
        timing: animation.effect?.getTiming(),
      })),
      svg: [...document.querySelectorAll("svg[viewBox]")].filter((node) => node.getClientRects().length).slice(0, 12).map((node) => ({
        viewBox: node.getAttribute("viewBox"),
        paths: [...node.querySelectorAll("path")].slice(0, 48).map((path) => path.getAttribute("d")),
      })),
    };
  }, watched);
  await page.screenshot({ path: root + "/" + side(page) + "/" + name + ".png" });
}

async function check(page, name, operation) {
  try {
    await operation();
  } catch (error) {
    metrics.failures.push({ side: side(page), name, message: String(error).split("\n")[0] });
    console.error(side(page), name, String(error).split("\n")[0]);
  }
}

const openOriginal = (view) => original.locator('#unified-nav [data-view="' + view + '"]').first().click();
async function openCurrent(path = "") {
  await current.goto(workspace + path);
  await current.locator("#workspace-navigation").waitFor({ state: "attached" });
  await current.getByText("Loading domain…", { exact: true }).waitFor({ state: "hidden" });
}

async function recordDashboardTrace(input, output) {
  await devtools.send("Tracing.start", {
    categories: "devtools.timeline,blink.user_timing,loading",
    transferMode: "ReturnAsStream",
  });
  try {
    for (let index = 0; index < 10; index++) {
      const value = index % 2 ? "65" : "1";
      await input.fill(value);
      const display = value === "65" ? "2790" : "1";
      await output.filter({ hasText: new RegExp("^\\s*" + display + "\\s*$") }).waitFor();
    }
  } finally {
    const trace = new Promise((done) => devtools.once("Tracing.tracingComplete", done));
    await devtools.send("Tracing.end");
    const { stream } = await trace;
    const chunks = [];
    let chunk;
    do {
      chunk = await devtools.send("IO.read", { handle: stream });
      chunks.push(Buffer.from(chunk.data, chunk.base64Encoded ? "base64" : "utf8"));
    } while (!chunk.eof);
    await devtools.send("IO.close", { handle: stream });
    await writeFile(root + "/motion/current-dashboard-devtools.json", Buffer.concat(chunks));
  }
}

try {
  await original.goto(pathToFileURL(reference).href);
  await capture(original, "entry");
  await original.locator("#enter").click();
  await original.locator("#home-title").waitFor();
  await current.goto(app);
  await capture(current, "entry");
  await current.getByRole("link", { name: "Enter CipherLab" }).click();
  await current.getByRole("button", { name: "Development sign in" }).waitFor();
  await capture(current, "login");
  await current.getByRole("button", { name: "Development sign in" }).click();
  await current.getByRole("link", { name: "Open Cryptography" }).waitFor();
  await capture(current, "domains");
  await current.getByRole("link", { name: "Open Cryptography" }).click();

  const dashboardInputs = [
    [original, original.locator("#preview-message"), original.locator("#preview-output")],
    [current, current.getByRole("region", { name: "RSA preview" }).getByRole("textbox"), current.locator(".converter output")],
  ];
  metrics.inputSamples = {};
  for (const [page, input, output] of dashboardInputs) {
    await input.fill("65");
    await capture(page, "dashboard");
    const samples = [];
    for (let index = 0; index < 10; index++) {
      const value = index % 2 ? "65" : "1";
      const start = performance.now();
      await input.fill(value);
      await output.getByText(value === "65" ? "2790" : "1", { exact: true }).or(output.filter({ hasText: new RegExp("^\\s*" + (value === "65" ? "2790" : "1") + "\\s*$") })).first().waitFor();
      samples.push(performance.now() - start);
    }
    metrics.inputSamples[side(page)] = samples;
    if (page === current) await recordDashboardTrace(input, output);
    await input.fill("invalid");
    await capture(page, "dashboard-invalid");
    await input.fill("65");
    await page.addScriptTag({ path: resolve("node_modules/axe-core/axe.min.js") });
    const scan = await page.evaluate(async () => {
      const { violations } = await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] } });
      return violations.map(({ id, impact, helpUrl, nodes }) => ({ id, impact, helpUrl, nodes: nodes.map(({ target }) => target) }));
    });
    await writeFile(root + "/" + side(page) + "/dashboard-axe.json", JSON.stringify(scan, null, 2));
    await page.keyboard.press("Control+k");
    await page.locator("dialog[open]").waitFor();
    await page.locator("dialog[open] input").first().fill("modulus");
    await capture(page, "search");
    await page.keyboard.press("Escape");
    const dialog = page.locator("dialog[open]");
    metrics[side(page)].search.escapeClosed = !(await dialog.count());
    if (await dialog.count()) await dialog.getByRole("button", { name: /close/i }).click();
    await dialog.waitFor({ state: "hidden" });
  }

  for (const size of responsive) {
    for (const page of [original, current]) {
      await page.setViewportSize(size);
      await capture(page, "dashboard-" + size.width + "x" + size.height);
    }
  }
  for (const page of [original, current]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await check(page, "mobile-navigation", async () => {
      await (page === original ? page.locator("#u-mobile-menu") : page.locator('button[aria-controls="workspace-navigation"]')).click();
      await capture(page, "mobile-navigation");
      const dashboardLink = page === original
        ? page.locator('#unified-nav [data-view="home"]')
        : page.locator('#workspace-navigation a[title="Dashboard"]');
      await dashboardLink.click();
    });
    await page.setViewportSize(viewport);
  }

  const routes = [
    ["studio", "/studio"], ["playground", "/playground"], ["sandbox", "/sandbox"],
    ["challenges", "/challenges"], ["notebook", "/notebook"], ["pki", "/pki"],
    ["glossary", "/resources#glossary"], ["documentation", "/resources#documentation"], ["hardware", "/resources#hardware"],
  ];
  for (const [name, route] of routes) {
    await check(original, name, async () => { await openOriginal(name); await capture(original, name); });
    await check(current, name, async () => {
      await openCurrent(route);
      const anchor = route.split("#")[1];
      if (anchor) await current.locator("#" + anchor).scrollIntoViewIfNeeded();
      await capture(current, name, !anchor);
    });
  }

  for (const page of [original, current]) {
    await check(page, "studio-stages", async () => {
      if (page === original) await openOriginal("studio");
      else await openCurrent("/studio");
      const steps = page === original
        ? page.locator("#u-timeline [data-jump]")
        : page.getByRole("navigation", { name: "Experiment stages" }).getByRole("button");
      assert.equal(await steps.count(), 9);
      for (let index = 0; index < 9; index++) {
        await steps.nth(index).click();
        await capture(page, "studio-stage-" + (index + 1));
      }
      await page.getByRole("button", { name: "Replay", exact: true }).click();
      await capture(page, "studio-replay-onset");
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await capture(page, "studio-replay-paused");
      await steps.last().click();
      await page.getByRole("button", { name: "Save experiment", exact: true }).click();
      if (page === current) await page.getByText("Saved to your local notebook.", { exact: true }).waitFor();
      if (page === original) await openOriginal("notebook");
      else await openCurrent("/notebook");
      await page.getByRole("button", { name: "Export JSON", exact: true }).waitFor();
      await capture(page, "notebook-populated");
      const print = page.getByRole("button", { name: /print.*report/i }).first();
      await print.waitFor();
      await page.evaluate(() => { window.print = () => {}; });
      await print.click();
      await page.pdf({ path: root + "/" + side(page) + "/notebook-report.pdf", format: "A4" });
      await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    });
  }

  for (const page of [original, current]) {
    await check(page, "playground-validation", async () => {
      if (page === original) await openOriginal("playground");
      else await openCurrent("/playground");
      const scenarios = page === original
        ? page.locator("#u-scenario")
        : page.locator("select").filter({ has: page.locator('option[value="normal"]') });
      await scenarios.waitFor();
      metrics[side(page)].playground.scenarioOptions = await scenarios.locator("option").evaluateAll((options) => options.map((option) => ({ value: option.value, label: option.text })));
      for (const name of ["normal", "equal", "exponent", "range", "expired", "untrusted"]) {
        await scenarios.selectOption(name);
        await page.getByRole("button", { name: "Run experiment", exact: true }).click();
        const lastStage = page === original
          ? page.locator("#u-timeline [data-jump]").last()
          : page.getByRole("button", { name: /^Stage 9:/ });
        await lastStage.click();
        await capture(page, "playground-" + name);
      }
    });
    await check(page, "sandbox-interactions", async () => {
      if (page === original) await openOriginal("sandbox");
      else await openCurrent("/sandbox");
      const graph = page === original ? page.locator("#sb-canvas") : page.locator('svg[aria-label="Interactive topology canvas"]');
      await graph.scrollIntoViewIfNeeded();
      const alice = graph.getByRole("button", { name: /Alice/i }).first();
      await alice.focus();
      const beforeMove = await alice.boundingBox();
      await alice.press("ArrowRight");
      const box = await alice.boundingBox();
      metrics[side(page)].sandbox.keyboardMove = { before: beforeMove, after: box };
      assert.ok(box);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 32, box.y + box.height / 2 - 12, { steps: 8 });
      await page.mouse.up();
      await page.getByRole("button", { name: "Zoom in", exact: true }).click();
      await capture(page, "sandbox-edit");
      await page.getByRole("button", { name: /^(Fit|Fit view)$/ }).click();
      await page.getByRole("button", { name: "Run experiment", exact: true }).click();
      await capture(page, "sandbox-run-onset", false);
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await capture(page, "sandbox-paused", false);
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      await capture(page, "sandbox-cancelled", false);
    });
    await check(page, "pki-dates", async () => {
      if (page === original) await openOriginal("pki");
      else await openCurrent("/pki");
      const date = page === original ? page.locator("#u-pki-date") : page.getByLabel("Verification date");
      const verify = page.getByRole("button", { name: /^(Generate and verify chain|Verify certificate)$/ });
      await date.fill("2026-12-24");
      await verify.click();
      await capture(page, "pki-date-inside");
      await date.fill("2028-01-01");
      await verify.click();
      await capture(page, "pki-date-outside");
    });
    await check(page, "challenge-feedback", async () => {
      if (page === original) await openOriginal("challenges");
      else await openCurrent("/challenges");
      const answer = page === original ? page.locator("#answer-keys") : page.getByLabel("Your answer").first();
      await answer.fill("1");
      await page.getByRole("button", { name: "Check answer", exact: true }).first().click();
      await capture(page, "challenge-invalid");
      await page.getByRole("button", { name: "Hint", exact: true }).first().click();
      await capture(page, "challenge-hint");
    });
  }

  await check(original, "settings", async () => { await openOriginal("settings"); await capture(original, "settings"); });
  await check(current, "settings", async () => {
    await current.goto(app + "/settings");
    await current.getByRole("heading", { name: "Settings" }).waitFor();
    await capture(current, "settings");
  });

  await check(original, "lesson", async () => {
    await openOriginal("lab");
    await capture(original, "lesson");
    await original.locator("#diagram").getByText("Alice", { exact: true }).first().click();
    await capture(original, "inspector");
    await original.locator("#next").click();
    await capture(original, "lesson-actors");
    const names = ["primes", "modulus", "totient", "exponent", "inverse", "keys", "share", "encrypt", "send", "decrypt", "authority", "trust"];
    for (const name of names) {
      await original.locator("#next").click();
      if (name === "primes") {
        await original.locator("#input-p").fill("61");
        await original.locator("#input-q").fill("53");
      }
      if (name === "exponent") await original.locator("#input-e").fill("17");
      if (name === "encrypt") await original.locator("#input-message").fill("65");
      await capture(original, "lesson-" + name);
      await original.locator("#perform").click();
      await original.getByText("Step complete. Continue when you’re ready.", { exact: true }).waitFor();
      await capture(original, "lesson-" + name + "-complete");
    }
    await original.locator("#next").click();
    await capture(original, "lesson-assessment");
    for (const [index, answer] of [0, 2, 1].entries()) {
      await original.locator("#answer-" + answer).click();
      if (index < 2) await original.locator("#next-question").click();
    }
    await original.locator("#next").click();
    await capture(original, "lesson-summary");
    await original.locator("#u-teach").click();
    await capture(original, "teach");
    await original.locator("#u-teach").click();
  });

  await check(current, "lesson", async () => {
    await openCurrent("/learn/rsa/orientation");
    const next = current.getByRole("button", { name: "Next →", exact: true });
    await next.waitFor();
    await capture(current, "lesson");
    await next.click();
    await current.getByRole("heading", { name: "Meet Alice and Bob" }).waitFor();
    await capture(current, "lesson-actors");
    await openCurrent("/learn/rsa/primes");
    const steps = [
      ["primes", "Use these primes"], ["modulus", "Calculate n"], ["totient", "Calculate φ(n)"],
      ["exponent", "Check exponent"], ["inverse", "Calculate d"], ["keys", "Generate key pair"],
      ["share", "Share public key"], ["encrypt", "Encrypt message"], ["send", "Send ciphertext"],
      ["decrypt", "Decrypt message"], ["authority", "Request certificate"], ["trust", "Verify certificate"],
    ];
    for (const [name, action] of steps) {
      const button = current.getByRole("button", { name: action, exact: true });
      await button.waitFor();
      await capture(current, "lesson-" + name);
      await button.click();
      await current.waitForFunction(() => Array.from(document.querySelectorAll("button")).some((item) => item.textContent.trim() === "Next →" && !item.disabled));
      await capture(current, "lesson-" + name + "-complete");
      await next.click();
    }
    await capture(current, "lesson-assessment");
    for (const [index, answer] of ["Bob’s public key", "Private exponent d", "The CA’s public key"].entries()) {
      await current.getByRole("button", { name: answer, exact: true }).click();
      if (index < 2) await current.getByRole("button", { name: "Next question" }).click();
    }
    await current.getByRole("button", { name: "Review knowledge check" }).click();
    await current.getByText("3 of 3 questions correct. Assessment recorded.", { exact: true }).waitFor();
    await next.click();
    await current.getByRole("button", { name: "Calculate summary" }).click();
    await capture(current, "lesson-summary");
    await current.getByRole("button", { name: "Teach", exact: true }).click();
    await capture(current, "teach");
    await current.getByRole("button", { name: "Exit Teach", exact: true }).click();
  });

  for (const size of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
    await original.setViewportSize(size);
    await current.setViewportSize(size);
    for (const [name, route] of [["studio", "/studio"], ["sandbox", "/sandbox"], ["playground", "/playground"], ["notebook", "/notebook"]]) {
      const state = name + "-" + size.width + "x" + size.height;
      await check(original, state, async () => {
        if (size.width <= 900) await original.locator("#u-mobile-menu").click();
        await openOriginal(name);
        if (name === "playground") await original.locator("#u-scenario").selectOption("normal");
        if (name === "studio" || name === "playground") {
          await original.getByRole("button", { name: "Reset", exact: true }).click();
        }
        if (name === "sandbox") {
          await original.locator("#sb-preset").selectOption({ index: 0 });
          await original.getByRole("button", { name: "Load preset", exact: true }).click();
        }
        await capture(original, state);
      });
      await check(current, state, async () => {
        await openCurrent(route);
        if (name === "playground") {
          await current.locator("select").filter({ has: current.locator('option[value="normal"]') }).selectOption("normal");
        }
        if (name === "sandbox") {
          const presets = current.getByText("Presets", { exact: true });
          if (await presets.count()) await presets.click();
          const quickLayouts = current.getByText("Quick layouts", { exact: true });
          if (await quickLayouts.count()) await quickLayouts.click();
          await current.getByRole("button", { name: "Direct", exact: true }).click();
          if (await quickLayouts.count()) await quickLayouts.click();
          if (await presets.count()) await presets.click();
        }
        await capture(current, state);
      });
    }
  }
  await original.setViewportSize(viewport);
  await current.setViewportSize(viewport);
  await check(original, "dark-dashboard", async () => {
    await openOriginal("home");
    await original.locator("#u-theme").click();
    await capture(original, "dark-dashboard");
  });
  await check(current, "dark-dashboard", async () => {
    await openCurrent();
    await current.getByRole("button", { name: "Theme", exact: true }).first().click();
    await capture(current, "dark-dashboard");
  });

  const comparison = await browser.newPage({ viewport: { width: 1440, height: 500 } });
  for (const name of Object.keys(metrics.original).filter((key) => key in metrics.current)) {
    const shots = await Promise.all(["original", "current"].map((kind) => readFile(root + "/" + kind + "/" + name + ".png", "base64")));
    await comparison.setContent('<body style="margin:0;display:flex">' + shots.map((shot) => '<img style="width:50%;align-self:flex-start" src="data:image/png;base64,' + shot + '">').join(""));
    await comparison.screenshot({ path: root + "/comparisons/" + name + ".png", fullPage: true });
    compare.push(name);
  }
  await comparison.close();
} finally {
  await context.close();
  for (const page of [original, current]) await page.video()?.saveAs(root + "/motion/" + side(page) + "-journey.webm");
  await browser.close();
  metrics.comparisons = compare;
  metrics.referenceHashAtClose = sourceHash(await readFile(reference));
  await writeFile(root + "/measurements.json", JSON.stringify(metrics, null, 2));
  assert.equal(metrics.referenceHashAtClose, expectedHash);
}
