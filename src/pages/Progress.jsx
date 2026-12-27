import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Confirm } from '../components/Confirm.jsx';
import People from '../components/People.jsx';
import { OpenTests, Results, ScoreTrend, TimeSpent } from '../components/Summary.jsx';
import { KINDS } from '../content/kinds.js';
import { api, DEFAULT_TARGET, person, useLang, useProfile } from '../lib/profile.js';
import { EACH, PASS, verdict } from '../lib/scoring.js';
import { attempts, clearAttempts, useSaved } from '../lib/store.js';
import { kindsOf, typeOf } from '../lib/summary.js';

export default function Progress() { useProfile(); return <List key={person()} />; }
function List() {
  useSaved(); const all = attempts(), p = useProfile(), l = useLang(); useEffect(() => { document.title = 'Your results | CCL Prep'; }, []);
  const list = all.filter((a) => a.lang === l), kinds = kindsOf(list), tests = list.filter((a) => typeOf(a) === 'test'), last = tests[0] && verdict(tests[0].scores);
  return <main className="wrap"><People /><h1>{p ? `${p.name}: results` : 'Your results'}</h1><p className="lead">Every test you finish and mark is saved here. Open one to see how it went and to write notes. {p?.token ? 'Results and notes are saved to your account, on every device where you open the link in your email.' : 'Results and notes are saved in this browser only.'}</p>
    <OpenTests />
    {!all.length ? <p>Nothing here yet. <Link to="/practice">Take a test</Link> and mark it.</p> : <>
      {last && <div className="score"><div><b>{last.total}</b><span>of 90 in your latest test</span></div><div><b>{Math.max(...tests.map((a) => verdict(a.scores).total))}</b><span>your best</span></div><p className={`pen ${last.pass ? 'good' : ''}`}>{last.pass ? 'Your latest test is a pass.' : last.total >= PASS ? `One dialogue was below ${EACH}, so it is not a pass.` : 'Your latest test is not a pass yet.'}</p></div>}
      {list.length > 0 && <div className="charts"><ScoreTrend list={list} target={p?.target || DEFAULT_TARGET} /><TimeSpent list={list} /></div>}
      {kinds.length > 0 && <><h2>Meaning kept, by kind of segment</h2><table className="data kinds"><tbody>{kinds.map((o) => <tr key={o.k}><th scope="row"><Link to={`/practice/${l}/drill/${o.k}`}>{KINDS[o.k]}</Link></th><td>{o.pct}%</td><td><span className="meter"><i style={{ width: `${o.pct}%` }} /></span></td></tr>)}</tbody></table></>}
      <h2>All results</h2><Results list={all} />
      <Confirm className="btn ghost" ask="Delete all your saved results and notes? This cannot be undone." no="Keep them" yes="Delete results" onYes={() => { clearAttempts(); if (p?.token) api({ action: 'results', token: p.token, results: [], replace: true }).catch(() => {}); }}>Delete my results</Confirm></>}</main>;
}
