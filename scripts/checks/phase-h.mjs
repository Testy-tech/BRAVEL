import { admin, check, cleanup, expectError, expectOk, jurisdictionId, makeUser, summary } from './lib.mjs';
try {
 const lawyer = await makeUser('lawyer'); const other = await makeUser('lawyer'); const client = await makeUser('client'); const manager = await makeUser('platform_admin');
 const { data: templates, error } = await lawyer.client.from('templates').select('*'); if (error) throw error;
 await check('three sample worksheets exist for Lagos', () => templates.filter(t => t.slug.startsWith('sample-')).length === 3);
 const t = templates[0]; const jurisdiction = await jurisdictionId('NG-LA');
 await check('clients cannot read templates', async () => (await client.client.from('templates').select('*')).data.length === 0);
 await check('lawyers cannot create templates', async () => expectError(await lawyer.client.from('templates').insert({ ...t, id: undefined, slug: 'forged-template' })));
 await check('admins can update templates', async () => expectOk(await manager.client.from('templates').update({ description: t.description }).eq('id', t.id)));
 const draft = { template_id: t.id, jurisdiction_id: jurisdiction, values: { party: 'Test party' }, content: 'Sample test draft' };
 const created = await lawyer.client.from('drafts').insert(draft).select('id').single(); expectOk(created);
 await check('owner can save and read a draft', () => Boolean(created.data.id));
 await check('other lawyer cannot read draft', async () => (await other.client.from('drafts').select('id').eq('id', created.data.id)).data.length === 0);
 await check('client cannot create drafts', async () => expectError(await client.client.from('drafts').insert(draft)));
 await check('cannot create another owner draft', async () => expectError(await lawyer.client.from('drafts').insert({ ...draft, user_id: other.id })));
 await check('cannot spoof jurisdiction', async () => expectError(await lawyer.client.from('drafts').insert({ ...draft, jurisdiction_id: await jurisdictionId('NG') })));
 await check('cannot forge checked summary', async () => expectError(await lawyer.client.from('case_summaries').insert({ jurisdiction_id: jurisdiction, title: 'Forged', summary: {}, source_note: 'test' })));
 const saved = await admin.from('case_summaries').insert({ user_id: lawyer.id, jurisdiction_id: jurisdiction, title: 'Checked fixture', summary: {}, source_note: 'test' }).select('id').single(); expectOk(saved);
 await check('owner reads own summaries', async () => (await lawyer.client.from('case_summaries').select('id').eq('id', saved.data.id)).data.length === 1);
 await check('other lawyer cannot read summary', async () => (await other.client.from('case_summaries').select('id').eq('id', saved.data.id)).data.length === 0);
 await check('other lawyer cannot delete summary', async () => { await other.client.from('case_summaries').delete().eq('id', saved.data.id); return (await lawyer.client.from('case_summaries').select('id').eq('id', saved.data.id)).data.length === 1; });
} finally { await cleanup(); }
summary('Phase H');
