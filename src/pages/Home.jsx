import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tasks, useDone } from '../components/Day.jsx';
import LangPick from '../components/LangPick.jsx';
import People from '../components/People.jsx';
import { INDEX } from '../lib/mix.js';
import { LANGS, langOf } from '../lib/langs.js';
import { daysBetween, makePlan } from '../lib/plan.js';
import { chooseLang, person, useLang, useProfile } from '../lib/profile.js';
import { today } from '../lib/today.js';

function Mine({ p }) {
  const [is, toggle] = useDone(), now = today(), day = useMemo(() => makePlan(p).days.find((d) => d.date === now), [p, now]), left = p.exam ? daysBetween(now, p.exam) : 0;
  return <section className="wrap mine"><People /><div className="todaybox"><h2>{p.name}: today{left > 0 && <small>{left} {left === 1 ? 'day' : 'days'} to the test</small>}</h2>
    {day ? <Tasks {...{ day, is, toggle }} /> : <p>This plan has ended. <Link to="/plan">Make the next one</Link> from the latest results.</p>}</div><p><Link to="/plan">See the whole plan</Link></p></section>;
}
export default function Home() {
  const p = useProfile(), l = useLang(), nav = useNavigate(); useEffect(() => { document.title = 'CCL Prep: NAATI CCL practice tests in your language'; }, []);
  return <main><section className="wrap hero"><h1>Two people. Two languages. You in the middle.</h1>
    <p className="lead">Practise for the NAATI CCL test with a different test every time. Hear each segment, interpret it aloud, and see your score out of 90.</p>
    <div className="talk" aria-hidden="true"><p className="e">I'm the duty lawyer today, and my service is free.</p><p className="me">{l ? `The same, in ${langOf(l).name}` : 'The same, in your language'}</p></div>
    <label className="picklang" htmlFor="lang"><b>Which language do you pair with English?</b><LangPick id="lang" value={l} set={chooseLang} /></label>
    <div className="row"><button className="btn big" disabled={!l} onClick={() => nav(`/practice/${l}/new`)}>Take a test now</button><Link className="btn ghost big" to={p ? '/plan' : '/start'}>{p ? 'Open my plan' : 'Make my study plan'}</Link></div></section>
    {p && <Mine key={`${person()}${p.seed}`} p={p} />}
    <section className="band-alt"><div className="wrap two-col"><div><h2>Practise like the real test</h2><p>Two dialogues, segments of up to 35 words, a chime, five seconds to start, and one free repeat in each dialogue.</p><ul className="plain"><li><Link to="/practice">Full tests and single dialogues</Link>, mixed from {INDEX.length} dialogues</li><li><Link to="/practice#drills">Drills</Link> for one kind of difficulty</li><li><Link to="/progress">Progress</Link>, with the kinds of segments that cost you marks</li></ul></div>
      <div><h2>Learn how to answer</h2><p>For every kind of segment: the method, what to write in your notes, and a weak and a strong answer.</p><ul className="plain"><li><Link to="/learn/segments">Methods for every kind of segment</Link></li><li><Link to="/learn/skills">Notes, memory and repeats</Link></li><li><Link to="/learn/samples">Sample answers</Link></li><li><Link to="/words">Words by topic</Link></li></ul></div></div></section>
    <section className="wrap"><h2>All {LANGS.length} CCL languages</h2><p>Every language in NAATI's list is here. In {LANGS.filter((x) => x.pack.length > 1).length} of them you can practise both directions. In the others you can practise the English speaker's half for now.</p>
      <ul className="langs">{LANGS.map((x) => <li key={x.code} className={x.pack.length > 1 ? 'full' : ''}><button type="button" onClick={() => { chooseLang(x.code); nav('/practice'); }}>{x.name}{x.pack.length > 1 && <small>{x.pack.length} dialogues</small>}</button></li>)}</ul></section></main>;
}
