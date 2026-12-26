
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'});
const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'});
page.setDefaultTimeout(8000);
const root=process.env.REH00_URL??'http://127.0.0.1:38300';
const base=root+'/workspace/cryptography';
try{
  await page.goto(root+'/login');
  await page.getByRole('button',{name:'Development sign in',exact:true}).click();
  await page.waitForURL('**/dashboard');
  const missing=await page.goto(root+'/workspace/reh00-unknown');
  await page.locator('text=Loading workspace…').waitFor({state:'hidden',timeout:5000}).catch(()=>{});
  console.log('Unknown domain',missing.status(),(await page.locator('body').innerText()).slice(0,350));
  await page.goto(base+'/teach');
  const timeline=page.getByRole('navigation',{name:'Lesson scene timeline'});
  await timeline.getByRole('button',{name:/^Scene 1:/}).focus();
  await page.keyboard.press('Enter');
  const before=await page.locator('h1:visible').first().innerText();
  await page.keyboard.press('ArrowRight');
  const after=await page.locator('h1:visible').first().innerText();
  console.log('Teaching timeline keyboard',JSON.stringify({before,after,focus:await page.locator(':focus').getAttribute('aria-label')}));
  const expand=page.getByRole('button',{name:'Expand',exact:true}).first();
  if(await expand.isVisible()){
    try { await expand.click({timeout:2500}); } catch { console.log('Expand pointer hit was intercepted'); await expand.focus(); await expand.press('Enter'); }
    await page.screenshot({path:process.env.REH00_OUTPUT+'/screenshots/projector-expanded.png',animations:'disabled'});
    console.log('Projector-sized viewport, Expand clicked',await page.getByRole('button',{name:/collapse|exit/i}).allTextContents());
  }
  await page.goto(base+'/sandbox?p=59&q=53&e=17&m=65');
  await page.waitForFunction(()=>Boolean(document.querySelector('#sb-message')?.value.trim()));
  const value=await page.locator('#sb-message').inputValue();
  console.log('Sandbox transfer: supplied m=65, mounted input m='+value);
  assert.equal(value,'65','Sandbox should use the transferred plaintext');
} finally { await browser.close(); }

