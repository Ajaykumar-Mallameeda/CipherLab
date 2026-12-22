import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const root = 'docs/verification/p1';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const metrics = {};
  async function measure(name, selectors) {
    metrics[name] = await page.evaluate(selectors => selectors.map(selector => {
      const element = document.querySelector(selector);
      if (!element) return { selector, missing: true };
      const style = getComputedStyle(element);
      const {x,y,width,height} = element.getBoundingClientRect();
      return {selector,x,y,width,height,fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,lineHeight:style.lineHeight,padding:style.padding,gap:style.gap,border:style.border,borderRadius:style.borderRadius,background:style.backgroundColor,color:style.color};
    }), selectors);
  }
  async function capture(folder, name) {
    await mkdir(`${root}/${folder}`, { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${root}/${folder}/${name}.png`, animations: 'disabled' });
  }
  await page.goto(pathToFileURL(resolve('template-03-Wise-Unified.html')).href);
  await capture('original', 'entry');
  await measure('entry',['.topbar','.entry-inner','#entry-title','.intro','#enter','.converter','.amount','.amount input']);
  await page.locator('#enter').click();
  await capture('original', 'dashboard');
  await measure('dashboard',['#unified-nav','.topbar','.u-dashboard','#home-title','.converter','.u-grid','.u-panel','.u-card']);
  for (const [route, name] of [['lab', 'orientation'], ['studio', 'studio'], ['playground', 'playground'], ['sandbox', 'sandbox'], ['challenges', 'challenges'], ['notebook', 'notebook']]) {
    await page.locator(`#unified-nav [data-view="${route}"]`).first().click();
    await capture('original', name);
    if (route === 'lab') {
      await measure('orientation',['#lab-title','.workspace','#instrument','.instrument-head','#diagram','.instrument-foot','.theory','#scene-title','#next']);
      await page.locator('#diagram').getByText('Alice', { exact: true }).first().click();
      await capture('original', 'inspector');
      await page.locator('#next').click();
      await capture('original', 'actors');
      await page.locator('#next').click();
      await capture('original', 'primes');
      await page.locator('#u-teach').click();
      await capture('original', 'teach');
      await page.locator('#u-teach').click();
    }
  }
  await page.locator('#unified-nav [data-view="home"]').first().click();
  await page.locator('#u-theme').click();
  await capture('original', 'dark-dashboard');
  await page.locator('#u-theme').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#u-mobile-menu').click();
  await capture('original', 'mobile-navigation');
  await measure('mobile',['#unified-nav','.topbar','.u-dashboard','.converter']);
  await writeFile(`${root}/original/reference-metrics.json`, JSON.stringify(metrics,null,2));
  // P0 capture is opt-in because the running stack has since moved to P1.
  if (process.argv.includes('--p0')) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3200/');
  await capture('p0', 'entry');
  await page.getByRole('link', { name: 'Enter CipherLab' }).click();
  await capture('p0', 'login');
  await page.getByRole('button', { name: 'Development sign in' }).click();
  await page.getByRole('link', { name: 'Open Cryptography' }).waitFor();
  await capture('p0', 'domains');
  await page.getByRole('link', { name: 'Open Cryptography' }).click();
  await page.getByRole('link', { name: 'RSA orientation' }).waitFor();
  await capture('p0', 'dashboard');
  await page.getByRole('link', { name: 'RSA orientation' }).click();
  await page.getByRole('button', { name: 'Mark metadata reviewed' }).waitFor();
  await capture('p0', 'orientation');
  }
} finally {
  await browser.close();
}
