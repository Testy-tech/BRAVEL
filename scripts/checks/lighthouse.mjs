import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { admin,seedLawyer,cleanup } from './lib.mjs';
let chrome,browser;
const scores=[];
try {
 chrome=await launch({chromePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',chromeFlags:['--headless','--no-first-run','--disable-gpu']});
 browser=await chromium.connectOverCDP(`http://localhost:${chrome.port}`);
 const context=browser.contexts()[0];const page=await context.newPage();page.setDefaultTimeout(60000);
 const run=async(path)=>{
  const result=await lighthouse(`http://localhost:3100${path}`,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','best-practices','seo'],disableStorageReset:true});
  const lhr=result.lhr;
  const row={path,finalUrl:lhr.finalDisplayedUrl,scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),failedAudits:Object.values(lhr.audits).filter(a=>a.score!==null&&a.score<1&&a.scoreDisplayMode!=='informative').map(a=>({id:a.id,title:a.title,score:a.score,details:a.details?.items}))};
  scores.push(row);console.log(path,JSON.stringify(row.scores));writeFileSync(`/private/tmp/bravel-lighthouse-${path.replaceAll('/','-')||'home'}.json`,JSON.stringify(lhr));
 };
 await run('/');await run('/sign-in');
 const user=await seedLawyer({name:'Lighthouse Lawyer'});await admin.auth.admin.updateUserById(user.id,{password:'Temporary-test-12345!'});
 await page.goto('http://localhost:3100/sign-in',{waitUntil:'domcontentloaded'});await page.fill('#email',user.email);await page.fill('#password','Temporary-test-12345!');await page.click('button[type=submit]');await page.waitForURL(/dashboard/);
 for(const path of ['/dashboard','/lawyers','/research'])await run(path);
 writeFileSync('/private/tmp/bravel-lighthouse-summary.json',JSON.stringify(scores,null,2));
} finally {await browser?.close();await chrome?.kill();await cleanup();}
