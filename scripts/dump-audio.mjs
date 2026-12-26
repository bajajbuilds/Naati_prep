// Writes the list of recordings that one language needs, for make_audio.py.
import { readFileSync, writeFileSync } from 'node:fs';
import D from '../src/content/dialogues.js';
const [, , code, out] = process.argv, v = JSON.parse(readFileSync(new URL('./voices.json', import.meta.url)))[code];
if (!v) throw new Error(`no voice for ${code} in voices.json`);
const pack = code === 'en' ? null : (await import(`../src/content/lang/${code}.js`)).default, who = pack ? 'L' : 'E';
const jobs = D.filter((d) => !pack || pack.dialogues[d.id]).flatMap((d) => d.segs.filter((s) => s.who === who).map((s) => { const g = d.roles[who][1]; return { file: `${code}/${d.id}-${s.n}.mp3`, text: pack ? pack.dialogues[d.id][s.n - 1] : s.en, engine: v.engine, lang: v.lang, voice: v[g] ?? v[g[0]] ?? v.m ?? v.f, speed: v.speed, sid: v.sid?.[g] ?? v.sid?.[g[0]] }; }));
writeFileSync(out, JSON.stringify(jobs)); console.log(jobs.length, 'recordings');
