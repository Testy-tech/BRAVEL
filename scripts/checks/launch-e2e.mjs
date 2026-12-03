import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
import { admin, makeUser, jurisdictionId, cleanup } from './lib.mjs';
const base='http://localhost:3100';
let browser;
try {
 const samples=await admin.from('legal_documents').select('slug').in('slug',['sample-ng-la-tenancy-law-2099','sample-ng-sc-tenant-v-demonstration-2098']);
 assert.ifError(samples.error);assert.equal(samples.data.length,0);
 const keys=['SUPABASE_SERVICE_ROLE_KEY','ANTHROPIC_API_KEY','VOYAGE_API_KEY','RESEND_API_KEY','CRON_SECRET'];
 const files=readdirSync('.next/static',{recursive:true}).filter(p=>/\.(js|map)$/.test(p));
 for(const file of files){const body=readFileSync(`.next/static/${file}`,'utf8');for(const key of keys)if(process.env[key])assert.ok(!body.includes(process.env[key]),`Secret exposed: ${key}`);}
 console.log('PASS: sample law removed; server secrets absent from client JS.');
 browser=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'});
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(30000);
 const violations=[];
 await page.exposeFunction('recordViolation',v=>violations.push(v));
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.recordViolation({directive:e.effectiveDirective,blocked:e.blockedURI,source:e.sourceFile,line:e.lineNumber})));
 for(const path of ['/','/privacy','/terms','/sign-in','/sign-up','/forgot-password','/robots.txt','/sitemap.xml','/opengraph-image']){
  const r=await page.request.get(base+path);assert.equal(r.status(),200,path);
  assert.equal(r.headers()['x-frame-options'],'DENY');
  assert.ok(r.headers()['content-security-policy']||r.headers()['content-security-policy-report-only']);
 }
 const signedOut=await page.request.get(base+'/dashboard',{maxRedirects:0});assert.equal(signedOut.status(),307);
 for(const path of ['/api/chat','/api/account/export','/api/cron/daily','/api/cron/retention']){
  const r=await page.request.fetch(base+path,{method:path.endsWith('export')?'GET':'POST'});assert.equal(r.status(),401,path);
 }
 console.log('PASS: public routes/metadata, headers, signed-out redirect and API/cron authentication.');
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.locator('h1').waitFor();
 assert.equal(await page.locator('html.lenis').count(),0);
 assert.equal(await page.locator('[data-statement] [aria-hidden]').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.goto(base+'/sign-up',{waitUntil:'domcontentloaded'});
 await page.getByRole('radio').first().focus();await page.keyboard.press('Space');
 await page.getByRole('button',{name:/continue/i}).focus();await page.keyboard.press('Enter');
 await page.getByLabel('Full name',{exact:true}).waitFor();
 console.log('PASS: reduced motion, mobile layout and keyboard sign-up role selection.');
 const user=await makeUser('client','Launch Smoke');
 await admin.auth.admin.updateUserById(user.id,{password:'Temporary-test-12345!'});
 await page.goto(base+'/sign-in',{waitUntil:'domcontentloaded'});
 await page.fill('#email',user.email);await page.fill('#password','Temporary-test-12345!');await page.locator('#password').press('Enter');await page.waitForURL(/dashboard/);
 const chat=await page.request.post(base+'/api/chat',{data:{jurisdictionId:await jurisdictionId('NG-LA'),question:'What sources cover tenancy law in Lagos?'}});
 assert.equal(chat.status(),200);
 const events=(await chat.text()).trim().split('\n').map(line=>JSON.parse(line));
 assert.equal(events.find(e=>e.type==='done')?.message.status,'no_sources');
 const usage=await admin.from('ai_usage').select('called_llm').eq('user_id',user.id);assert.ifError(usage.error);assert.equal(usage.data.length,1);assert.equal(usage.data[0].called_llm,false);
 console.log('PASS: empty corpus returns no sources and reserves exactly one turn without calling Claude.');
 const forbidden=await page.request.get(base+'/admin/reports');assert.equal(forbidden.status(),404);
 const tools=await page.request.get(base+'/tools/summarise');assert.equal(tools.status(),404);
 const opener=page.getByRole('button',{name:'Open menu',exact:true});await opener.focus();await page.keyboard.press('Enter');
 const dialog=page.getByRole('dialog',{name:'Menu'});await dialog.waitFor();
 for(let i=0;i<20;i++){await page.keyboard.press('Tab');assert.ok(await dialog.evaluate(el=>el.contains(document.activeElement)));}
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});assert.ok(await opener.evaluate(el=>el===document.activeElement));
 // 200% zoom layout approximation: a 1280px desktop viewport reflows to 640 CSS pixels.
 await page.setViewportSize({width:640,height:450});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.goto(base+'/settings',{waitUntil:'domcontentloaded'});await page.getByText('Download my data',{exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(violations,[]);
 console.log('PASS: keyboard login/menu focus trap/Escape, role guards, zoom reflow approximation and zero observed CSP violations.');
} finally {await browser?.close();await cleanup();}
