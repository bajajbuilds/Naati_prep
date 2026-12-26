// Everything is kept per person, so that several people can share one browser. 'guest' is somebody without a plan yet.
const ROOT = 'naati-prep:', KEY = 'attempts', SEEN = 'seen:', DONE = 'done';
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
export const erase = (id) => keysOf(id).forEach((k) => localStorage.removeItem(k));
/** What a guest did belongs to them once they make a plan. */
export const adoptGuest = (id) => keysOf('guest').forEach((k) => { try { localStorage.setItem(at(k.slice(at('', 'guest').length), id), localStorage.getItem(k)); localStorage.removeItem(k); } catch { /* ignore */ } });
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(at(k))) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(at(k), JSON.stringify(v)); } catch { /* storage full or blocked: practice still works */ } };

const listeners = new Set(); export const onAttempt = (f) => listeners.add(f);
export const attempts = () => read(KEY, []);
export const saveAttempt = (a) => { write(KEY, [{ ...a, date: new Date().toISOString() }, ...attempts()].slice(0, 200)); listeners.forEach((f) => f()); };
export const mergeAttempts = (more) => { if (!Array.isArray(more) || !more.length) return; const have = new Set(attempts().map((a) => a.date)); const add = more.filter((a) => a?.date && !have.has(a.date)); if (add.length) write(KEY, [...attempts(), ...add].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 200)); };
export const clearAttempts = () => { try { localStorage.removeItem(at(KEY)); } catch { /* ignore */ } };

// Dialogues already met in a language, most recent first. The random picker uses this to avoid repeats.
export const seenIds = (lang) => read(SEEN + lang, []);
export const markSeen = (lang, ids) => write(SEEN + lang, [...new Set([...ids, ...seenIds(lang)])]);
/** Challenge types with less than 80% of the meaning kept, weakest first. */
export function weakKinds(lang) {
  const agg = {}; attempts().filter((a) => a.lang === lang).slice(0, 15).forEach((a) => Object.entries(a.byKind || {}).forEach(([k, v]) => { const o = (agg[k] ||= { r: 0, t: 0 }); o.r += v.right; o.t += v.total; }));
  return Object.entries(agg).filter(([, v]) => v.r / v.t < 0.8).sort((a, b) => a[1].r / a[1].t - b[1].r / b[1].t).slice(0, 3).map(([k]) => k);
}
/** The language a guest chose. Somebody with a plan uses the language in their profile. */
export const guestLang = () => read('lang', null);
export const setGuestLang = (l) => write('lang', l);
export const readDone = () => read(DONE, null);
export const writeDone = (v) => write(DONE, v);
