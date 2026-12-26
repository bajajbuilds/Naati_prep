import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SEGMENTS, SKILLS, TESTDAY } from '../content/learn.js';
import { DOMAINS, KINDS } from '../content/kinds.js';
import { loadDialogues } from '../lib/content.js';
import { isFull, langOf } from '../lib/langs.js';
import { useLang } from '../lib/profile.js';
const title = (t) => useEffect(() => { document.title = `${t} | CCL Prep`; }, []);
const Table = ({ t }) => <table className="data"><thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td></tr>)}</tbody></table>;

export function Learn() {
  title('Learn the techniques');
  return <main className="wrap"><h1>Learn the techniques</h1><p className="lead">CCL has one task, but eight things make a segment hard. Each has its own method.</p>
    <div className="mods"><section className="mod"><h2><Link to="/learn/segments">Kinds of segments</Link></h2><ul className="plain">{Object.keys(SEGMENTS).map((k) => <li key={k}><Link to={`/learn/segments#${k}`}>{KINDS[k]}</Link></li>)}</ul></section>
      <section className="mod"><h2><Link to="/learn/skills">Skills and templates</Link></h2><ul className="plain">{SKILLS.map((s) => <li key={s.id}><Link to={`/learn/skills#${s.id}`}>{s.name}</Link></li>)}<li><Link to="/learn/samples"><b>Sample answers</b></Link></li><li><Link to="/words"><b>Words by topic</b></Link></li><li><Link to="/learn/test-day"><b>Test-day checklist</b></Link></li></ul></section></div></main>;
}
export function Segments() {
  const l = useLang(); title('Kinds of segments');
  return <main className="wrap learn"><nav className="toc" aria-label="On this page"><ul>{Object.keys(SEGMENTS).map((k) => <li key={k}><a href={`#${k}`}>{KINDS[k]}</a></li>)}</ul></nav><div className="guide"><h1>Kinds of segments</h1><p className="lead">Find what makes the segment hard, then use its method.</p>
    {Object.entries(SEGMENTS).map(([k, s]) => <section key={k} id={k} className="qtype"><h2>{KINDS[k]}</h2><p className="trick">{s.trick}</p><h3>What to do</h3><ol>{s.steps.map((x) => <li key={x}>{x}</li>)}</ol><h3>Words that warn you</h3><ul>{s.signals.map((x) => <li key={x}>{x}</li>)}</ul>
      <div className="example"><h3>Example</h3><p className="src">"{s.ex.heard}"</p><div className="pair"><pre className="pad" aria-label="Notes">{s.ex.notes}</pre><div><p><b className="no">Weak:</b> "{s.ex.weak}" <span className="fine">{s.ex.why}</span></p><p><b className="yes">Strong:</b> "{s.ex.strong}"</p></div></div><p className="fine">The answers are in English here, so you can compare the meaning. In the test you say this in the other language.</p></div>
      <h3>Common mistakes</h3><ul className="traps">{s.traps.map((x) => <li key={x}>{x}</li>)}</ul><p><Link className="btn ghost" to={l ? `/practice/${l}/drill/${k}` : '/practice#drills'}>Drill: {KINDS[k].toLowerCase()}</Link></p></section>)}</div></main>;
}
export function Skills() {
  title('Skills and templates');
  return <main className="wrap learn"><nav className="toc" aria-label="On this page"><ul>{SKILLS.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.name}</a></li>)}</ul></nav><div className="guide"><h1>Skills and templates</h1>{SKILLS.map((s) => <section key={s.id} id={s.id} className="qtype"><h2>{s.name}</h2><p>{s.intro}</p><ul>{s.points.map((x) => <li key={x}>{x}</li>)}</ul>{s.table && <Table t={s.table} />}</section>)}</div></main>;
}
export function Samples() {
  const l = useLang(), L = langOf(l); title('Sample answers');
  return <main className="wrap"><h1>Sample answers</h1>{!l || !isFull(l) ? <p className="lead">{l ? `Sample answers in ${L.name} are not written yet.` : 'Choose your language first.'} <Link to="/practice">Choose a language</Link></p> : <><p className="lead">Every dialogue with a good answer beside each segment, in English and {L.name}. Practise a dialogue before you read it here.</p><SampleList key={l} L={L} /></>}</main>;
}
function SampleList({ L }) {
  const [all, setAll] = useState(null), [bad, setBad] = useState(false); useEffect(() => { loadDialogues(L.code).then(setAll).catch(() => setBad(true)); }, []);
  if (bad) return <p className="notice">The answers could not be loaded. Reload the page to try again.</p>; if (!all) return <p>Loading…</p>;
  return all.map((d) => <details key={d.id} className="week"><summary><b>{d.title}</b> <span>{DOMAINS[d.domain]}</span></summary>{d.items.map((x) => { const en = x.seg.who === 'E'; return <div key={x.key} className="pair both"><p lang={en ? 'en' : L.speech} dir={en ? 'ltr' : L.dir}><b className="who">{x.d.roles[x.seg.who][0]}</b>{x.source}</p><p lang={en ? L.speech : 'en'} dir={en ? L.dir : 'ltr'} className="ans">{x.model}</p></div>; })}</details>);
}
export function TestDay() {
  title('Test-day checklist'); const S = ({ h, k }) => <><h2>{h}</h2><ul className="ticks">{TESTDAY[k].map((x) => <li key={x}>{x}</li>)}</ul></>;
  return <main className="wrap"><h1>Test-day checklist</h1><p className="lead">The test is online, at your own computer, with a second camera.</p><S h="Before" k="before" /><S h="During" k="during" /><S h="After" k="after" /><p>Rules can change. Read <a href="https://www.naati.com.au/resources/candidate-instructions-ccl/">NAATI's candidate instructions</a> in the week of your test.</p></main>;
}
