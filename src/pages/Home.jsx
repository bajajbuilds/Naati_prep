import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tasks, useDone } from '../components/Day.jsx';
import LangPick from '../components/LangPick.jsx';
import People from '../components/People.jsx';
import { OpenTests, Results, ScoreTrend, TimeSpent } from '../components/Summary.jsx';
import { KINDS } from '../content/kinds.js';
import { INDEX, usable } from '../lib/mix.js';
import { LANGS, langOf } from '../lib/langs.js';
import { daysBetween, makePlan } from '../lib/plan.js';
import { chooseLang, DEFAULT_TARGET, person, useLang, useProfile } from '../lib/profile.js';
import { EACH, PASS, verdict } from '../lib/scoring.js';
import { attempts, openTests, seenIds, useSaved } from '../lib/store.js';
import { byWeek, kindsOf, plural, trendText, typeOf, valueOf, weekText } from '../lib/summary.js';
import { today } from '../lib/today.js';

/** Everything in a nutshell, for somebody with a plan or results: what they did, how it is going, and what comes next. */
function Dashboard({ p, l }) {
  useSaved(); const [is, toggle] = useDone(), now = today(), plan = useMemo(() => p && makePlan(p), [p]), day = plan?.days.find((d) => d.date === now), left = p?.exam ? daysBetween(now, p.exam) : 0;
  const list = attempts().filter((a) => a.lang === l), tests = list.filter((a) => typeOf(a) === 'test'), last = tests[0] && verdict(tests[0].scores), kinds = kindsOf(list.slice(0, 15)), weak = kinds.find((k) => k.pct < 80), goal = p?.target || DEFAULT_TARGET;
  const tasks = plan ? plan.days.flatMap((d) => d.tasks).filter((t) => t.to) : [], ticked = tasks.filter(is).length, seen = seenIds(l), all = usable(l), drilled = new Set(list.filter((a) => typeOf(a) === 'drill').map((a) => a.id.slice(6)));
  const pairs = tests.length, cards = [
    { name: 'Full tests', to: `/practice/${l}/new`, go: 'Take a test', text: pairs ? `${plural(pairs, 'test')} finished. Your best is ${Math.max(...tests.map(valueOf))} of 90.` : 'None finished yet. The first one shows your level.' },
    { name: 'Dialogues', to: '/practice', go: 'Choose a dialogue', done: all.filter((d) => seen.includes(d.id)).length, of: all.length, what: 'started' },
    { name: 'Drills', to: '/practice#drills', go: 'Choose a drill', done: drilled.size, of: Object.keys(KINDS).length, what: 'kinds practised' },
    ...(plan ? [{ name: 'Study plan', to: '/plan', go: 'Open my plan', done: ticked, of: tasks.length, what: 'tasks done' }] : [])];
  return <div className="wrap dash"><People /><h1>{p ? `${p.name}, here is where you are` : 'Here is where you are'}</h1>
    <div className="lead words"><p>{weekText(list, now)}</p>
      {last && <p>Your latest full test was {last.total} of 90, {last.pass ? 'which is a pass' : last.total >= PASS ? `but one dialogue was below ${EACH}, so it is not a pass yet` : `${plural(PASS - last.total, 'mark')} short of a pass`}. {tests.length > 1 && trendText(tests.map(valueOf).reverse(), 'test')}{last.total < goal && ` You are ${plural(goal - last.total, 'mark')} from your target of ${goal}.`}</p>}
      {weak && <p>You lose the most in {KINDS[weak.k].toLowerCase()}: {weak.pct}% of the meaning kept. <Link to={`/practice/${l}/drill/${weak.k}`}>Practise that now</Link></p>}</div>
    <div className="score">{last && <div><b>{last.total}</b><span>of 90, latest test</span></div>}<div><b>{byWeek(list, now, 1)[0].n}</b><span>practices this week</span></div><div><b>{list.length}</b><span>in total</span></div>{left > 0 && <div><b>{left}</b><span>{left === 1 ? 'day' : 'days'} to the test</span></div>}</div>
    <OpenTests />
    {p && <div className="todaybox"><h2>Today</h2>{day ? <Tasks {...{ day, is, toggle }} /> : <p>This plan has ended. <Link to="/plan">Make the next one</Link> from the latest results.</p>}</div>}
    {list.length > 0 ? <div className="charts"><ScoreTrend list={list} target={goal} /><TimeSpent list={list} /></div> : <p className="notice">Your scores and your practice time appear here as graphs after your first result in {langOf(l).name}.</p>}
    <h2>Your practice so far</h2><ul className="parts">{cards.map((c) => <li key={c.name}><h3>{c.name}</h3>{c.of ? <><p>{c.done} of {c.of} {c.what}</p><span className="meter"><i style={{ width: `${(c.done / c.of) * 100}%` }} /></span></> : <p>{c.text}</p>}<Link to={c.to}>{c.go}</Link></li>)}</ul>
    {list.length > 0 && <><h2>Latest results</h2><Results list={list.slice(0, 5)} /><p><Link to="/progress">See all results and notes</Link></p></>}
    {!p && <p className="notice">Want a plan for every day until your test? <Link to="/start">Make my study plan</Link></p>}</div>;
}
export default function Home() {
  useSaved();
  const p = useProfile(), l = useLang(), nav = useNavigate(); useEffect(() => { document.title = 'CCL Prep: NAATI CCL practice tests in your language'; }, []);
  const mine = l && (p || attempts().length > 0 || openTests().length > 0);
  return <main>{mine && <Dashboard key={`${person()}${p?.seed}`} p={p} l={l} />}<section className={`wrap hero ${mine ? 'again' : ''}`}>{mine ? <h2>Start something new</h2> : <><h1>Two people. Two languages. You in the middle.</h1>
    <p className="lead">Practise for the NAATI CCL test with a different test every time. Hear each segment, interpret it aloud, and see your score out of 90.</p>
    <div className="talk" aria-hidden="true"><p className="e">I'm the duty lawyer today, and my service is free.</p><p className="me">{l ? `The same, in ${langOf(l).name}` : 'The same, in your language'}</p></div></>}
    <label className="picklang" htmlFor="lang"><b>Which language do you pair with English?</b><LangPick id="lang" value={l} set={chooseLang} /></label>
    <div className="row"><button className="btn big" disabled={!l} onClick={() => nav(`/practice/${l}/new`)}>Take a test now</button><Link className="btn ghost big" to={p ? '/plan' : '/start'}>{p ? 'Open my plan' : 'Make my study plan'}</Link></div></section>
    <section className="band-alt"><div className="wrap two-col"><div><h2>Practise like the real test</h2><p>Two dialogues, segments of up to 35 words, a chime, five seconds to start, and one free repeat in each dialogue.</p><ul className="plain"><li><Link to="/practice">Full tests and single dialogues</Link>, mixed from {INDEX.length} dialogues</li><li><Link to="/practice#drills">Drills</Link> for one kind of difficulty</li><li><Link to="/progress">Results</Link>, with graphs, your own notes and the kinds of segments that cost you marks</li></ul></div>
      <div><h2>Learn how to answer</h2><p>For every kind of segment: the method, what to write in your notes, and a weak and a strong answer.</p><ul className="plain"><li><Link to="/learn/segments">Methods for every kind of segment</Link></li><li><Link to="/learn/skills">Notes, memory and repeats</Link></li><li><Link to="/learn/samples">Sample answers</Link></li><li><Link to="/words">Words by topic</Link></li></ul></div></div></section>
    {!mine && <section className="wrap"><h2>All {LANGS.length} CCL languages</h2><p>Every language in NAATI's list is here. In {LANGS.filter((x) => x.pack.length > 1).length} of them you can practise both directions. In the others you can practise the English speaker's half for now.</p>
      <ul className="langs">{LANGS.map((x) => <li key={x.code} className={x.pack.length > 1 ? 'full' : ''}><button type="button" onClick={() => { chooseLang(x.code); nav('/practice'); }}>{x.name}{x.pack.length > 1 && <small>{x.pack.length} dialogues</small>}</button></li>)}</ul></section>}</main>;
}
