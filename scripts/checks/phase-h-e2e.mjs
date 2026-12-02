import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { admin, makeUser, cleanup } from './lib.mjs';
let browser;
try {
 const user = await makeUser('lawyer', 'Tools Check');
 await admin.auth.admin.updateUserById(user.id, { password: 'Temporary-test-12345!' });
 browser = await chromium.launch({ executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser' });
 const page = await browser.newPage(); const errors=[]; page.on('pageerror', e=>errors.push(e.message));
 await page.goto('http://localhost:3100/sign-in', {waitUntil:'networkidle'});
 await page.fill('#email',user.email); await page.fill('#password','Temporary-test-12345!'); await page.click('button[type=submit]'); await page.waitForURL(/dashboard/);
 await page.goto('http://localhost:3100/templates', {waitUntil:'networkidle'});
 await page.getByRole('link', { name:/Sample tenancy agreement/ }).first().click();
 await page.fill('#field-date','2026-12-02'); await page.fill('#field-party','Test Lessor'); await page.fill('#field-recipient','Test Tenant'); await page.fill('#field-details','Illustrative terms for testing only.');
 await page.getByRole('button',{name:'Save draft',exact:true}).click();
 await page.getByRole('link',{name:'Download Word document'}).waitFor();
 const href = await page.getByRole('link',{name:'Download Word document'}).getAttribute('href');
 const response=await page.request.get(`http://localhost:3100${href}`); assert.equal(response.status(),200); assert.ok((await response.body()).length>1000);
 assert.ok((await page.locator('.draft-print').innerText()).includes('Test Lessor'));
 await page.goto('http://localhost:3100/tools/summarise', {waitUntil:'networkidle'});
 await page.getByRole('button',{name:'Summarise judgment',exact:true}).click();
 await page.getByText('Upload a PDF of at most 10 MB.', { exact: true }).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS: template fields, live preview, save, authenticated DOCX export, summary upload validation, no browser errors.');
} finally { await browser?.close(); await cleanup(); }
