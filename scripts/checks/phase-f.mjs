import {admin,check,cleanup,expectError,expectOk,jurisdictionId,makeUser,seedLawyer,summary} from './lib.mjs';
try {
 const owner=await makeUser('client');const other=await makeUser('client');const lawyer=await seedLawyer({name:'Chat RLS Lawyer'});const jurisdiction=await jurisdictionId('NG-LA');
 const chat=await owner.client.from('chats').insert({jurisdiction_id:jurisdiction,mode:'client_qa',title:'Private question'}).select('id').single();expectOk(chat);
 await check('client can create own Q&A chat',()=>Boolean(chat.data.id));
 await check('client cannot create research chat',async()=>expectError(await owner.client.from('chats').insert({jurisdiction_id:jurisdiction,mode:'research',title:'Forbidden'})));
 await check('lawyer cannot create client Q&A',async()=>expectError(await lawyer.client.from('chats').insert({jurisdiction_id:jurisdiction,mode:'client_qa',title:'Forbidden'})));
 await check('other client cannot read chat',async()=>(await other.client.from('chats').select('id').eq('id',chat.data.id)).data.length===0);
 await check('user cannot forge assistant messages',async()=>expectError(await owner.client.from('chat_messages').insert({chat_id:chat.data.id,role:'assistant',content:'Fake law'})));
 const message=await admin.from('chat_messages').insert({chat_id:chat.data.id,role:'user',content:'Anonymised fixture [NAME_1]'});expectOk(message);
 await check('other client cannot read messages',async()=>(await other.client.from('chat_messages').select('id').eq('chat_id',chat.data.id)).data.length===0);
 const {practiceAreaId}=await import('./lib.mjs');
 const req=await owner.client.rpc('create_matter_request',{p_jurisdiction_id:jurisdiction,p_practice_area_id:await practiceAreaId('tenancy'),p_summary:'A tenancy matter about a notice and repairs.',p_urgency:'normal',p_budget_range:'',p_lawyer_ids:[lawyer.id],p_wording_version:'test-summary'});expectOk(req);
 const inbox=await lawyer.client.rpc('lawyer_request_inbox');const recipient=inbox.data.find(r=>r.request_id===req.data).recipient_id;
 await check('no chat access without separate consent',async()=>(await lawyer.client.rpc('shared_chat_for_recipient',{p_recipient_id:recipient})).data.length===0);
 await check('foreign client cannot attach chat',async()=>expectError(await other.client.rpc('attach_chat_to_request',{p_request_id:req.data,p_chat_id:chat.data.id,p_wording_version:'test-chat'})));
 expectOk(await owner.client.rpc('attach_chat_to_request',{p_request_id:req.data,p_chat_id:chat.data.id,p_wording_version:'test-chat'}));
 await check('consent grants anonymised conversation access',async()=>(await lawyer.client.rpc('shared_chat_for_recipient',{p_recipient_id:recipient})).data.length===1);
 expectOk(await owner.client.rpc('withdraw_request',{p_request_id:req.data}));
 await check('withdrawal removes RPC and direct table access',async()=>{const r=await lawyer.client.rpc('shared_chat_for_recipient',{p_recipient_id:recipient});const m=await lawyer.client.from('chat_messages').select('id').eq('chat_id',chat.data.id);return r.data.length===0&&m.data.length===0;});
} finally {await cleanup();}
summary('Phases F/G');
