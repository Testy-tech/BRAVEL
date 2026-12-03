export default async function retentionJob() {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  const secret = process.env.CRON_SECRET;
  if (!base || !secret || secret.length < 16) throw new Error('Missing scheduled-job configuration.');
  const response = await fetch(new URL('/api/cron/retention', base), { method: 'POST', headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`Retention job failed (${response.status}).`);
}
export const config = { schedule: '30 4 1 * *' };
