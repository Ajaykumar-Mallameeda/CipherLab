import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';

const root = 'docs/verification/p1';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const responsiveErrors = [];
  await mkdir(`${root}/migrated`, { recursive: true });
  await mkdir(`${root}/comparison`, { recursive: true });
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${root}/migrated/${name}.png`, animations: 'disabled' });
  }
  async function checkResponsive(name) {
    for (const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768],[768,1024],[390,844],[360,800]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth ? [...document.querySelectorAll('body *')].filter(element => element.getBoundingClientRect().right > innerWidth + 1).slice(0,5).map(element => `${element.tagName}.${element.className}`).join(', ') : '');
      if (overflow) responsiveErrors.push(`${name}: horizontal overflow at ${width}x${height} (${overflow})`);
    }
    await page.setViewportSize({width:1440,height:900});
  }
  await page.goto('http://localhost:3200/');
  await capture('entry');
  await checkResponsive('entry');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-entry');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.getByRole('link', { name: 'Enter CipherLab' }).click();
  await page.getByRole('button', { name: 'Development sign in' }).waitFor();
  await capture('login');
  await checkResponsive('login');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-login');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.getByRole('button', { name: 'Development sign in' }).click();
  await page.getByRole('link', { name: 'Open Cryptography' }).waitFor();
  await capture('domains');
  await checkResponsive('domains');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-domains');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.getByRole('link', { name: 'Open Cryptography' }).click();
  await page.getByText('Verified · recovered 65').waitFor();
  await page.locator('main').getByText(/of 16 scenes reviewed/).waitFor();
  await capture('dashboard');
  await checkResponsive('dashboard');
  await page.getByRole('button', { name: 'Theme', exact: true }).click();
  await capture('dark-dashboard');
  await page.getByRole('button', { name: 'Theme', exact: true }).click();
  await page.getByRole('link', { name: 'Learning Paths', exact: true }).click();
  await page.getByRole('link', { name: 'RSA orientation' }).waitFor();
  await capture('learning-paths');
  await checkResponsive('learning-paths');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-learning-paths');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.getByRole('link', { name: 'RSA orientation' }).click();
  await page.getByRole('heading', { name: 'Two keys, two roles' }).waitFor();
  await capture('orientation');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-orientation');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.getByRole('button', { name: 'Alice Sender' }).click();
  await capture('inspector');
  await page.getByRole('button', { name: 'Next →' }).click();
  await capture('actors');
  for (const [width,height] of [[1920,1080],[1280,800],[1024,768],[768,1024],[390,844],[360,800]]) {
    await page.setViewportSize({width,height});
    await capture(`orientation-${width}x${height}`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`Horizontal overflow at ${width}x${height}`);
  }
  await page.setViewportSize({width:1440,height:900});
  for (const [route,name] of [['studio','studio'],['playground','playground'],['sandbox','sandbox'],['challenges','challenges'],['notebook','notebook'],['resources','resources']]) {
    await page.goto(`http://localhost:3200/workspace/cryptography/${route}`);
    await page.locator('main h1').waitFor();
    await capture(name);
    await checkResponsive(name);
    await page.getByRole('button', {name:'Theme',exact:true}).click();
    await capture(`dark-${name}`);
    await page.getByRole('button', {name:'Theme',exact:true}).click();
  }
  await page.goto('http://localhost:3200/settings');
  await page.locator('main h1').waitFor();
  await capture('settings');
  await checkResponsive('settings');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await capture('dark-settings');
  await page.getByRole('button', {name:'Theme',exact:true}).click();
  await page.goto('http://localhost:3200/workspace/cryptography');
  await page.getByText('Verified · recovered 65').waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button', { name: 'Navigation' }).click();
  await capture('mobile-navigation');
  for (const name of ['entry','dashboard','orientation','actors','inspector','dark-dashboard','mobile-navigation']) {
    const files = await Promise.all(['original','migrated'].map(folder => readFile(`${root}/${folder}/${name}.png`)));
    const mobile = name === 'mobile-navigation';
    const width = mobile ? 390 : 1440;
    const height = mobile ? 844 : 900;
    await page.setViewportSize({width: width*2,height:height+36});
    await page.setContent(`<body style="margin:0;font:18px Arial;display:flex;background:white">${files.map((png,index)=>`<div><div style="height:36px;padding:7px;box-sizing:border-box">${index?'Migrated':'Original'}</div><img width="${width}" height="${height}" src="data:image/png;base64,${png.toString('base64')}"></div>`).join('')}</body>`);
    await page.screenshot({path:`${root}/comparison/${name}.png`});
  }
  if (responsiveErrors.length) throw new Error(responsiveErrors.join('\n'));
  console.log('Responsive checks passed for all captured views.');
} finally { await browser.close(); }
