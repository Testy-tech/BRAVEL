import { admin,check,cleanup,connectPair,expectError,expectOk,makeUser,seedLawyer,summary } from './lib.mjs';
let connectionId;
try {
 const client=await makeUser('client','Deletion Client');const lawyer=await seedLawyer({name:'Moderation Lawyer'});const outsider=await makeUser('client');const manager=await makeUser('platform_admin');
 const pair=await connectPair(client,lawyer);connectionId=pair.connectionId;
 const sent=await lawyer.client.from('messages').insert({connection_id:connectionId,sender_id:lawyer.id,body:'A message for reporting.'}).select('id').single();expectOk(sent);
 await check('outsider cannot report a private message',async()=>expectError(await outsider.client.rpc('submit_report',{p_message:sent.data.id,p_reason:'I should not see this private message.'})));
 const report=await client.client.rpc('submit_report',{p_message:sent.data.id,p_reason:'This message needs a moderation review.'});expectOk(report);
 await check('party can report a message',()=>Boolean(report.data));
 await check('report is in admin queue',async()=>(await manager.client.from('reports').select('id').eq('id',report.data)).data.length===1);
 await check('outsider cannot read report',async()=>(await outsider.client.from('reports').select('id').eq('id',report.data)).data.length===0);
 await check('ordinary user cannot moderate',async()=>expectError(await client.client.rpc('moderate_report',{p_report:report.data,p_status:'actioned',p_block:true,p_reason:'Not authorised to apply this.'})));
 await check('user cannot set own restriction flag',async()=>expectError(await client.client.from('profiles').update({is_blocked:true}).eq('id',client.id)));
 await check('admin can block reported account',async()=>expectOk(await manager.client.rpc('moderate_report',{p_report:report.data,p_status:'actioned',p_block:true,p_reason:'Test confirmed restriction for reported message.'})));
 await check('blocked lawyer cannot message',async()=>expectError(await lawyer.client.from('messages').insert({connection_id:connectionId,sender_id:lawyer.id,body:'Blocked message'})));
 await check('blocked lawyer absent from matching',async()=>{const {data:r}=await admin.from('matter_requests').select('jurisdiction_id').eq('id',pair.requestId).single();const matches=await client.client.rpc('match_lawyers',{p_jurisdiction_id:r.jurisdiction_id,p_limit:60});expectOk(matches);return !matches.data.some(m=>m.id===lawyer.id);});
 await check('blocked account cannot upload',async()=>expectError(await lawyer.client.storage.from('lawyer-photos').upload(`${lawyer.id}/blocked.png`,new Uint8Array([1]),{contentType:'image/png'})));
 await check('ordinary user cannot erase account data',async()=>expectError(await client.client.rpc('erase_account_data',{p_user:client.id})));
 await check('ordinary user cannot run retention',async()=>expectError(await client.client.rpc('retain_requests')));
 const before=await admin.from('consent_evidence').select('id',{count:'exact',head:true});
 await check('server can erase personal thread data',async()=>expectOk(await admin.rpc('erase_account_data',{p_user:client.id})));
 await check('auth deletion succeeds',async()=>expectOk(await admin.auth.admin.deleteUser(client.id)));
 await check('other party sees Deleted user marker',async()=>{const {data,error}=await lawyer.client.rpc('my_connections');if(error)throw error;return data.some(c=>c.id===connectionId&&c.other_party_name==='Deleted user'&&c.status==='closed');});
 await check('messages and profile removed',async()=>{const m=await admin.from('messages').select('id').eq('connection_id',connectionId);const p=await admin.from('profiles').select('id').eq('id',client.id);return m.data.length===0&&p.data.length===0;});
 await check('consent evidence retained without identifiers',async()=>{const r=await admin.from('consent_evidence').select('*');return r.data.length>(before.count??0)&&r.data.every(e=>!('client_id'in e)&&!('request_id'in e));});
 await check('outsider cannot close deleted-user connection',async()=>expectError(await outsider.client.rpc('close_connection',{p_connection_id:connectionId})));
} finally { if(connectionId)await admin.from('connections').delete().eq('id',connectionId);await cleanup(); }
summary('Phase I');
