import { randomUUID } from 'node:crypto';
import { admin,check,cleanup,expectError,expectOk,makeUser,summary } from './lib.mjs';
const key=`test:${randomUUID()}`;
try {
 const user=await makeUser('lawyer');
 await check('users cannot access rate buckets',async()=>expectError(await user.client.from('rate_limit_buckets').select('*')));
 await check('users cannot reserve arbitrary AI usage',async()=>expectError(await user.client.rpc('reserve_ai_turn',{p_user:user.id,p_kind:'research',p_limit:60})));
 await check('users cannot reset rate limits',async()=>expectError(await user.client.rpc('take_rate_limit',{p_key:key,p_limit:100,p_seconds:60})));
 await check('atomic rate limiter admits exactly three of ten concurrent requests',async()=>{const r=await Promise.all(Array.from({length:10},()=>admin.rpc('take_rate_limit',{p_key:key,p_limit:3,p_seconds:60})));r.forEach(expectOk);return r.filter(x=>x.data).length===3;});
 await check('atomic usage reservation admits exactly two concurrent turns',async()=>{const r=await Promise.all(Array.from({length:8},()=>admin.rpc('reserve_ai_turn',{p_user:user.id,p_kind:'research',p_limit:2})));r.forEach(expectOk);return r.filter(x=>x.data).length===2;});
 await admin.from('profiles').update({is_blocked:true}).eq('id',user.id);
 await check('blocked user cannot reserve provider calls',async()=>expectError(await admin.rpc('reserve_ai_turn',{p_user:user.id,p_kind:'research',p_limit:60})));
} finally {await admin.from('rate_limit_buckets').delete().eq('key',key);await cleanup();}
summary('Phase J');
