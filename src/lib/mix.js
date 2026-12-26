// Chooses dialogues and segments at random. The site and the plan email both use this, so it must not touch the browser.
import INDEX from '../content/index.js';
import { langOf, isFull } from './langs.js';

export const dialogue = (id) => INDEX.find((d) => d.id === +id);
/** Dialogues this language can use. A language without its own lines uses every dialogue, English lines only. */
export const usable = (lang) => (isFull(lang) ? INDEX.filter((d) => langOf(lang).pack.includes(d.id)) : INDEX);
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** "7-12" is a test with dialogues 7 and 12, "7" is one dialogue. Returns null if it does not exist. */
export function parseId(lang, raw) {
  if (!langOf(lang) || !/^\d{1,3}(-\d{1,3})?$/.test(String(raw))) return null;
  const ids = String(raw).split('-').map(Number), ok = usable(lang);
  return ids.every((i) => ok.some((d) => d.id === i)) && new Set(ids).size === ids.length ? ids : null;
}
/** Two dialogues on different topics. The ones met longest ago come first, then those with the person's weak challenge types. seen: ids, most recent first. */
export function pickTest(lang, { seen = [], weak = [], rnd = Math.random, avoid = [] } = {}) {
  const score = (d) => { const at = seen.indexOf(d.id); return (at < 0 ? 10 : (at / seen.length) * 5) + (d.kinds.filter((k) => weak.includes(k)).length ? 1.5 : 0) + rnd() * 5 - (avoid.includes(d.id) ? 6 : 0); };
  const list = usable(lang).map((d) => [score(d), d]).sort((a, b) => b[0] - a[0]).map((x) => x[1]), a = list[0], b = list.find((d) => d !== a && d.domain !== a.domain) || list[1];
  return `${a.id}-${b.id}`;
}
/** Tests in a row where no dialogue comes back before the others have been used. */
export function series(lang, n, rnd) { const seen = [], out = []; for (let i = 0; i < n; i++) { const id = pickTest(lang, { seen, rnd }); out.push(id); id.split('-').map(Number).forEach((x) => { if (seen.includes(x)) seen.splice(seen.indexOf(x), 1); seen.unshift(x); }); } return out; }
export { INDEX };
