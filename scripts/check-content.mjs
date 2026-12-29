// Checks the dialogues, every language pack and the recordings.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import D from '../src/content/dialogues.js';
import { KINDS, DOMAINS } from '../src/content/kinds.js';
import WORDS from '../src/content/words.js';
import EXAMPLES from '../src/content/examples.js';
const VOICES = JSON.parse(readFileSync(new URL('./voices.json', import.meta.url)));
let bad = 0; const err = (m) => { bad++; console.log('✗', m); };
const words = (s) => s.split(/\s+/).length;
for (const d of D) {
  const total = d.segs.reduce((n, s) => n + words(s.en), 0), e = d.segs.filter((s) => s.who === 'E').reduce((n, s) => n + words(s.en), 0);
  if (!DOMAINS[d.domain]) err(`${d.id}: unknown topic ${d.domain}`);
  if (total < 260 || total > 360) err(`${d.id}: ${total} words`);
  if (e / total < 0.4 || e / total > 0.65) err(`${d.id}: ${Math.round((e / total) * 100)}% English`);
  for (const s of d.segs) {
    if (words(s.en) > 35) err(`${d.id}.${s.n}: ${words(s.en)} words`);
    if (s.units.length < 2) err(`${d.id}.${s.n}: too few units`);
    for (const k of s.kinds) if (!KINDS[k]) err(`${d.id}.${s.n}: unknown type ${k}`);
  }
}
for (const f of readdirSync(new URL('../src/content/lang/', import.meta.url)).filter((x) => /^[a-z]{2,3}\.js$/.test(x))) {
  const L = (await import(`../src/content/lang/${f}`)).default;
  for (const d of D) {
    const t = L.dialogues[d.id]; if (!t) continue;
    if (t.some((x) => !x)) err(`${f}: ${d.id} has an empty line`);
    if (t.length !== d.segs.length) err(`${f}: dialogue ${d.id} has ${t.length} lines, needs ${d.segs.length}`);
    d.segs.forEach((s) => { const a = `${s.who === 'E' ? 'en' : L.code}/${d.id}-${s.n}.mp3`; const p = new URL(`../public/audio/${a}`, import.meta.url); if ((!existsSync(p) || statSync(p).size < 4000) && (s.who === 'E' || VOICES[L.code])) err(`missing recording ${a}`); });
  }
}
let lists = 0; const topics = Object.values(WORDS);
for (const f of readdirSync(new URL('../src/content/words/', import.meta.url))) {
  const lines = (await import(`../src/content/words/${f}`)).default.trim().split('\n').map((l) => l.split('|')); lists++;
  if (lines.length !== topics.length) err(`words/${f}: ${lines.length} topics, needs ${topics.length}`);
  lines.forEach((l, i) => { if (l.length !== topics[i]?.length || l.some((x) => !x.trim())) err(`words/${f}: line ${i + 1} has ${l.length} words, needs ${topics[i]?.length}`); });
}
for (const [t, list] of Object.entries(WORDS)) { if (EXAMPLES[t]?.length !== list.length) err(`examples: ${t} has ${EXAMPLES[t]?.length} sentences, needs ${list.length}`); list.forEach(([en], i) => { const x = EXAMPLES[t]?.[i]?.split('*'); if (x?.length !== 3 || !x[1].toLowerCase().startsWith(en.toLowerCase())) err(`examples: ${t}.${i} needs *${en}*`); }); }
console.log(`${lists} word lists`); console.log(`${D.length} dialogues, ${D.reduce((n, d) => n + d.segs.length, 0)} segments, ${bad} problems`); process.exit(bad ? 1 : 0);
