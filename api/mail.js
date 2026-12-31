// Sends an email for Rajat's other app, Bolo Ji, which has no email settings of its own.
// Bolo Ji puts the whole email into the shared database under a random ticket and then sends only that ticket here.
// Only an app that can write to the database can make a ticket. A ticket works once, and for one minute.
import { deliver, hasMail, mailWorks } from '../server/email.js';
import { fail, hash, json } from '../server/http.js';
import { hasStore, overLimit, redis } from '../server/redis.js';
export async function POST(req) {
  if (!hasStore() || !hasMail()) return fail('off', 503);
  const raw = await req.text(); if (raw.length > 200) return fail('ticket');
  let ticket; try { ticket = JSON.parse(raw).ticket; } catch { return fail('ticket'); } if (typeof ticket !== 'string' || !/^[\w-]{32}$/.test(ticket)) return fail('ticket');
  try {
    const [text] = await redis(['GETDEL', `bolo:out:${hash(ticket)}`]); if (!text) return fail('ticket', 404);
    const m = typeof text === 'string' ? JSON.parse(text) : text;
    if (m.check) return (await mailWorks()) ? json({ ok: true }) : fail('mail', 502);
    if (await overLimit('mail:bolo', 200, 86400)) return fail('busy', 429);
    await deliver({ name: m.name, to: m.to, subject: m.subject, text: m.text, html: m.html }); return json({ ok: true });
  } catch (e) { console.error('mail for Bolo Ji failed:', e.code || '', e.responseCode || '', e.message); return fail('mail', 502); }
}
