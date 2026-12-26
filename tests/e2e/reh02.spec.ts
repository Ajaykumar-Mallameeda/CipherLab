import {expect, test} from "@playwright/test";
const destination = "/workspace/cryptography/learn/rsa/totient";

test("protected lesson returns to its destination after sign-in", async ({page}) => {
  await page.goto(destination);
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole("button",{name:"Development sign in"}).click();
  await expect(page).toHaveURL(new RegExp(destination+"$"));
  await expect(page.getByRole("heading",{name:/Calculate Euler.s totient/})).toBeVisible();
});

test("invalid destinations fall back to the directory and callback errors can retry", async ({page}) => {
  await page.goto("/login?next=https%3A%2F%2Fexample.invalid&reason=google");
  await expect(page.getByRole("alert").filter({hasText:/Google sign-in/})).toBeVisible();
  await page.getByRole("button",{name:"Development sign in"}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});
