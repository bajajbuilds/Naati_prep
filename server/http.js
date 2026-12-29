// What every function under /api shares.
import { createHash } from 'node:crypto';
export const hash = (s) => createHash('sha256').update(s).digest('hex');
export const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const fail = (error, status = 400) => json({ error }, status);
export const site = () => process.env.SITE_URL || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost'}`;
/** Only pages of this site may change anything. */
export function fromSite(req) {
  const origin = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try { return !!origin && new URL(origin).host === host; } catch { return false; }
}
/** A short code for the caller's connection, for limits. The address itself is not kept. */
export const caller = (req) => hash(`ip:${(req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim()}`).slice(0, 24);
