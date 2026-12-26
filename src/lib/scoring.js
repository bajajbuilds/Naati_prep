// NAATI: 45 marks for each dialogue, marks taken off for errors. Pass: 63 of 90 in total and at least 29 in each dialogue.
// NAATI does not publish how much each error costs. The amounts below are this site's own estimate.
export const FULL = 45, PASS = 63, EACH = 29;
export const COST = { lost: 1.5, part: 0.5, added: 1.5, indirect: 1, language: 0.5, fixes: 0.5, late: 0.5, pause: 0.5, repeat: 1.5 };
export const FLAGS = { added: 'I added or changed something', indirect: 'I said "he says" or "she says"', language: 'Grammar or word choice was wrong', fixes: 'I corrected myself more than once' };
const CAP = 6;
export function segmentLoss(m, auto = {}) {
  let n = 0; Object.values(m?.units || {}).forEach((u) => { n += u === 'lost' ? COST.lost : u === 'part' ? COST.part : 0; });
  Object.keys(FLAGS).forEach((k) => { if (m?.[k]) n += COST[k]; }); if (auto.late) n += COST.late; if (auto.pause) n += COST.pause; return Math.min(CAP, n);
}
export const isMarked = (seg, m) => !!m && seg.units.every((_, i) => m.units?.[i]);
/** entries: [{ seg, mark, auto, repeats }] for one dialogue. The first repeat in a dialogue is free. half: only the English lines were used, so losses are scaled up. */
export function dialogueScore(entries, { allUnits } = {}) {
  const loss = entries.reduce((n, e) => n + segmentLoss(e.mark, e.auto), 0), reps = entries.reduce((n, e) => n + (e.repeats || 0), 0);
  const scale = allUnits ? allUnits / Math.max(1, entries.reduce((n, e) => n + e.seg.units.length, 0)) : 1;
  return Math.max(0, Math.round(FULL - loss * scale - Math.max(0, reps - 1) * COST.repeat));
}
export const verdict = (scores) => { const total = scores.reduce((a, b) => a + b, 0); return { total, pass: scores.length === 2 && total >= PASS && scores.every((s) => s >= EACH), low: scores.some((s) => s < EACH) }; };
