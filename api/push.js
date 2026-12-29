// Switches the flashcard reminders of one device on and off. No name or email address is needed: a device is known by its own push address.
import { LANGS } from '../src/lib/langs.js';
import { LAST, localTime, message, send, SENT, SLOTS, SUBS, vapid } from '../server/cards.js';
import { caller, fail, fromSite, hash, json } from '../server/http.js';
import { hasStore, overLimit, redis } from '../server/redis.js';

// the push services of Apple, Google, Mozilla and Microsoft. The server must not call any other address that a visitor sends
const HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
const MAX = 5000;
function cleanSub(s) {
  try {
    const u = new URL(s.endpoint), test = process.env.PUSH_TEST_HOST; // the second is only for tests on this computer
    if (u.protocol !== 'https:' || s.endpoint.length > 1000 || !(HOSTS.some((h) => h.test(u.hostname)) && !u.port || (test && u.host === test))) return null;
    return /^[\w-]{80,100}={0,2}$/.test(s.keys.p256dh) && /^[\w-]{20,30}={0,2}$/.test(s.keys.auth) ? { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } } : null;
  } catch { return null; }
}
const time = (x) => (Number.isInteger(x) && x >= 0 && x < 1440 ? x : null);
const zone = (tz) => { try { localTime(tz); return typeof tz === 'string' && tz.length < 60; } catch { return false; } };

export async function GET() {
  if (!hasStore()) return json({ on: false });
  try { const { publicKey } = await vapid(), [ran] = await redis(['GET', LAST]); return json({ on: true, key: publicKey, ran }); } catch (e) { console.error('push error:', e.message); return json({ on: false }); }
}
export async function POST(req) {
  if (!hasStore()) return fail('Reminders are not switched on yet.', 503);
  if (!fromSite(req)) return fail('This request did not come from the site.', 403);
  const raw = await req.text(); if (raw.length > 5000) return fail('Too much data.', 413);
  let b; try { b = JSON.parse(raw); } catch { return fail('The request could not be read.'); }
  try {
    if (await overLimit(`push:${caller(req)}`, 60, 3600)) return fail('Too many requests. Please wait an hour.', 429);
    const sub = cleanSub(b?.sub); if (!sub) return fail('This browser cannot get reminders from us.');
    const id = hash(sub.endpoint).slice(0, 32);
    if (b.action === 'off') { await redis(['HDEL', SUBS, id], ['HDEL', SENT, id]); return json({ ok: true }); }
    if (b.action !== 'on') return fail('Unknown request.');
    if (!LANGS.some((l) => l.code === b.lang)) return fail('Please choose your language.');
    if (!zone(b.tz)) return fail('The time zone is not valid.');
    const rec = { sub, lang: b.lang, tz: b.tz, am: time(b.am), pm: time(b.pm), n: [10, 20, 30].includes(b.n) ? b.n : 20, seen: Date.now() };
    if (rec.am == null && rec.pm == null) return fail('Please choose at least one time.');
    const [there, count] = await redis(['HEXISTS', SUBS, id], ['HLEN', SUBS]); if (!there && count >= MAX) return fail('Reminders are full at the moment. Please try again later.', 503);
    // a time that has passed today starts tomorrow
    const { date, mins } = localTime(rec.tz), sent = Object.fromEntries(Object.keys(SLOTS).filter((s) => rec[s] != null && rec[s] <= mins).map((s) => [s, date]));
    await redis(['HSET', SUBS, id, JSON.stringify(rec)], ['HSET', SENT, id, JSON.stringify(sent)]);
    if (!b.hello) return json({ ok: true });
    const slot = mins < 900 ? 'am' : 'pm', result = await send(rec, { ...message(rec, slot), title: 'Your flashcards are on' });
    if (result === 'gone') await redis(['HDEL', SUBS, id], ['HDEL', SENT, id]);
    return json({ ok: true, delivered: result === 'ok' });
  } catch (e) { console.error('push error:', e.message); return fail('Something went wrong on our side. Please try again in a minute.', 500); }
}
