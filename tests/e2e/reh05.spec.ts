import { expect, test } from "@playwright/test";

const workspace = "/workspace/cryptography";

test("domain selection and dashboard resume use the real Teaching draft", async ({page}) => {
  await page.goto("/login");
  await page.getByRole("button", {name:"Development sign in"}).click();
  const crypto = page.getByRole("option", {name:/Cryptography/});
  await crypto.focus();
  await crypto.press("ArrowDown");
  await expect(page.getByText("Planned domain", {exact:true})).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await page.getByRole("link", {name:/Open Cryptography/}).click();
  await expect(page.getByRole("heading", {name:"Learn cryptography by doing."})).toBeVisible();
  await expect(page.locator("#u-dash-progress")).toContainText("scenes reviewed");
  await page.goto(workspace + "/learn/rsa/encrypt");
  await page.getByLabel("Plaintext m").fill("42");
  await page.goto(workspace);
  await page.getByRole("button", {name:/Resume learning/i}).click();
  await expect(page.getByLabel("Plaintext m")).toHaveValue("42");
  await expect(page.getByRole("heading",{name:"Encrypt the message",exact:true})).toBeVisible();
});

test("recommended experiment, planned hardware and unknown domain recover", async ({page}) => {
  await page.goto("/login");
  await page.getByRole("button", {name:"Development sign in"}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto(workspace);
  await page.locator('#home').getByRole('article').filter({hasText:'Standard RSA'}).getByRole('button',{name:'Load experiment'}).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.locator('#studio [data-param=message]')).toHaveValue('65');
  await page.goto(workspace+'/resources#hardware');
  await expect(page.getByRole('heading',{name:'Hardware Lab',exact:true})).toBeVisible();
  await expect(page.getByText('Physical execution unavailable',{exact:true})).toBeVisible();
  await page.goto('/workspace/reh05-unknown');
  await expect(page.getByText('Domain not found', {exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Return to Main Dashboard'}).click();
  await expect(page.getByRole('link',{name:/Open Cryptography/})).toBeVisible();
});

