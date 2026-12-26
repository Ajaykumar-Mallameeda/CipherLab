import { expect, test } from '@playwright/test';

const base='/workspace/cryptography/learn/rsa/';
test.beforeEach(async ({page})=>{
 await page.goto('/login');
 await page.getByRole('button',{name:'Development sign in'}).click();
 await expect(page).toHaveURL(/\/dashboard$/);
});

test('Teaching has one keyboard-operable transport and a wrapped stage caption at 360px',async ({page})=>{
 await page.setViewportSize({width:360,height:800});
 await page.goto(base+'modulus');
 await expect(page.getByRole('heading',{name:'Calculate the modulus',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(360);
 await expect(page.getByText('Isometric diagram',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Play',exact:true})).toHaveCount(1);
 await expect(page.getByRole('button',{name:'Expand',exact:true})).toHaveCount(1);
 await page.getByRole('button',{name:'Step',exact:true}).click();
 const caption=page.getByRole('region',{name:'Scene caption'});
 await expect(caption).toContainText('3233');
 expect(await caption.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await page.getByRole('button',{name:'Replay',exact:true}).click();
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await page.getByRole('button',{name:'Expand',exact:true}).click();
 await expect(page.getByRole('button',{name:'Exit expanded view'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Expand',exact:true})).toBeVisible();
});

test('invalid operation cannot produce a successful caption',async ({page})=>{
 await page.goto(base+'encrypt');
 await page.getByLabel('Plaintext m').fill('3233');
 await page.getByRole('button',{name:'Step',exact:true}).click();
 await expect(page.getByRole('region',{name:'Scene caption'})).toContainText(/message/i);
 await expect(page.locator('.vt-shell')).toHaveAttribute('data-execution-state','failed');
 await expect(page.getByRole('region',{name:'Scene caption'})).not.toContainText('2790');
});
