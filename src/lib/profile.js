// The person's profile, kept in this browser and, if they gave an email address, on the server too.
import { useSyncExternalStore } from 'react';
import { adoptGuest, allWords, attempts, erase, guestLang, mergeAttempts, mergeWords, onAttempt, people, person, readDone, savePeople, setGuestLang, setPerson, writeDone } from './store.js';
import { newSeed } from './today.js';

export const DEFAULT_TARGET = 70;
export { people, person };
const subs = new Set(), tell = () => subs.forEach((f) => f());
const watch = (f) => { subs.add(f); return () => subs.delete(f); };
export const profile = () => people().find((x) => x.id === person())?.profile ?? null;
const newId = () => `p${newSeed().toString(36)}`;
/** Saves the current person's profile. A guest becomes a person. null removes the person and everything they saved in this browser. */
export function setProfile(p) {
  let id = person();
  if (!p) { erase(id); savePeople(people().filter((x) => x.id !== id)); setPerson(people()[0]?.id || 'guest'); return tell(); }
  if (id === 'guest') { id = newId(); adoptGuest(id); savePeople([...people(), { id, profile: p }]); setPerson(id); }
  else savePeople(people().map((x) => (x.id === id ? { id, profile: p } : x)));
  tell();
}
/** null starts with a clean page for somebody new. */
export function switchPerson(id) { if (!id) erase('guest'); setPerson(id || 'guest'); tell(); syncResults(); }
export const useProfile = () => useSyncExternalStore(watch, profile);
export const target = () => profile()?.target ?? DEFAULT_TARGET;
/** The language being practised, or null when nobody has chosen one yet. */
export const lang = () => profile()?.lang ?? guestLang();
export const useLang = () => useSyncExternalStore(watch, lang);
export function chooseLang(l) { const p = profile(); if (p) { setProfile({ ...p, lang: l }); if (p.token) api({ action: 'update', token: p.token, profile: { ...p, lang: l } }).catch(() => {}); } else { setGuestLang(l); tell(); } }

export const doneTasks = () => { const d = readDone(); return d && d.seed === profile()?.seed ? d.keys : {}; };
export const setDone = (keys) => writeDone({ seed: profile()?.seed, keys });

export async function api(body) {
  const r = await fetch('/api/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { status: r.status }); return j;
}
let st; export const apiStatus = () => (st ||= fetch('/api/account').then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : {})).catch(() => ({})));

let timer;
export function syncResults() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const id = person(), token = profile()?.token; if (!token) return;
    try { const r = await api({ action: 'results', token, results: attempts(), words: allWords() }); if (person() === id) { mergeAttempts(r.results); mergeWords(r.words); } } catch { /* try again next time */ }
  }, 1200);
}
onAttempt(syncResults);

// A personal link ends in #k=<token>. Take it out of the address bar at once, then load the account.
export function openPersonalLink() {
  const m = location.hash.match(/[#&]k=([A-Za-z0-9_-]{22,64})/); if (!m) { syncResults(); return; }
  history.replaceState(history.state, '', location.pathname + location.search + location.hash.replace(m[0], ''));
  signIn(m[1]);
}
export let linkState = null;
export async function signIn(token) {
  linkState = 'loading'; tell();
  try {
    const r = await api({ action: 'get', token }), p = { ...r.profile, token };
    // the same account, or the plan that was just made in this browser and is now confirmed by its link; otherwise somebody new
    const mine = people().find((x) => x.profile.token === token) || people().find((x) => !x.profile.token && x.profile.seed === p.seed && x.profile.email === p.email);
    if (mine) { savePeople(people().map((x) => (x === mine ? { id: mine.id, profile: p } : x))); setPerson(mine.id); }
    else { const id = newId(); savePeople([...people(), { id, profile: p }]); setPerson(id); }
    linkState = null; mergeAttempts(r.results); mergeWords(r.words); tell(); syncResults();
  } catch (e) { linkState = e.status === 404 ? 'gone' : 'error'; tell(); }
}
export const useLinkState = () => useSyncExternalStore(watch, () => linkState);
