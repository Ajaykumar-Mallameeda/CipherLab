import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const root = "docs/verification/p1x/reconstructed/workflows";
await mkdir(root, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
});
context.setDefaultTimeout(8500);
const page = await context.newPage();
const app = "http://localhost:3200";
const workspace = app + "/workspace/cryptography";
const checks = {};
try {
  await page.goto(app + "/login");
  await page.getByRole("button", { name: "Development sign in" }).click();
  await page.getByRole("link", { name: "Open Cryptography" }).waitFor();

  await page.goto(workspace + "/sandbox");
  const graph = page.locator('svg[aria-label="Interactive topology canvas"]');
  await page
    .getByRole("button", { name: "Add Relay", exact: true })
    .dragTo(graph);
  const relay = graph.getByRole("button", { name: /Select Relay/ });
  await relay.waitFor();
  const position = await relay.getAttribute("transform");
  await relay.focus();
  await relay.press("ArrowRight");
  assert.notEqual(await relay.getAttribute("transform"), position);
  await page.getByRole("button", { name: "Fit view", exact: true }).click();
  await page.screenshot({ path: root + "/sandbox-placement-fit.png" });
  await page.getByRole("button", { name: "Reset view", exact: true }).click();
  checks.sandboxPlacement = true;

  await page.goto(workspace + "/sandbox?challenge=route");
  await page.getByLabel("Selected node").selectOption("relay");
  await page.getByRole("combobox", { name: /^Connect to/ }).selectOption("bob");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await page.getByText("Objective completed.", { exact: true }).waitFor();
  await page.goto(workspace + "/challenges");
  await page
    .locator("article")
    .filter({
      has: page.getByRole("heading", {
        name: "Establish a route",
        exact: true,
      }),
    })
    .getByText("Completed on this browser", { exact: true })
    .waitFor();
  checks.topologyCompletion = true;

  await page.goto(workspace + "/studio");
  await page
    .getByRole("button", { name: "Run experiment", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Save experiment", exact: true })
    .click();
  await page
    .getByText("Saved to your local notebook.", { exact: true })
    .waitFor();
  await page.goto(workspace + "/notebook");
  await page.getByLabel("Personal notes").fill("P1-X matched workflow note");
  await page.getByText("Saved on this browser.", { exact: true }).waitFor();
  const nextDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON", exact: true }).click();
  const exported = JSON.parse(
    await readFile(await (await nextDownload).path(), "utf8"),
  );
  assert.equal(exported.records[0].notes, "P1-X matched workflow note");
  await page.getByLabel("Import JSON", { exact: true }).setInputFiles({
    name: "same-record.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exported)),
  });
  await page.getByText("No new records to import.", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Personal notes").count(), 1);
  await page.getByLabel("Search records").fill("nonexistent");
  await page.getByText("No matching records.", { exact: true }).waitFor();
  await page.getByLabel("Search records").fill("matched workflow");
  await page.screenshot({ path: root + "/notebook-filtered.png" });
  await page.getByRole("link", { name: "Restore", exact: true }).click();
  await page
    .locator('nav[aria-label="Experiment stages"] [aria-current="step"]')
    .filter({ hasText: "9" })
    .waitFor();
  checks.notebookRoundTrip = true;

  await page.goto(workspace + "/pki");
  const verify = page.getByRole("button", {
    name: "Verify certificate",
    exact: true,
  });
  await verify.click();
  await page
    .getByRole("status", { name: "" })
    .filter({ hasText: /^Trusted$/ })
    .waitFor();
  await page
    .getByRole("button", { name: "Authority (CA)", exact: true })
    .click();
  await page
    .getByText(/^Issuer: /)
    .last()
    .waitFor();
  await page.screenshot({ path: root + "/pki-trusted.png" });
  await page.getByLabel("Verification date").fill("2028-01-01");
  await verify.click();
  await page
    .getByRole("status")
    .filter({ hasText: /^Rejected$/ })
    .waitFor();
  assert.equal(
    await page.locator('path[d="M380 95V169"]').getAttribute("data-state"),
    "failed",
  );
  assert.equal(
    await page
      .locator('path[d="M295 66C219 66 154 103 146 169"]')
      .getAttribute("data-state"),
    "active",
  );
  await page.screenshot({ path: root + "/pki-expired.png" });
  checks.certificateDates = true;

  await page.route("**/api/v1/domains/cryptography/categories", (route) =>
    route.abort(),
  );
  let progressRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/v1/progress")
      progressRequests++;
  });
  await page.goto(workspace);
  await page
    .getByRole("region", { name: "RSA preview" })
    .getByRole("textbox")
    .fill("42");
  await page.getByText("Verified · recovered 42").waitFor();
  await page.getByText(/\d+ of 16 scenes reviewed/).waitFor();
  assert.equal(progressRequests, 1);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByText("Some curriculum results are unavailable.", { exact: true })
    .waitFor();
  checks.progressRequests = progressRequests;
  checks.curriculumFailurePreservesPreview = true;
} finally {
  await writeFile(root + "/results.json", JSON.stringify(checks, null, 2));
  await browser.close();
}
