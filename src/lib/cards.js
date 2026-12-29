// The flashcards: words, lines from the dialogues and test tips, all as one kind of card.
// A card's key says where its progress is kept, next to the words: "health.3", "line.7-2" or "tip.num".
import EXAMPLES from '../content/examples.js';
import { DOMAINS, KINDS } from '../content/kinds.js';
import { SEGMENTS } from '../content/learn.js';
import { loadDialogues } from './content.js';
import { langOf } from './langs.js';
import { rng } from './mix.js';
import { attempts, readWords } from './store.js';
import { addDays } from './plan.js';
import { dayOf, newSeed, today } from './today.js';
import { isDue, isKnown, loadWords, nextCards, TOPICS } from './words.js';

export const EN = { code: 'en', name: 'English', speech: 'en-AU', dir: 'ltr' };
export const SETS = { am: 'Morning', pm: 'Evening' };
const DECKS = { more: 'Extra cards', lines: 'Dialogue lines', tips: 'Test tips' };
export const deckName = (s) => (SETS[s] ? `${SETS[s]} cards` : DECKS[s] || (TOPICS.includes(s) ? DOMAINS[s] : null));
export const setNow = () => (new Date().getHours() < 15 ? 'am' : 'pm');

/** Every card for a language. Without a word list a card shows the meaning, or the person's own word. */
export async function loadCards(code) {
  const L = langOf(code), [words, dialogues] = await Promise.all([loadWords(code), L.words ? loadDialogues(code) : []]), saved = readWords(code);
  return [
    ...words.map((t) => { const tr = saved[t.key]?.o || t.tr; return { key: t.key, kind: 'word', topic: t.topic, label: DOMAINS[t.topic], en: { text: t.en, lang: EN }, tr: tr ? { text: tr, lang: L } : null, meaning: t.meaning, use: EXAMPLES[t.topic]?.[t.i] }; }),
    ...dialogues.flatMap((d) => d.items.filter((x) => x.source && x.model).map((x) => { const en = x.seg.who === 'E'; return { key: `line.${d.id}-${x.seg.n}`, kind: 'line', label: `${DOMAINS[d.domain]}: ${d.roles[x.seg.who][0].toLowerCase()}`, gender: d.roles[x.seg.who][1], from: { text: x.source, lang: en ? EN : L, src: x.src }, to: { text: x.model, lang: en ? L : EN }, units: x.seg.units }; })),
    ...Object.entries(SEGMENTS).map(([k, s]) => ({ key: `tip.${k}`, kind: 'tip', label: 'Test tip', from: { text: `${KINDS[k]}: what is the trick?`, lang: EN }, to: { text: s.trick, lang: EN }, signals: s.signals }))
  ];
}
/** Both sides of a card. first: 'en' or 'tr', the side of a word that is shown first. */
export function sides(c, first) {
  if (c.kind !== 'word') return [c.from, c.to];
  const back = c.tr || { text: c.meaning, lang: EN }; return first === 'tr' && c.tr ? [back, c.en] : [c.en, back];
}
/** A set for one sitting: mostly words, some lines from the dialogues and one tip. lead: the key of the card that goes first. */
export function makeSet(cards, saved, slot, n, lead, rnd = rng(newSeed())) {
  const of = (kind) => cards.filter((c) => c.kind === kind), next = (list, k) => nextCards(list, saved, k, rnd); let set;
  if (slot === 'lines') set = next(of('line'), n); else if (slot === 'tips') set = next(of('tip'), n); else if (TOPICS.includes(slot)) set = next(of('word').filter((c) => c.topic === slot), n);
  else {
    const lines = next(of('line'), Math.round(n / 4)), tip = next(of('tip'), 1), words = next(of('word').filter((c) => c.key !== lead), n - lines.length - tip.length); set = [...words];
    lines.forEach((c, i) => set.splice(3 + i * 4, 0, c)); set.splice(Math.min(set.length, Math.ceil(n / 2) + 1), 0, ...tip);
    const top = of('word').find((c) => c.key === lead); if (top) set = [top, ...set.filter((c) => c !== words[words.length - 1])];
  }
  return set.map((c) => c.key);
}
export const RATE = { hard: 'Hard', ok: 'Medium', easy: 'Easy' };
/** Hard comes back at once, medium tomorrow, easy after three days or more, and later each time. */
export function rate(s, how, now = Date.now()) {
  if (how === 'hard') return { b: 0, t: now }; if (how === 'ok') return { b: 1, t: now };
  return { b: isDue(s, now) ? Math.min(5, Math.max(2, (s?.b || 0) + 1)) : Math.max(2, s.b), t: now };
}
export const knownCards = (cards, saved) => cards.filter((c) => isKnown(saved[c.key])).length;
/** Finished sets of a language: today's, and how many days in a row have at least one. A day that is not over does not break the row. */
export function cardDays(lang) {
  const list = attempts().filter((a) => a.lang === lang && a.id.startsWith('cards-')), days = new Set(list.map((a) => dayOf(a.date))), now = today(); let row = 0, d = days.has(now) ? now : addDays(now, -1);
  while (days.has(d)) { row++; d = addDays(d, -1); }
  return { row, today: list.filter((a) => dayOf(a.date) === now), total: list.reduce((n, a) => n + a.total, 0) };
}
