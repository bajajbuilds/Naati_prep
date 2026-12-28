// Accounts without passwords. The key is a random token that is sent by email. Only a hash of it is stored.
import { createHash, randomBytes } from 'node:crypto';
import { hasStore, overLimit, redis } from '../server/redis.js';
import { hasMail, sendPlan } from '../server/email.js';
import { KINDS } from '../src/content/kinds.js';
import { langOf } from '../src/lib/langs.js';
import WORDS from '../src/content/words.js';

const DAY = 86400, NEW = 7 * DAY, KEEP = 400 * DAY, MAX = 400;
const hash = (s) => createHash('sha256').update(s).digest('hex');
const json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (error, status = 400) => json({ error }, status);
const isDate = (s) => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const mark = (x) => Number.isInteger(x) && x >= 0 && x <= 45;

/** Returns a clean profile, or a message that says what is wrong. */
export function cleanProfile(p) {
  if (!p || typeof p !== 'object') return 'Please fill in the form.';
  // letters, spaces, hyphens and apostrophes only: the name goes into an email, so it must not be able to carry a link or a message
  const name = String(p.name || '').normalize('NFC').replace(/[^\p{L}\p{M}' ’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!name) return 'Please enter your name.';
  if (!isDate(p.start) || Math.abs(Date.parse(p.start) - Date.now()) > 60 * DAY * 1000) return 'The start date is not valid.';
  if (p.exam != null && !isDate(p.exam)) return 'The test date is not valid.';
  if (!langOf(p.lang)) return 'Please choose your language.';
  if (![63, 70, 80].includes(p.target)) return 'Please choose a target.';
  if (p.prev != null && !(Array.isArray(p.prev) && p.prev.length === 2 && p.prev.every(mark))) return 'Please check your previous marks. Each dialogue is marked out of 45.';
  return { name, lang: p.lang, start: p.start, exam: p.exam ?? null, target: p.target, prev: p.prev ?? null, weak: p.weak === 'E' || p.weak === 'L' ? p.weak : null, seed: (Number(p.seed) >>> 0) || 1 };
}
const isEmail = (s) => typeof s === 'string' && s.length <= 120 && /^[^\s@<>,;:"()[\]\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(s);

function cleanResults(list) {
  if (!Array.isArray(list)) return [];
  const num = (x, max) => (typeof x === 'number' && x >= 0 && x <= max ? x : undefined);
  return list.slice(0, MAX).filter((a) => a && langOf(a.lang) && /^(\d{1,3}(-\d{1,3})?|(drill|words)-[a-z]{2,12})$/.test(String(a.id)) && typeof a.date === 'string' && !Number.isNaN(Date.parse(a.date))).map((a) => ({
    lang: a.lang, id: a.id, mode: a.mode === 'exam' ? 'exam' : 'practice', half: a.half === true || undefined, scores: Array.isArray(a.scores) && a.scores.length <= 2 && a.scores.every(mark) ? a.scores : null, right: num(a.right, 500), total: num(a.total, 500), minutes: num(a.minutes, 1000), date: new Date(a.date).toISOString(), pauses: num(a.pauses, 500), note: typeof a.note === 'string' ? a.note.slice(0, 1000) : undefined, edited: typeof a.edited === 'string' && !Number.isNaN(Date.parse(a.edited)) ? new Date(a.edited).toISOString() : undefined,
    byKind: a.byKind && typeof a.byKind === 'object' ? Object.fromEntries(Object.entries(a.byKind).filter(([k, v]) => KINDS[k] && v && num(v.right, 500) != null && num(v.total, 500) != null).map(([k, v]) => [k, { right: v.right, total: v.total }])) : undefined
  }));
}

/** What the person knows, for each language: { "health.3": { b, t, o, ot } }. See src/lib/store.js. */
function cleanWords(w) {
  const out = {}, now = Date.now() + 6e5, time = (x) => Number.isInteger(x) && x > 0 && x <= now;
  if (w && typeof w === 'object') for (const [l, list] of Object.entries(w)) {
    if (!langOf(l) || !list || typeof list !== 'object') continue; out[l] = {};
    for (const [k, v] of Object.entries(list)) { const [topic, i] = k.split('.'); if (!v || !Object.hasOwn(WORDS, topic) || !/^\d{1,2}$/.test(i) || !WORDS[topic][+i]) continue; const x = {}; if (time(v.t) && Number.isInteger(v.b) && v.b >= 0 && v.b <= 5) { x.b = v.b; x.t = v.t; } if (time(v.ot) && typeof v.o === 'string') { x.o = v.o.slice(0, 80); x.ot = v.ot; } if (x.t || x.ot) out[l][`${topic}.${+i}`] = x; }
  }
  return out;
}
/** The latest answer and the latest own word win, each by its own time. */
function joinWords(old = {}, more) {
  const out = { ...old };
  for (const [l, list] of Object.entries(more)) { out[l] = { ...out[l] }; for (const [k, v] of Object.entries(list)) { const w = { ...out[l][k] }; if ((v.t || 0) > (w.t || 0)) { w.b = v.b; w.t = v.t; } if ((v.ot || 0) > (w.ot || 0)) { w.o = v.o; w.ot = v.ot; } out[l][k] = w; } }
  return out;
}

async function mayEmail(ip, email) {
  if (await overLimit(`mail:to:${hash(email)}`, 4, DAY)) return 'That address has had several emails today. Please try again tomorrow.';
  if (await overLimit(`mail:ip:${ip}`, 10, DAY)) return 'Too many emails from this connection today. Please try again tomorrow.';
  if (await overLimit('mail:all', 200, DAY)) return 'The site has reached its limit of emails for today. Please try again tomorrow.';
  return null;
}
async function mail(p, email, token) { try { await sendPlan(p, email, token); return true; } catch (e) { console.error('email failed:', e.code || '', e.responseCode || '', e.message); return false; } }

export async function GET() { return json({ accounts: hasStore(), email: hasStore() && hasMail() }); }

export async function POST(req) {
  if (!hasStore()) return fail('Accounts are not switched on yet.', 503);
  const origin = req.headers.get('origin'), host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let same = false; try { same = !!origin && new URL(origin).host === host; } catch { /* not a web address */ }
  if (!same) return fail('This request did not come from the site.', 403);
  const raw = await req.text(); if (raw.length > 900000) return fail('Too much data.', 413);
  let b; try { b = JSON.parse(raw); } catch { return fail('The request could not be read.'); }
  const ip = hash(`ip:${(req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim()}`).slice(0, 24);
  try {
    if (await overLimit(`any:${ip}`, 300, 3600)) return fail('Too many requests. Please wait an hour.', 429);
    if (b.action === 'create') {
      const p = cleanProfile(b.profile); if (typeof p === 'string') return fail(p);
      if (!hasMail()) return fail('Emails are not switched on yet.', 503);
      const email = String(b.email || '').trim().toLowerCase(); if (!isEmail(email)) return fail('Please check the email address.');
      const no = await mayEmail(ip, email); if (no) return fail(no, 429);
      // The token goes only to the inbox, never back to the browser. So nobody can open an account for an address that is not theirs.
      const token = randomBytes(24).toString('base64url'), k = `naati:account:${hash(token)}`;
      await redis(['SET', k, JSON.stringify({ profile: p, email, results: [], made: new Date().toISOString() }), 'EX', NEW]);
      if (!(await mail(p, email, token))) { await redis(['DEL', k]); return fail('The email could not be sent. Please check the address, or try again later.', 502); }
      return json({ ok: true });
    }
    if (typeof b.token !== 'string' || !/^[A-Za-z0-9_-]{22,64}$/.test(b.token)) return fail('This link is not valid.', 404);
    const k = `naati:account:${hash(b.token)}`, [text] = await redis(['GET', k]);
    if (!text) return fail('This link has expired, or the account was deleted.', 404);
    const acc = JSON.parse(text), save = () => redis(['SET', k, JSON.stringify(acc), 'EX', KEEP]);
    if (b.action === 'get') { await redis(['EXPIRE', k, KEEP]); return json({ profile: { ...acc.profile, email: acc.email }, results: acc.results, words: acc.words || {} }); }
    if (b.action === 'update') {
      const p = cleanProfile(b.profile); if (typeof p === 'string') return fail(p);
      acc.profile = p; await save(); let emailed = false, note = null;
      if (b.send && hasMail()) { note = await mayEmail(ip, acc.email); if (!note) emailed = await mail(p, acc.email, b.token); }
      return json({ profile: { ...p, email: acc.email }, emailed, note });
    }
    if (b.action === 'results') {
      // the date is the key. When a result was changed on two devices, the latest change wins
      const all = new Map((b.replace === true ? [] : acc.results).map((a) => [a.date, a]));
      cleanResults(b.results).forEach((a) => { const was = all.get(a.date); if (!was || (a.edited || '') >= (was.edited || '')) all.set(a.date, a); });
      acc.results = [...all.values()].sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, MAX); acc.words = joinWords(acc.words, cleanWords(b.words)); await save(); return json({ results: acc.results, words: acc.words });
    }
    if (b.action === 'delete') { await redis(['DEL', k]); return json({ ok: true }); }
    return fail('Unknown request.');
  } catch (e) { console.error('account error:', e.message); return fail('Something went wrong on our side. Please try again in a minute.', 500); }
}
