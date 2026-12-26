import {expect, test} from "@playwright/test";

test("public RSA demonstration runs exact values and invalidates edited results", async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await page.goto("/");
  await expect(page.getByText(/16 guided RSA scenes/)).toBeVisible();
  const input=page.getByLabel("Plaintext");
  const run=page.getByRole("button",{name:"Run RSA demonstration"});
  const result=page.getByRole("region",{name:"RSA demonstration"});
  await expect(result.getByText("2790",{exact:true})).toHaveCount(0);
  await input.press("Enter");
  await expect(result.getByText("2790",{exact:true})).toBeVisible();
  await expect(result.getByText("Round trip matched",{exact:true})).toBeVisible();
  for (const [message,ciphertext] of [["42","2557"],["0","0"],["3232","3232"]]) {
    await input.fill(message);
    await expect(result.getByText("Round trip matched",{exact:true})).toHaveCount(0);
    await run.click();
    await expect(result.locator("dd").nth(1)).toHaveText(ciphertext);
  }
  for (const value of ["-1","3233","1.5"]) {
    await input.fill(value);
    await run.click();
    await expect(input).toHaveAttribute("aria-invalid","true");
    await expect(result.getByText("Round trip matched",{exact:true})).toHaveCount(0);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
});
