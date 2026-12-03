// Generate dashboard-ready Supabase Auth templates; does not send email or change settings.
import { mkdirSync, writeFileSync } from 'node:fs';
import { siteConfig } from '../../src/config/site.ts';
const output=process.argv[2] || '/private/tmp/bravel-auth-emails';
mkdirSync(output,{recursive:true});
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
for(const [file,title,copy,action,link] of [
 ['confirm-signup','Confirm your email','Confirm your email address to finish setting up your account.','Confirm email','{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=email&amp;next=/onboarding'],
 ['reset-password','Reset your password','Use this link to choose a new password. If you did not request this, you can ignore this email.','Reset password','{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=recovery&amp;next=/update-password'],
]) {
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;background:#f6f5f1;color:#151515;font-family:Arial,Helvetica,sans-serif"><table role="presentation" style="width:100%;max-width:560px;margin:0 auto;padding:32px 24px"><tr><td><p style="font:12px monospace;letter-spacing:2px">${escape(siteConfig.name)}</p><h1 style="font-size:30px;font-weight:500">${title}</h1><p style="line-height:1.6">${copy}</p><p style="margin:32px 0"><a href="${link}" style="display:inline-block;background:#2a35ff;color:#fff;padding:16px 24px;text-decoration:none">${action}</a></p><p style="font-size:12px;line-height:1.6">This link is personal to you. Do not forward it. If it has expired, request a new link from the website.</p></td></tr></table></body></html>`;
 writeFileSync(`${output}/${file}.html`,html);
 console.log(`Wrote ${output}/${file}.html`);
}
