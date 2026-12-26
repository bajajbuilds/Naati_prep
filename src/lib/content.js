// Dialogues and language packs load on demand, so the home page stays small.
import { langOf, isFull } from './langs.js';
import { usable, rng } from './mix.js';
const files = import.meta.glob('../content/lang/*.js');
export const loadPack = async (code) => { const f = files[`../content/lang/${code}.js`]; return f ? (await f()).default : null; };
/** Returns each dialogue with both sides of every segment: what is heard (source) and a good answer (model). */
export async function loadDialogues(code) {
  const [{ default: all }, pack] = await Promise.all([import('../content/dialogues.js'), loadPack(code)]), L = langOf(code), full = isFull(code), ids = usable(code).map((d) => d.id);
  return all.filter((d) => ids.includes(d.id)).map((d) => ({ ...d, items: d.segs.map((seg) => { const other = pack?.dialogues[d.id]?.[seg.n - 1] || null, en = seg.who === 'E'; return { key: `${d.id}.${seg.n}`, d, seg, source: en ? seg.en : other, model: en ? other : seg.en, src: en ? `/audio/en/${d.id}-${seg.n}.mp3` : L.audio ? `/audio/${code}/${d.id}-${seg.n}.mp3` : null }; }).filter((x) => full || x.seg.who === 'E') }));
}
export function drillItems(dialogues, kind, from, seed) {
  const rnd = rng(seed); return dialogues.flatMap((d) => d.items).filter((x) => x.seg.kinds.includes(kind) && (!from || x.seg.who === from)).map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((x) => x[1]);
}
