// Turns saved results into the sentences and the chart data on the home page and the progress page.
import { DOMAINS, KINDS } from '../content/kinds.js';
import { dialogue } from './mix.js';
import { addDays, daysBetween, niceDate } from './plan.js';
import { verdict } from './scoring.js';
import { dayOf } from './today.js';

export const typeOf = (a) => (a.id.startsWith('drill-') ? 'drill' : a.id.startsWith('words-') ? 'words' : a.id.startsWith('cards-') ? 'cards' : a.scores?.length === 2 ? 'test' : 'one');
export const TYPES = { test: { name: 'Full tests', max: 90, unit: 'of 90', ticks: [0, 30, 60, 90] }, one: { name: 'Single dialogues', max: 45, unit: 'of 45', ticks: [0, 15, 30, 45] }, drill: { name: 'Drills', max: 100, unit: '% of the meaning kept', ticks: [0, 25, 50, 75, 100] }, words: { name: 'Word quizzes', max: 100, unit: '% correct', ticks: [0, 25, 50, 75, 100] }, cards: { name: 'Flashcards', max: 100, unit: '% known', ticks: [0, 25, 50, 75, 100] } };
export const valueOf = (a) => (a.scores?.length ? verdict(a.scores).total : Math.round((a.right / Math.max(1, a.total)) * 100));
export const resultText = (a) => (!a.scores?.length ? `${valueOf(a)}%` : `${valueOf(a)}/${TYPES[typeOf(a)].max}`);
export const nameOf = (a) => (a.id.startsWith('drill-') ? `Drill: ${KINDS[a.id.slice(6)]?.toLowerCase()}` : a.id.startsWith('words-') ? `Word quiz: ${DOMAINS[a.id.slice(6)]?.toLowerCase() || 'all topics'}` : a.id.startsWith('cards-') ? `Flashcards: ${{ am: 'morning', pm: 'evening', more: 'extra cards', lines: 'dialogue lines', tips: 'test tips' }[a.id.slice(6)] || DOMAINS[a.id.slice(6)]?.toLowerCase()}` : a.id.split('-').map((i) => dialogue(i)?.title || i).join('; '));
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

/** values: oldest first. Compares the latest results with the ones just before them. */
export function trend(values, max) {
  const n = values.length; if (n < 2) return null;
  const k = n < 4 ? 1 : Math.min(3, Math.floor(n / 2)), now = Math.round(mean(values.slice(-k))), before = Math.round(mean(values.slice(-2 * k, -k))), diff = now - before;
  return { now, before, diff, k, dir: Math.abs(diff) < max * 0.025 ? 'same' : diff > 0 ? 'up' : 'down' };
}
export function trendText(values, type) {
  const { max } = TYPES[type], t = trend(values, max), what = { test: 'full test', one: 'dialogue', drill: 'drill', words: 'word quiz', cards: 'card set' }[type], pc = max === 100, u = pc ? '%' : '', many = type === 'words' ? 'word quizzes' : `${what}s`;
  if (!t) return values.length ? `Do one more ${what} to see whether your results are going up.` : '';
  const pts = pc ? plural(Math.abs(t.diff), 'percentage point') : plural(Math.abs(t.diff), 'mark'), a = t.k === 1 ? `Your latest ${what} was ${t.now}${u}` : `Your last ${t.k} ${many} average ${t.now}${u}`, b = t.k === 1 ? 'the one before' : `the ${t.k} before`;
  return t.dir === 'same' ? `Your results are steady. ${a}, about the same as ${b}.` : `Your results are going ${t.dir}. ${a}, ${pts} ${t.dir === 'up' ? 'more' : 'less'} than ${b}.`;
}
const sum = (l) => ({ n: l.length, minutes: l.reduce((n, a) => n + (a.minutes || 0), 0), days: new Set(l.map((a) => dayOf(a.date))).size });
export const byDay = (list, now, n = 14) => Array.from({ length: n }, (_, i) => { const d = addDays(now, i - n + 1); return { key: d, label: niceDate(d), short: niceDate(d, { day: 'numeric', month: 'short' }), ...sum(list.filter((a) => dayOf(a.date) === d)) }; });
/** Weeks start on Monday. */
export const monday = (iso) => addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
export const byWeek = (list, now, n = 8) => Array.from({ length: n }, (_, i) => { const d = addDays(monday(now), (i - n + 1) * 7); return { key: d, label: `Week from ${niceDate(d, { day: 'numeric', month: 'short' })}`, short: niceDate(d, { day: 'numeric', month: 'short' }), ...sum(list.filter((a) => { const k = daysBetween(d, dayOf(a.date)); return k >= 0 && k < 7; })) }; });
export function weekText(list, now) {
  const [last, cur] = byWeek(list, now, 2), t = byDay(list, now, 1)[0], one = (w) => `${plural(w.n, 'practice')} on ${plural(w.days, 'day')}, ${plural(w.minutes, 'minute')} in total`;
  return `${t.n ? `Today: ${plural(t.n, 'practice')}, ${plural(t.minutes, 'minute')}. ` : 'Nothing saved today yet. '}${cur.n ? `This week: ${one(cur)}.` : 'Nothing saved this week yet.'} ${last.n ? `Last week: ${one(last)}.` : ''}`.trim();
}
/** Which pieces of meaning were kept, in short form: { '7.3': 'kpl' }. */
export const shortMarks = (items, markOf) => Object.fromEntries(items.map((x) => [x.key, x.seg.units.map((_, i) => (markOf(x)?.units?.[i] || 'lost')[0]).join('')]));
/** How much of the meaning was kept, by kind of segment, weakest first. */
export function kindsOf(list) { const agg = {}; list.forEach((a) => Object.entries(a.byKind || {}).forEach(([k, v]) => { const o = (agg[k] ||= { k, r: 0, t: 0 }); o.r += v.right; o.t += v.total; })); return Object.values(agg).filter((o) => o.t).map((o) => ({ ...o, pct: Math.round((o.r / o.t) * 100) })).sort((a, b) => a.pct - b.pct); }
