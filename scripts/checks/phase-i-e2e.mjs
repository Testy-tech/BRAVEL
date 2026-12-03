import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { admin,makeUser,seedLawyer,connectPair,cleanup } from './lib.mjs';
let browser,connectionId;
try {
 const user=await makeUser('client','Data Rights Test'); const outsider=await makeUser('client','Private Other Person');const lawyer=await seedLawyer({name:'Data Rights Lawyer'});
 const pair=await connectPair(user,lawyer);connectionId=pair.connectionId;
 const path=`${connectionId}/delete-check.pdf`;
 const up=await admin.storage.from('message-attachments').upload(path,new TextEncoder().encode('Private test file'),{contentType:'application/pdf'});if(up.error)throw up.error;
 const sent=await admin.from('messages').insert({connection_id:connectionId,sender_id:user.id,body:'Private deletion test.',attachment_path:path,attachment_name:'delete-check.pdf'});if(sent.error)throw sent.error;
 await admin.auth.admin.updateUserById(user.id,{password:'Temporary-test-12345!'});
 browser=await chromium.launch({executablePath:'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'});const page=await browser.newPage();
 await page.goto('http://localhost:3100/sign-in',{waitUntil:'networkidle'});await page.fill('#email',user.email);await page.fill('#password','Temporary-test-12345!');await page.click('button[type=submit]');await page.waitForURL(/dashboard/);
 const response=await page.request.get('http://localhost:3100/api/account/export');assert.equal(response.status(),200);const exported=await response.json();
 assert.equal(exported.profile.id,user.id);assert.equal(exported.email,user.email);assert.ok(exported.messages.some(m=>m.body==='Private deletion test.'));assert.ok(exported.files.some(f=>f.path===path));assert.ok(!JSON.stringify(exported).includes(outsider.id));assert.ok(!JSON.stringify(exported).includes(outsider.email));
 console.log('PASS: complete own-data export excludes unrelated user.');
 await page.goto('http://localhost:3100/settings',{waitUntil:'networkidle'});await page.getByText('Delete my account',{exact:true}).click();await page.fill('#delete-email',user.email);await page.getByLabel('I understand that deletion is permanent.').check();await page.getByRole('button',{name:'Permanently delete account',exact:true}).click();await page.waitForURL(/sign-in/,{timeout:30000});
 const deleted=await admin.auth.admin.getUserById(user.id);assert.ok(deleted.error);
 const files=await admin.storage.from('message-attachments').list(connectionId);assert.equal(files.data.length,0);
 const remaining=await lawyer.client.rpc('my_connections');assert.equal(remaining.data.find(c=>c.id===connectionId).other_party_name,'Deleted user');
 console.log('PASS: email-confirmed UI deletion removes auth user and storage; remaining party sees Deleted user.');
} finally {await browser?.close();if(connectionId)await admin.from('connections').delete().eq('id',connectionId);await cleanup();}
