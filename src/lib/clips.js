// Recordings of answers in a test that is not finished yet. They stay on this device, and go when the test is marked or thrown away.
let db;
const open = () => (db ||= new Promise((ok, no) => { const r = indexedDB.open('naati-prep-clips', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch((e) => { db = null; throw e; }));
const range = (uid) => IDBKeyRange.bound(`${uid}:`, `${uid}:\uffff`);
const run = async (mode, f) => { const s = (await open()).transaction('clips', mode).objectStore('clips'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
/** Without storage (some private windows) a test can still be paused. Only the recordings are lost when the page closes. */
export const keepClip = (uid, key, blob) => run('readwrite', (s) => s.put(blob, `${uid}:${key}`)).catch(() => {});
export const dropClips = (uid) => (typeof indexedDB === 'undefined' ? Promise.resolve() : run('readwrite', (s) => s.delete(range(uid))).catch(() => {}));
/** Returns { segment key: address of the recording }. */
export async function clipsOf(uid) {
  try { const [keys, blobs] = await Promise.all([run('readonly', (s) => s.getAllKeys(range(uid))), run('readonly', (s) => s.getAll(range(uid)))]); return Object.fromEntries(keys.map((k, i) => [k.slice(uid.length + 1), URL.createObjectURL(blobs[i])])); } catch { return {}; }
}
