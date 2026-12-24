/* Run using Playwright with the local checkout served at http://127.0.0.1:8765. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [1440,768,390]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/solar-solutions/');
   await page.locator('#headline-result strong').waitFor();
   await page.locator('#experience').scrollIntoViewIfNeeded();
   await page.locator('#experience img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
   assert(await page.locator('img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const original=await page.locator('#headline-result').innerText();
   await page.locator('#bill').fill('50000');
   assert.notEqual(await page.locator('#headline-result').innerText(),original);
   await page.locator('.tabs [data-mode=hybrid]').click();
   assert.equal(await page.locator('.tabs [data-mode=hybrid]').getAttribute('aria-pressed'),'true');
   await page.locator('#dgExpense').fill('30000');
   assert.match(await page.locator('#summary-results').innerText(),/₹24,000/);
   await page.locator('.tabs [data-mode=offgrid]').click();
   assert.match(await page.locator('#results').innerText(),/unmet energy/i);
   await page.locator('button[type=reset]').click();
   assert.equal(await page.locator('#bill').inputValue(),'25000');
   await page.locator('.compare-cta').click();
   assert.match(page.url(),/#comparison$/);
   assert.match(await page.locator('.quick.email').getAttribute('href'),/^mailto:d\.entranchi@gmail\.com/);
   await page.route('https://wa.me/**',route=>route.fulfill({status:200,body:'test only'}));
   await page.locator('input[name=organization]').fill('QA test');
   await page.locator('#lead button[type=submit]').click();
   await page.waitForURL('https://wa.me/**');
   assert.match(decodeURIComponent(page.url()),/QA test/);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(width+'px: dashboard, logos, layout, mode switching, diesel estimate, reset and enquiry passed');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
