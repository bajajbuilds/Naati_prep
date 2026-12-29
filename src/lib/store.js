import { useSyncExternalStore } from 'react';
import { dropClips } from './clips.js';
// Everything is kept per person, so that several people can share one browser. 'guest' is somebody without a plan yet.
const ROOT = 'naati-prep:', KEY = 'attempts', OPEN = 'open', SEEN = 'seen:', DONE = 'done';
const raw = (k) => { try { return JSON.parse(localStorage.getItem(ROOT + k)); } catch { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(ROOT + k) : localStorage.setItem(ROOT + k, JSON.stringify(v)); } catch { /* storage full or blocked: practice still works */ } };
let list = raw('people') || [], who = raw('who') || 'guest';
if (who !== 'guest' && !list.some((x) => x.id === who)) who = 'guest';
const at = (k, id = who) => `${ROOT}${id}:${k}`;
const keysOf = (id) => { try { return Object.keys(localStorage).filter((k) => k.startsWith(at('', id))); } catch { return []; } };
export const people = () => list;
export const person = () => who;
export const setPerson = (id) => { who = id; put('who', id); };
export const savePeople = (l) => { list = l; put('people', l); };
export const erase = (id) => { try { JSON.parse(localStorage.getItem(at(OPEN, id)) || '[]').forEach((o) => dropClips(o.uid)); } catch { /* nothing saved */ } keysOf(id).forEach((k) => localStorage.removeItem(k)); };
/** What a guest did belongs to them once they make a plan. */
export const adoptGuest = (id) => keysOf('guest').forEach((k) => { try { localStorage.setItem(at(k.slice(at('', 'guest').length), id), localStorage.getItem(k)); localStorage.removeItem(k); } catch { /* ignore */ } });
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(at(k))) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(at(k), JSON.stringify(v)); } catch { /* storage full or blocked: practice still works */ } };

const listeners = new Set(); export const onAttempt = (f) => listeners.add(f);
// Pages that show results draw again when the results or the unfinished tests change.
const views = new Set(); let version = 0; const changed = () => { version++; views.forEach((f) => f()); };
export const useSaved = () => useSyncExternalStore((f) => { views.add(f); return () => views.delete(f); }, () => version);
const MAX = 400, newest = (l) => l.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, MAX);
export const attempts = () => read(KEY, []);
const store = (l) => { write(KEY, newest(l)); changed(); listeners.forEach((f) => f()); };
/** Saves a result, or changes the one with the same date. The date is its key. */
export const saveAttempt = (a) => { const old = attempts(), was = old.find((x) => x.date === a.date); store([{ ...was, ...a, ...(was && { edited: new Date().toISOString() }) }, ...old.filter((x) => x !== was)]); };
export const saveNote = (date, note) => { if (attempts().some((a) => a.date === date && (a.note || '') !== note)) saveAttempt({ date, note }); };
/** Results from the account. When a result was changed on two devices, the latest change wins. */
export const mergeAttempts = (more) => {
  if (!Array.isArray(more) || !more.length) return; const all = new Map(attempts().map((a) => [a.date, a])); let any = false;
  more.forEach((a) => { const was = all.get(a?.date); if (a?.date && (!was || (a.edited || '') > (was.edited || ''))) { all.set(a.date, { ...was, ...a }); any = true; } });
  if (any) { write(KEY, newest([...all.values()])); changed(); }
};
export const clearAttempts = () => { try { localStorage.removeItem(at(KEY)); } catch { /* ignore */ } changed(); };

// Tests that were started and are not marked yet, latest first. key: the address of the test. A test is saved after every segment, so closing the page loses nothing.
export const openTests = () => read(OPEN, []);
export const openTest = (key) => openTests().find((o) => o.key === key) || null;
const setOpen = (l) => { const kept = l.slice(0, 6); openTests().filter((o) => !kept.some((x) => x.uid === o.uid)).forEach((o) => dropClips(o.uid)); write(OPEN, kept); changed(); };
export const saveOpen = (o) => setOpen([{ ...o, at: new Date().toISOString() }, ...openTests().filter((x) => x.key !== o.key)]);
export const dropOpen = (key) => { if (openTest(key)) setOpen(openTests().filter((x) => x.key !== key)); };

// Dialogues already met in a language, most recent first. The random picker uses this to avoid repeats.
export const seenIds = (lang) => read(SEEN + lang, []);
export const markSeen = (lang, ids) => write(SEEN + lang, [...new Set([...ids, ...seenIds(lang)])]);
/** Challenge types with less than 80% of the meaning kept, weakest first. */
export function weakKinds(lang) {
  const agg = {}; attempts().filter((a) => a.lang === lang && a.byKind).slice(0, 15).forEach((a) => Object.entries(a.byKind || {}).forEach(([k, v]) => { const o = (agg[k] ||= { r: 0, t: 0 }); o.r += v.right; o.t += v.total; }));
  return Object.entries(agg).filter(([, v]) => v.r / v.t < 0.8).sort((a, b) => a[1].r / a[1].t - b[1].r / b[1].t).slice(0, 3).map(([k]) => k);
}
// Vocabulary, for each language: { "health.3": { b: how many times in a row it was known, t: when, o: the person's own word, ot: when } }.
const WORDS = 'words:';
export const readWords = (lang) => read(WORDS + lang, {});
export const saveWord = (lang, key, v) => { const all = readWords(lang); write(WORDS + lang, { ...all, [key]: { ...all[key], ...v } }); changed(); listeners.forEach((f) => f()); };
export const allWords = () => Object.fromEntries(keysOf(who).map((k) => k.slice(at('', who).length)).filter((k) => k.startsWith(WORDS)).map((k) => [k.slice(WORDS.length), read(k, {})]));
/** Words from the account. The latest answer and the latest own word win, each by its own time. */
export const mergeWords = (more) => {
  let any = false;
  Object.entries(more || {}).forEach(([lang, list]) => { const mine = readWords(lang), out = { ...mine }; let here = false; Object.entries(list).forEach(([k, v]) => { const was = mine[k] || {}, n = { ...was }; if ((v.t || 0) > (was.t || 0)) { n.b = v.b; n.t = v.t; } if ((v.ot || 0) > (was.ot || 0)) { n.o = v.o; n.ot = v.ot; } if (n.t !== was.t || n.ot !== was.ot) { out[k] = n; here = true; } }); if (here) { write(WORDS + lang, out); any = true; } });
  if (any) changed();
};
/** The language a guest chose. Somebody with a plan uses the language in their profile. */
export const guestLang = () => read('lang', null);
export const setGuestLang = (l) => write('lang', l);
export const readDone = () => read(DONE, null);
export const writeDone = (v) => write(DONE, v);
// Flashcards: the choices for a set, and the set that is not finished yet, so that closing the app loses nothing.
export const CARD_SIZES = [10, 20, 30];
export const cardPrefs = () => ({ n: 20, first: 'en', ...read('cardprefs', {}) });
export const saveCardPrefs = (v) => { write('cardprefs', { ...cardPrefs(), ...v }); changed(); };
export const openSets = () => read('cardsets', []);
export const saveSet = (s) => { write('cardsets', [s, ...openSets().filter((x) => !(x.lang === s.lang && x.slot === s.slot))].slice(0, 6)); changed(); };
export const dropSet = (lang, slot) => { write('cardsets', openSets().filter((x) => !(x.lang === lang && x.slot === slot))); changed(); };
// Reminders belong to the device, not to a person.
export const readPush = () => raw('push');
export const writePush = (v) => put('push', v);
