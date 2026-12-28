import { useState } from 'react';
import { LANGS } from '../lib/langs.js';
import { chooseLang } from '../lib/profile.js';
/** The first thing a new visitor sees: which language is the test in? Everything else follows from the answer. */
export default function LangStart({ title = 'Which language is your test in?', children }) {
  const [q, setQ] = useState(''), f = q.trim().toLowerCase(), list = LANGS.filter((x) => !f || x.name.toLowerCase().includes(f) || x.native.toLowerCase().includes(f));
  return <section className="wrap langstart"><h1>{title}</h1>{children}<label className="field"><b>Find your language</b><input type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Punjabi" /></label>
    <ul className="langs">{list.map((x) => <li key={x.code} className={x.words ? 'full' : ''}><button type="button" onClick={() => { chooseLang(x.code); scrollTo(0, 0); }}>{x.name}<small lang={x.speech}>{x.native}</small></button></li>)}</ul>
    {!list.length && <p>No language matches. The list has every language that NAATI offers for the CCL test.</p>}<p className="fine">Languages with a strong border have a word list and tests in both directions. The others have the English side only for now: you see each English term with its meaning, and you can add your own word.</p></section>;
}
