// Makes a study plan from a profile. The site and the email both use this, so the same profile always gives the same plan.
import { DOMAINS, KINDS } from '../content/kinds.js';
import { isFull, langOf } from './langs.js';
import { INDEX, rng, series } from './mix.js';
import { EACH, PASS } from './scoring.js';

const DAY = 864e5, t = (iso) => Date.parse(`${iso}T00:00:00Z`);
export const addDays = (iso, n) => new Date(t(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((t(b) - t(a)) / DAY);
export const niceDate = (iso, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(t(iso)).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
const FOCUS = { find: ['Find your level', 'A full test first, then the skills that everything else depends on: notes, memory and direct speech.'], build: ['Build your technique', 'One kind of difficulty at a time: read the method, then use it straight away in a drill.'], exam: ['Test practice', 'Full tests under time pressure, and careful review of every piece of meaning you lost.'], last: ['Final preparation', 'Keep your rhythm, check your equipment and arrive rested.'] };
const SKILLS = [['notes', 'Notes: the page layout and the symbols'], ['memory', 'Memory: hold 35 words without writing them'], ['speech', 'Direct speech, register and tone'], ['repeats', 'When to use your one free repeat'], ['repair', 'How to correct yourself without losing marks'], ['delivery', 'Start within five seconds and keep going']];

export function makePlan(p) {
  const left = p.exam ? daysBetween(p.start, p.exam) : null, n = left != null && left > 0 ? Math.min(28, left) : 28, last = left != null && left > 0 && left <= 28;
  const rnd = rng(p.seed || 1), L = p.lang, name = langOf(L)?.name || '', full = isFull(L), mix = (a) => a.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  // somebody close to the target needs more full tests, somebody far away needs more drills
  const prev = p.prev ? p.prev[0] + p.prev[1] : null, gap = prev == null ? 15 : Math.max(0, p.target - prev), buildShare = gap > 20 ? 0.6 : gap > 8 ? 0.5 : 0.35;
  const tests = series(L, 20, rnd), kinds = [...mix(['num', 'cond', 'long', 'list']), ...mix(['ask', 'term', 'idiom'])], topics = mix(Object.keys(DOMAINS));
  let nt = 0, nk = 0, nw = 0, ns = 0;
  const test = () => { const id = tests[nt++ % tests.length]; return { kind: 'exam', id, lang: L, mins: 40, to: `/practice/${L}/${id}`, text: `${full ? 'Full test' : 'Two dialogues, English into ' + name}: ${id.split('-').map((i) => INDEX.find((d) => d.id === +i).title).join(', then ')}. Then mark every segment` }; };
  const single = () => { const id = tests[nt++ % tests.length].split('-')[0]; return { kind: 'exam', id, lang: L, mins: 20, to: `/practice/${L}/${id}`, text: `One dialogue in practice mode: ${INDEX.find((d) => d.id === +id).title}` }; };
  const learn = (k) => ({ kind: 'learn', mins: 15, to: `/learn/segments#${k}`, text: `Method: ${KINDS[k].toLowerCase()}` });
  const dir = p.weak === 'E' || p.weak === 'L' ? p.weak : null;
  const drill = (k) => ({ kind: 'drill', id: `drill-${k}`, lang: L, mins: 15, to: `/practice/${L}/drill/${k}${full && dir ? `?from=${dir}` : ''}`, text: `Drill: 8 segments with ${KINDS[k].toLowerCase()}${full && dir ? (dir === 'E' ? `, into ${name}` : ', into English') : ''}` });
  const words = () => { const d = topics[nw++ % topics.length]; return { kind: 'words', id: `words-${d}`, lang: L, mins: 15, to: `/words/${d}`, text: `Vocabulary: ${DOMAINS[d].toLowerCase()}. Cards, then the quiz` }; };
  const skill = () => { const [id, text] = SKILLS[ns++ % SKILLS.length]; return { kind: 'learn', mins: 15, to: `/learn/skills#${id}`, text }; };
  const days = Array.from({ length: n }, (_, i) => ({ date: addDays(p.start, i), tasks: [] }));
  const isEve = (i) => last && i === n - 1, isRest = (i) => n > 9 && i % 7 === 6 && !isEve(i), study = days.map((_, i) => i).filter((i) => !isEve(i) && !isRest(i));
  const find = study.length >= 8 ? 3 : 0, rest = study.length - find;
  study.forEach((i, k) => {
    const d = days[i], j = k - find;
    if (k < find) { d.phase = 'find'; d.tasks.push(...(k === 0 ? [test(), skill()] : [skill(), k === 1 ? words() : single()])); return; }
    if (j < rest * buildShare) { d.phase = 'build'; const kind = kinds[nk++ % kinds.length]; d.tasks.push(learn(kind), drill(kind), j % 3 === 2 ? single() : words()); return; }
    d.phase = last && j >= rest - 4 ? 'last' : 'exam';
    if (j % 2) d.tasks.push(drill(kinds[nk++ % kinds.length]), words(), skill()); else d.tasks.push(test(), words());
  });
  // every study day has words in it: the test is decided by terms you can say without thinking. Added last, so that ticks on older plans stay on the same tasks
  study.forEach((i) => { if (!days[i].tasks.some((x) => x.kind === 'words')) days[i].tasks.push(words()); });
  days.forEach((d, i) => {
    if (isRest(i)) { d.rest = true; d.tasks.push({ kind: 'rest', mins: 0, text: `Rest day. Radio news in English or ${name} is enough` }); }
    if (isEve(i)) { d.phase = 'last'; d.tasks.push({ kind: 'learn', mins: 15, to: '/learn/test-day', text: 'Read the test-day checklist and set up your room' }, { kind: 'rest', mins: 0, text: 'No full tests today. Charge both devices and go to bed early' }); }
    d.tasks.forEach((x, k) => { x.key = `${d.date}:${k}`; });
  });
  const weeks = [];
  for (let i = 0; i < n; i += 7) { const w = days.slice(i, i + 7), c = {}; w.forEach((d) => d.phase && (c[d.phase] = (c[d.phase] || 0) + 1)); const f = i === 0 && c.find ? 'find' : Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || 'exam'; weeks.push({ n: i / 7 + 1, title: FOCUS[f][0], about: FOCUS[f][1], from: w[0].date, to: w.at(-1).date, days: w }); }
  const why = !p.prev ? 'The first test shows your level.' : prev >= PASS && Math.min(...p.prev) >= EACH ? 'You have passed this standard before, so the plan has more full tests and fewer drills.' : Math.min(...p.prev) < EACH && prev >= PASS ? `Your total was high enough, but one dialogue was below ${EACH}. The plan works on staying steady across both.` : `You were ${p.target - prev} marks from your target, so ${gap > 8 ? 'the plan has more drills before the full tests' : 'the plan moves to full tests quickly'}.`;
  return { weeks, days, length: n, left, reachesExam: last, why, langName: name };
}
