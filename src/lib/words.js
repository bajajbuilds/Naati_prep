// The word list, the translations, and what the person knows. A term is named by its topic and its place in the topic: "health.3".
import WORDS from '../content/words.js';
import { rng } from './mix.js';
import { newSeed } from './today.js';
import { readWords } from './store.js';

const DAY = 864e5, WAIT = [0, 1, 3, 7, 16, 35], files = import.meta.glob('../content/words/*.js');
export const MIX = 'mix', TOPICS = Object.keys(WORDS), TERMS = TOPICS.flatMap((t) => WORDS[t].map(([en, meaning], i) => ({ key: `${t}.${i}`, topic: t, i, en, meaning })));
/** Every term, with its translation if this language has a list. "own" is the person's own word, which goes first. */
export async function loadWords(code) {
  const f = files[`../content/words/${code}.js`], lines = f ? (await f()).default.trim().split('\n').map((l) => l.split('|')) : null;
  return TERMS.map((t) => ({ ...t, tr: lines?.[TOPICS.indexOf(t.topic)]?.[t.i] || null }));
}
export const inTopic = (list, topic) => (topic === MIX ? list : list.filter((t) => t.topic === topic));
export const isKnown = (s) => (s?.b || 0) > 0;
export const isDue = (s, now = Date.now()) => !isKnown(s) || now - s.t >= WAIT[s.b] * DAY;
export const knownIn = (lang, topic = MIX) => { const s = readWords(lang); return inTopic(TERMS, topic).filter((t) => isKnown(s[t.key])).length; };
/** After an answer: a word you knew comes back later each time, a word you did not know comes back at once. */
export const after = (s, right, now = Date.now()) => ({ b: right ? (isDue(s, now) ? Math.min(5, (s?.b || 0) + 1) : s.b) : 0, t: now });
const shuffle = (a, rnd) => a.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
/** The next cards: words that did not go well, then words that are due again, then new ones, then the rest. */
export function nextCards(list, saved, n, rnd = rng(newSeed())) {
  const rank = (t) => { const s = saved[t.key]; return s && !isKnown(s) ? 0 : s && isDue(s) ? 1 : !s?.t ? 2 : 3; };
  return shuffle(list, rnd).sort((a, b) => rank(a) - rank(b)).slice(0, n);
}
/** Ten questions with four answers each. With a translation they go both ways. Without one they ask for the meaning. */
export function makeQuiz(list, all, saved, n = 10, rnd = rng(newSeed())) {
  return nextCards(list, saved, n, rnd).map((t, k) => {
    const other = !t.tr ? 'meaning' : k % 2 ? 'en' : 'tr', out = t[other], wrong = [];
    for (const x of [...shuffle(all.filter((x) => x.topic === t.topic), rnd), ...shuffle(all, rnd)]) { if (x[other] && x[other] !== out && x.en !== t.en && x.tr !== (t.tr || 0) && !wrong.includes(x[other])) wrong.push(x[other]); if (wrong.length === 3) break; }
    return { t, ask: other === 'en' ? 'tr' : 'en', other, right: out, options: shuffle([out, ...wrong], rnd) };
  });
}
