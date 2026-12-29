// Flashcard reminders on this device. iPhones allow them only for a site that was added to the Home Screen.
import { cardPrefs, readPush, writePush } from './store.js';
import { today } from './today.js';

const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const works = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/** 'homescreen' (an iPhone that needs the app first), 'none', 'blocked', 'on' or 'off' */
export const pushState = () => (!works ? (apple && !installed() ? 'homescreen' : 'none') : Notification.permission === 'denied' ? 'blocked' : readPush() && Notification.permission === 'granted' ? 'on' : 'off');
export const pushTimes = () => ({ am: 480, pm: 1140, ...readPush() });
let info; export const pushInfo = () => (info ||= fetch('/api/push').then((r) => (r.ok ? r.json() : {})).catch(() => { info = null; return {}; }));
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function call(body) {
  const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.'); return j;
}
const details = (lang, t) => ({ action: 'on', lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, am: t.am, pm: t.pm, n: cardPrefs().n });

/** Call it inside a tap: browsers show their question only then. key: from pushInfo, loaded before the tap. */
export async function pushOn(key, lang, t) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications were not allowed, so reminders stay off.');
  const reg = await navigator.serviceWorker.ready, make = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  const sub = await make().catch(async (e) => { const old = await reg.pushManager.getSubscription(); if (!old) throw e; await old.unsubscribe(); return make(); });
  const body = details(lang, t), r = await call({ ...body, sub: sub.toJSON(), hello: true }); writePush({ am: t.am, pm: t.pm, sent: mark(body) }); return r.delivered;
}
export async function pushOff() {
  writePush(null); const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) return;
  await call({ action: 'off', sub: sub.toJSON() }).catch(() => {}); await sub.unsubscribe();
}
const mark = (body) => `${today()} ${JSON.stringify(body)}`;
/** Tells the server about a new language, time or time zone, and once a day that the app is still in use. */
export async function pushSync(lang, t = readPush()) {
  if (!lang || !t || pushState() !== 'on') return; const body = details(lang, t); if (t.sent === mark(body)) return;
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (!sub) { writePush(null); return; }
  await call({ ...body, sub: sub.toJSON() }); writePush({ am: t.am, pm: t.pm, sent: mark(body) });
}
