
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const workspace = "/workspace/cryptography";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Development sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("direct Teaching lesson survives reload", async ({ page }) => {
  await page.goto(workspace + "/learn/rsa/totient");
  const title = page.getByRole("heading", { name: /Calculate Euler.s totient/ });
  await expect(title).toBeVisible();
  await page.reload();
  await expect(title).toBeVisible();
});

test("mounted Sandbox takes explicit textbook inputs", async ({ page }) => {
  await page.goto(workspace + "/sandbox?p=61&q=53&e=17&m=65");
  await expect(page.locator("#sb-message")).toHaveValue("65");
});

test("Teaching transfers to Studio then Sandbox and returns to the originating scene", async ({ page }) => {
  await page.goto(workspace + "/learn/rsa/encrypt");
  const teaching = page.getByRole("heading", { name: "Encrypt the message", exact: true });
  await expect(teaching).toBeVisible();
  await page.getByRole("button", { name: "Studio", exact: true }).click();
  await expect(page.locator("#studio [data-param=message]")).toHaveValue("65");
  await page.locator("#studio [data-param=message]").fill("42");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Open in Sandbox", exact: true }).click();
  await expect(page.locator("#sb-message")).toHaveValue("42");
  await page.reload();
  await expect(page.locator("#sb-message")).toHaveValue("42");
  await page.locator("#sandbox").getByRole("button", { name: "Return to Lesson" }).click();
  await expect(teaching).toBeVisible();
});


test("invalid transfers are surfaced without mounting an unrelated default", async ({ page }) => {
  await page.goto(workspace + "/sandbox?p=61&q=53&e=17&m=3233");
  await expect(page.locator("p[role=alert]")).toContainText(/message/i);
  await expect(page.locator("#sb-message")).toHaveCount(0);
  await page.getByRole("link", { name: "Open saved workspace" }).click();
  await expect(page.getByRole("heading", {name:"Experiment Sandbox",exact:true})).toBeVisible();
});

test("imports and restores a Sandbox record exported by RE-H00", async ({ page }) => {
  await page.goto(workspace + "/notebook");
  await expect(page.getByRole("heading",{name:"Experiment Notebook",exact:true})).toBeVisible();
  await page.locator("#u-import").setInputFiles(resolve(__dirname, "fixtures/reh00-notebook.json"));
  await expect(page.locator("#u-book-status")).toContainText("Imported 1 record");
  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("#notebook [data-restore]").click();
  await expect(page.locator("#sb-message")).toHaveValue("7");
});


test("returns to a custom draft and rejects writes until retry", async ({page}) => {
  await page.goto(workspace + "/learn/rsa/encrypt");
  await page.getByLabel("Plaintext m").fill("42");
  await page.route("**/api/v1/progress/*", route => route.request().method() === "PUT"
    ? route.fulfill({status:503, json:{detail:"Temporarily unavailable"}})
    : route.continue(), {times:1});
  await page.getByRole("button",{name:"Run & mark reviewed"}).click();
  const retry=page.getByRole("button",{name:"Retry progress sync"});
  await expect(retry).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Plaintext m")).toHaveValue("42");
  await expect(retry).toBeVisible();
  const saved=page.waitForResponse(response=>response.request().method()==="PUT" && response.url().includes("/api/v1/progress/"));
  await retry.click();
  expect((await saved).status()).toBe(200);
  await expect(retry).toHaveCount(0);
  await page.getByRole("button",{name:"Sandbox",exact:true}).click();
  await expect(page.locator("#sb-message")).toHaveValue("42");
});


test("all scene IDs are mounted directly and navigation uses browser history", async ({page}) => {
  const {rsaScenes}=await import("../../apps/web/features/visual-teaching/scene-registry");
  for (const scene of rsaScenes) {
    await page.goto(workspace + "/learn/rsa/" + scene.slug);
    await expect(page.getByRole("heading",{name:scene.title,exact:true,level:1})).toBeVisible();
  }
  await page.getByRole("navigation",{name:"Lesson scene timeline"})
    .getByRole("button",{name:/^Scene 5:/}).click();
  await expect(page).toHaveURL(/\/totient$/);
  await page.goBack();
  await expect(page.getByRole("heading",{name:"Summary & next steps",exact:true})).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/totient$/);
});
