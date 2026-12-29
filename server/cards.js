// The reminders for the flashcards: who gets one now, what it says, and sending it.
// Subscriptions are in the hash "naati:push", and the day of each one's last reminder is in "naati:push:sent".
import { readFileSync } from 'node:fs';
import * as push from 'web-push';
import WORDS from '../src/content/words.js';
import { site } from './http.js';
import { redis } from './redis.js';

export const SUBS = 'naati:push', SENT = 'naati:push:sent', LAST = 'naati:push:last', SLOTS = { am: 'morning', pm: 'evening' };
const WINDOW = 180, TERMS = Object.entries(WORDS).flatMap(([topic, list]) => list.map(([en, meaning], i) => ({ key: `${topic}.${i}`, topic, i, en, meaning })));

// The keys that sign every message. They are made once and stay in the database, because a new pair would switch off everybody's reminders.
let keys;
export async function vapid() {
  if (keys) return keys;
  await redis(['SET', 'naati:push:keys', JSON.stringify(push.generateVAPIDKeys()), 'NX']);
  const [saved] = await redis(['GET', 'naati:push:keys']); return (keys = JSON.parse(saved));
}

/** The date and the minute of the day where the person is. */
export function localTime(tz, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(now).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, mins: +p.hour * 60 + +p.minute };
}
/** The set that is due now, or null. A run that was missed is made up for within three hours. */
export function dueSlot(rec, sent = {}, now = new Date()) {
  const { date, mins } = localTime(rec.tz, now);
  return Object.keys(SLOTS).filter((s) => rec[s] != null && mins >= rec[s] && mins - rec[s] < WINDOW && sent[s] !== date).pop() || null;
}
const translations = (lang) => { try { return readFileSync(new URL(`../src/content/words/${lang}.js`, import.meta.url), 'utf8').split('`')[1].trim().split('\n').map((l) => l.split('|')); } catch { return null; } };
/** One word goes on the lock screen, and it is the first card when the set opens. Every word gets its turn before one comes back. */
export function message(rec, slot, now = new Date()) {
  const day = Math.floor(Date.parse(localTime(rec.tz, now).date) / 864e5), t = TERMS[((day * 2 + (slot === 'pm' ? 1 : 0)) * 97) % TERMS.length];
  const tr = translations(rec.lang)?.[Object.keys(WORDS).indexOf(t.topic)]?.[t.i];
  return { title: `Your ${rec.n} ${SLOTS[slot]} cards are ready`, body: `${t.en}: ${tr || t.meaning}\nTap to start.`, navigate: `${site()}/cards/${slot}?w=${t.key}` };
}
/** Sends one message. iPhones with iOS 18.4 or later show this form by themselves. Everywhere else sw.js shows it. */
export async function send(rec, note) {
  const { publicKey, privateKey } = await vapid();
  try {
    await push.sendNotification(rec.sub, JSON.stringify({ web_push: 8030, notification: { ...note, lang: 'en-AU', app_badge: '1' } }), { vapidDetails: { subject: site(), publicKey, privateKey }, TTL: 3 * 3600, urgency: 'high', topic: 'cards', timeout: 8000 });
    return 'ok';
  } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) return 'gone'; console.error('reminder failed:', e.statusCode || e.code || e.message, String(e.body || '').slice(0, 120)); return 'failed'; }
}
