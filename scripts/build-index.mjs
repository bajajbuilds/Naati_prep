// Writes the small index files that the site loads first. Run after changing dialogues, languages or recordings.
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import D from '../src/content/dialogues.js';
const at = (p) => new URL(`../src/content/${p}`, import.meta.url), note = '// Made by scripts/build-index.mjs. Do not edit.\n';
writeFileSync(at('index.js'), `${note}export default [\n${D.map((d) => `  ${JSON.stringify({ id: d.id, title: d.title, domain: d.domain, kinds: [...new Set(d.segs.flatMap((s) => s.kinds))] })}`).join(',\n')}\n];\n`);
const packs = {};
for (const f of readdirSync(at('lang/')).filter((x) => x.endsWith('.js')).sort()) {
  const L = (await import(at(`lang/${f}`))).default, ids = Object.keys(L.dialogues).map(Number);
  packs[L.code] = { dialogues: ids, words: existsSync(at(`words/${L.code}.js`)), audio: ids.every((i) => D.find((d) => d.id === i).segs.every((s) => s.who === 'E' || existsSync(new URL(`../public/audio/${L.code}/${i}-${s.n}.mp3`, import.meta.url)))) };
}
writeFileSync(at('packs.js'), `${note}export default {\n${Object.entries(packs).map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`).join(',\n')}\n};\n`);
console.log(D.length, 'dialogues;', Object.entries(packs).map(([k, v]) => `${k} ${v.dialogues.length}${v.audio ? '' : ' (device voice)'}`).join(', '));
