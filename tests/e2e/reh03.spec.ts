import {expect, test} from "@playwright/test";

test("workbench preview keeps feedback legible and dialog keyboard-accessible", async ({page}) => {
  test.skip(process.env.CIPHERLAB_COMPONENT_PREVIEW !== "true", "Requires the isolated component preview");
  await page.setViewportSize({width:360,height:800});
  await page.goto("/login");
  await page.getByRole("button",{name:"Development sign in"}).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/settings/components");
  await expect(page.getByRole("status").filter({hasText:"Ready"})).toBeVisible();
  await expect(page.getByLabel("Plaintext")).toHaveAttribute("aria-invalid","true");
  const trigger=page.getByRole("button",{name:"Execution details"});
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog",{name:"Execution details"})).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
