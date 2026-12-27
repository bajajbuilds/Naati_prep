import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OpenTests } from '../components/Summary.jsx';
import LangPick from '../components/LangPick.jsx';
import { DOMAINS, KINDS } from '../content/kinds.js';
import { isFull, langOf } from '../lib/langs.js';
import { dialogue, pickTest, usable } from '../lib/mix.js';
import { chooseLang, useLang, useProfile } from '../lib/profile.js';
import { seenIds, weakKinds } from '../lib/store.js';

export default function Practice() {
  useProfile(); const l = useLang(); useEffect(() => { document.title = 'Practice tests | CCL Prep'; }, []);
  return <main className="wrap"><h1>Practice tests</h1><label className="picklang" htmlFor="lang"><b>Your language</b><LangPick id="lang" value={l} set={chooseLang} /></label>{l ? <Lists key={l} l={l} /> : <p className="lead">Choose your language to see its tests.</p>}</main>;
}
function Lists({ l }) {
  const L = langOf(l), full = isFull(l), list = usable(l), seen = seenIds(l), weak = weakKinds(l), draw = (avoid) => pickTest(l, { seen, weak, avoid }), [id, setId] = useState(() => draw([]));
  return <>
    {!full && <p className="notice">The {L.name} side of the dialogues is not written yet. For now you practise the English half: you hear the English speaker and interpret into {L.name}.</p>}
    <OpenTests lang={l} />
    <section className="mod"><h2>Your next test</h2><ol className="briefs">{id.split('-').map((i) => dialogue(i)).map((d) => <li key={d.id}><b>{d.title}</b><span>{DOMAINS[d.domain]}</span></li>)}</ol>
      <div className="row"><Link className="btn" to={`/practice/${l}/${id}`}>Open this test</Link><button className="btn ghost" onClick={() => setId(draw(id.split('-').map(Number)))}>Give me another</button></div><p className="fine">You get a different pair every time. Dialogues you have not met come first. {list.length} dialogues make {(list.length * (list.length - 1)) / 2} different tests in {L.name}.</p></section>
    <h2 id="drills">Drill one kind of difficulty</h2><p>Eight segments from different dialogues. {weak.length > 0 && `Your weakest so far: ${weak.map((k) => KINDS[k].toLowerCase()).join(', ')}.`}</p>
    <div className="scroll"><table className="data"><tbody>{Object.entries(KINDS).map(([k, t]) => <tr key={k}><th scope="row"><Link to={`/practice/${l}/drill/${k}`}>{t}</Link></th>{full && <><td><Link to={`/practice/${l}/drill/${k}?from=E`}>Into {L.name}</Link></td><td><Link to={`/practice/${l}/drill/${k}?from=L`}>Into English</Link></td></>}<td><Link to={`/learn/segments#${k}`}>Method</Link></td></tr>)}</tbody></table></div>
    <h2>One dialogue</h2><p>About ten minutes each.</p><ul className="papers">{list.map((d) => <li key={d.id}><Link to={`/practice/${l}/${d.id}`}><b>{d.title}</b><span>{DOMAINS[d.domain]}</span><em>{seen.includes(d.id) ? 'Done before' : ''}</em></Link></li>)}</ul>
    <h2>Before the real test</h2><p>Also use <a href="https://www.naati.com.au/migration-assessments/ccl/downloadable-ccl-practice-materials-by-language/">NAATI's own practice materials</a>. They are old tests with human speakers. NAATI also sells a practice test marked by an examiner.</p></>;
}
