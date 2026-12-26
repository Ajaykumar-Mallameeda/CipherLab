import { expect, test } from "@playwright/test";
const base = "/workspace/cryptography/learn/rsa/";
test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Development sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("flagged Modulus proof preserves exact inputs and event cursor across renderer changes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(base + "modulus?hybrid=1");
  const mode = page.getByRole("group", { name: "Visualization mode" });
  await expect(
    mode.getByRole("button", { name: "Mathematics", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Prime p", { exact: true }).fill("47");
  await page.getByLabel("Prime q", { exact: true }).fill("59");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  const caption = page.getByRole("region", { name: "Scene caption" });
  await expect(caption).toContainText("2773");
  await mode
    .getByRole("button", { name: "Isometric diagram", exact: true })
    .click();
  await expect(caption).toContainText("2773");
  await mode.getByRole("button", { name: "Mathematics", exact: true }).click();
  await expect(page.getByLabel("Prime p", { exact: true })).toHaveValue("47");
  await expect(caption).toContainText("2773");
  await page.getByRole("button", { name: "Back step", exact: true }).click();
  await expect(caption).toContainText("47");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("Roles proof provides a safe planar alternative when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      kind: string,
      ...args: unknown[]
    ) {
      if (kind.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  await page.goto(base + "start?hybrid=1");
  await expect(page.getByText(/Spatial rendering unavailable/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Isometric diagram", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Scene caption" }),
  ).toContainText(/Bob/);
  await page.goto(base + "encrypt?hybrid=1");
  await expect(
    page.getByRole("group", { name: "Visualization mode" }),
  ).toHaveCount(0);
});

test("spatial proof renders WebGL, orbits and handles a lost context without losing the event", async ({
  page,
}) => {
  await page.goto(base + "start?hybrid=1");
  const canvas = page.locator("canvas[data-renderer=spatial]");
  await expect(canvas).toBeVisible();
  await expect
    .poll(() =>
      canvas.evaluate((element) =>
        Boolean((element as HTMLCanvasElement).getContext("webgl2")),
      ),
    )
    .toBe(true);
  const aliceLabel = page
    .locator(".vt-spatial-label")
    .filter({ hasText: "Alice" });
  const original = await aliceLabel.getAttribute("style");
  await page.getByRole("button", { name: "Orbit left", exact: true }).click();
  await expect(aliceLabel).not.toHaveAttribute("style", original!);
  await page.getByRole("button", { name: "Alice", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Alice", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Scene caption" }),
  ).toContainText("(17, 3233)");
  await canvas.evaluate((element) => {
    const gl = (element as HTMLCanvasElement).getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_lose_context");
    if (!extension) throw new Error("Context loss extension unavailable");
    extension.loseContext();
  });
  await expect(page.getByText(/Spatial rendering unavailable/)).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Scene caption" }),
  ).toContainText("(17, 3233)");
  await expect(
    page.getByRole("button", { name: "Isometric diagram", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("Teaching proof and fallback hydrate without React page errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "modulus?hybrid=1");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Scene caption" }),
  ).toContainText("61");
  await page.reload();
  await page.getByRole("button", { name: "Step", exact: true }).click();
  expect(errors).toEqual([]);
});
