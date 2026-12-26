import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import WORDS from '../content/words.js';
import { DOMAINS } from '../content/kinds.js';
import { loadPack } from '../lib/content.js';
import { langOf } from '../lib/langs.js';
import { useLang } from '../lib/profile.js';
import NotFound from './NotFound.jsx';

export default function Words() {
  const { topic } = useParams(), l = useLang(); useEffect(() => { document.title = `${topic && DOMAINS[topic] ? `${DOMAINS[topic]} words` : 'Words by topic'} | CCL Prep`; }, [topic]);
  if (topic && !WORDS[topic]) return <NotFound />;
  return topic ? <Topic key={topic + l} {...{ topic }} L={langOf(l)} /> : <main className="wrap"><h1>Words by topic</h1><p className="lead">Twelve terms for each topic that CCL dialogues use. Say each one in your language before you look.</p><ul className="langs">{Object.keys(WORDS).map((k) => <li key={k} className="full"><Link to={`/words/${k}`}>{DOMAINS[k]}</Link></li>)}</ul></main>;
}
function Topic({ topic, L }) {
  const [tr, setTr] = useState(null), [open, setOpen] = useState({}), list = WORDS[topic]; useEffect(() => { if (L) loadPack(L.code).then((p) => setTr(p?.words?.[topic]?.split('|') || null)).catch(() => {}); }, []);
  const all = list.every((_, i) => open[i]);
  return <main className="wrap"><p className="crumb"><Link to="/words">All topics</Link></p><h1>{DOMAINS[topic]}: words</h1><p className="lead">{tr ? `Say each word in ${L.name}, then tap to check.` : 'Say each word in your language, then tap to check its meaning.'}</p>
    <button className="btn ghost small" onClick={() => setOpen(all ? {} : Object.fromEntries(list.map((_, i) => [i, true])))}>{all ? 'Hide all' : 'Show all'}</button>
    <ul className="cards">{list.map(([w, m], i) => <li key={w}><button type="button" aria-expanded={!!open[i]} onClick={() => setOpen({ ...open, [i]: !open[i] })}><b>{w}</b>{open[i] ? <>{tr?.[i] && <span lang={L.speech} dir={L.dir} className="tr">{tr[i]}</span>}<span>{m}</span></> : <span className="fine">Tap to check</span>}</button></li>)}</ul></main>;
}
