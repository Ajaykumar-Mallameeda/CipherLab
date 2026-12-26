
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
const root = process.env.REH00_URL ?? 'http://127.0.0.1:38300';
const output = process.env.REH00_OUTPUT;
if (!output) throw new Error('Set REH00_OUTPUT to a fresh evidence directory');
const crypto = '/workspace/cryptography';
const routes = {entry:'/', login:'/login', domains:'/dashboard', home:crypto, learn:crypto+'/learn', lesson:crypto+'/learn/rsa/actors', teach:crypto+'/teach', studio:crypto+'/studio', playground:crypto+'/playground', sandbox:crypto+'/sandbox', pki:crypto+'/pki', challenges:crypto+'/challenges', notebook:crypto+'/notebook', resources:crypto+'/resources', glossary:crypto+'/resources#glossary', documentation:crypto+'/resources#documentation', settings:'/settings', components:'/settings/components', unknownSection:crypto+'/reh00-unknown', unknownDomain:'/workspace/reh00-unknown'};
const browser = await chromium.launch({ channel:'msedge' });
const page = await browser.newPage({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
const results = {browser:browser.version(), date:new Date().toISOString(), routes:{}, scenes:[], responsive:[], axe:{}, errors:[]};
const attempt = async (name, check) => {
  try { return await check(); }
  catch (error) { results.errors.push({name, reason:error.message}); }
};
const path = kind => join(output, kind);
await mkdir(path('screenshots'), {recursive:true});
const shot = name => page.screenshot({path:join(path('screenshots'),name+'.png'), animations:'disabled', timeout:10000});
const heading = () => page.locator('h1:visible').first();
const goto = async url => {
  const response = await page.goto(root+url, {waitUntil:'load'});
  await heading().waitFor({timeout:9000});
  if (url.includes('/workspace/cryptography') && !url.includes('/teach') && !url.includes('/learn') && !page.url().endsWith('/login')) await page.locator('#u-theme').waitFor({timeout:9000});
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return response?.status();
};
try {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  results.protected = {status:await goto('/dashboard'), final:new URL(page.url()).pathname};
  await goto('/login');
  await page.getByRole('button',{name:'Development sign in',exact:true}).click();
  await page.waitForURL('**/dashboard');
  const domains = await page.request.get(root+'/api/v1/domains');
  const catalog = await domains.json();
  for (const domain of catalog) if (domain.slug !== 'cryptography') routes[domain.slug] = '/workspace/'+domain.slug;
  for (const [name,url] of Object.entries(routes)) await attempt(name, async () => {
    const status = await goto(url);
    results.routes[name] = {status, final:new URL(page.url()).pathname, heading:await heading().innerText()};
    await shot('route-'+name);
  });
  for (const [width,height] of [[1440,900],[360,800],[390,844],[768,1024],[1024,768],[1920,1080]]) {
    await page.setViewportSize({width,height});
    for (const theme of ['light','dark']) {
      const names = width === 1440 || width === 360 ? ['teach','studio','sandbox'] : ['teach'];
      for (const name of names) await attempt(name+'-'+width+'-'+theme, async () => {
        await page.goto(root+'/');
        await page.evaluate(value=>localStorage.setItem('cipherlab-theme',value),theme);
        await goto(routes[name]);
        const wise = page.locator('#u-theme');
        if (await wise.isVisible() && ((await page.locator('body').getAttribute('data-theme'))||'light')!==theme) await wise.click();
        if (name==='teach') await page.waitForFunction(value=>(document.documentElement.dataset.theme||'light')===value,theme,{timeout:5000});
        const measure = await page.evaluate(()=>({theme:document.querySelector('#u-theme') ? document.body.dataset.theme||'light' : document.documentElement.dataset.theme||'light', viewport:document.documentElement.clientWidth, width:document.documentElement.scrollWidth,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}));
        results.responsive.push({name,width,height,theme,...{observed:measure}});
        if (name === 'teach' && [1440,360].includes(width)) {
          const nav = page.getByRole('navigation',{name:'Lesson scene timeline'});
          for (let i=1;i<=16;i++) {
            await nav.getByRole('button',{name:new RegExp('^Scene '+i+':')}).click({timeout:6000});
            const id = 'scene-'+String(i).padStart(2,'0')+'-'+width+'-'+theme;
            await shot(id);
            results.scenes.push({id,heading:await heading().innerText(),theme:measure.theme});
          }
        } else await shot(name+'-'+width+'-'+theme);
      });
    }
  }
  await page.setViewportSize({width:1440,height:900});
  for (const name of ['entry','teach','studio','sandbox','settings']) await attempt('axe-'+name, async () => {
    await goto(routes[name]);
    await page.addScriptTag({path:process.env.REH00_AXE ?? require.resolve('axe-core/axe.min.js')});
    results.axe[name] = await page.evaluate(async () => {
      const report = await axe.run({runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']});
      return {version:report.testEngine.version,passes:report.passes.length,violations:report.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})),incomplete:report.incomplete.map(v=>v.id)};
    });
  });
  await attempt('keyboard', async () => {
    await goto(routes.teach);
    results.focus=[];
    for(let i=0;i<16;i++){
      await page.keyboard.press('Tab');
      results.focus.push(await page.evaluate(()=>({name:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.trim().slice(0,55),outline:getComputedStyle(document.activeElement).outlineStyle})));
    }
    await page.getByRole('button',{name:'Play animation',exact:true}).focus().catch(()=>{});
    const before=await heading().innerText();
    await page.keyboard.press('ArrowRight');
    results.keyboard={before,after:await heading().innerText()};
  });
  await attempt('search', async () => {
    await goto(routes.home);
    await page.getByRole('button',{name:/search/i}).first().click();
    await page.getByRole('searchbox').fill('totient');
    await shot('search-totient');
    results.search = await page.getByRole('dialog').innerText();
    await page.keyboard.press('Escape');
    results.searchFocus = await page.evaluate(()=>document.activeElement.getAttribute('aria-label'));
  });
  await attempt('transfer', async () => {
    await goto(routes.sandbox+'?p=59&q=53&e=17&m=65');
    results.transfer={requested:'p=59&q=53&e=17&m=65',observed:await page.locator('#sandbox input:visible').evaluateAll(nodes=>nodes.map(n=>[n.id,n.value]).filter(([id])=>id))};
    await shot('sandbox-transfer-65');
  });
  await attempt('profile', async () => {
    await goto(routes.teach);
    const metrics = await cdp.send('Performance.getMetrics');
    results.profile = {metrics:metrics.metrics.filter(x=>['JSHeapUsedSize','Nodes'].includes(x.name)),navigation:await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {responseStart:n.responseStart,domContentLoaded:n.domContentLoadedEventEnd,load:n.loadEventEnd};})};
  });
} finally {
  await writeFile(join(output,'browser.json'),JSON.stringify(results,null,2));
  await browser.close();
}

