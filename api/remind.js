// Vercel calls this every 15 minutes (see "schedules" in vercel.json). It sends the flashcard reminders that are due.
// Anybody may call it: each reminder goes out once a day at most, and only at the time its owner chose.
import { dueSlot, LAST, localTime, message, send, SENT, SUBS } from '../server/cards.js';
import { json } from '../server/http.js';
import { hasStore, redis } from '../server/redis.js';

const DAY = 864e5, QUIET = 21, FORGET = 90;
const table = (x) => { const o = {}; if (Array.isArray(x)) for (let i = 0; i < x.length; i += 2) o[x[i]] = JSON.parse(x[i + 1]); else Object.entries(x || {}).forEach(([k, v]) => { o[k] = typeof v === 'string' ? JSON.parse(v) : v; }); return o; };

export async function GET() {
  if (!hasStore()) return json({ ok: false }, 503);
  try {
    const [free] = await redis(['SET', 'naati:push:lock', '1', 'NX', 'EX', 55]); if (!free) return json({ ok: true });
    const now = new Date(), [a, b] = await redis(['HGETALL', SUBS], ['HGETALL', SENT]), subs = table(a), sent = table(b), gone = [], count = { ok: 0, failed: 0, gone: 0 };
    const due = Object.entries(subs).flatMap(([id, rec]) => { const idle = (now - rec.seen) / DAY; if (idle > FORGET) gone.push(id); const slot = idle < QUIET && dueSlot(rec, sent[id], now); return slot ? [{ id, rec, slot }] : []; });
    for (let i = 0; i < due.length; i += 50) {
      const part = due.slice(i, i + 50);
      // written down first, so that a run that breaks off can never send the same reminder twice
      await redis(['HSET', SENT, ...part.flatMap(({ id, rec, slot }) => [id, JSON.stringify({ ...sent[id], [slot]: localTime(rec.tz, now).date })])]);
      (await Promise.all(part.map(({ rec, slot }) => send(rec, message(rec, slot, now))))).forEach((r, k) => { count[r]++; if (r === 'gone') gone.push(part[k].id); });
    }
    await redis(['SET', LAST, now.toISOString()], ...(gone.length ? [['HDEL', SUBS, ...gone], ['HDEL', SENT, ...gone]] : []));
    if (due.length) console.log('reminders:', JSON.stringify(count)); return json({ ok: true });
  } catch (e) { console.error('reminder error:', e.message); return json({ ok: false }, 500); }
}
