import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Confirm } from '../components/Confirm.jsx';
import People from '../components/People.jsx';
import { KINDS } from '../content/kinds.js';
import { langOf } from '../lib/langs.js';
import { dialogue } from '../lib/mix.js';
import { api, person, useLang, useProfile } from '../lib/profile.js';
import { EACH, verdict } from '../lib/scoring.js';
import { attempts, clearAttempts } from '../lib/store.js';
export default function Progress() { useProfile(); return <List key={person()} />; }
const name = (a) => (a.id.startsWith('drill-') ? `Drill: ${KINDS[a.id.slice(6)]?.toLowerCase()}` : a.id.split('-').map((i) => dialogue(i)?.title || i).join('; '));
function List() {
  const [all, setAll] = useState(attempts), p = useProfile(), l = useLang(); useEffect(() => { document.title = 'Your progress | CCL Prep'; }, []);
  const list = all.filter((a) => a.lang === l), agg = {}; list.forEach((a) => Object.entries(a.byKind || {}).forEach(([k, v]) => { const o = (agg[k] ||= { r: 0, t: 0 }); o.r += v.right; o.t += v.total; }));
  const kinds = Object.entries(agg).sort((a, b) => a[1].r / a[1].t - b[1].r / b[1].t), tests = list.filter((a) => a.scores?.length === 2), best = tests.length ? Math.max(...tests.map((a) => verdict(a.scores).total)) : null, last = tests[0] && verdict(tests[0].scores);
  return <main className="wrap"><People /><h1>{p ? `${p.name}: progress` : 'Your progress'}</h1><p className="lead">{p?.token ? 'Your results are saved to your account, on every device where you open the link in your email.' : 'Results are saved in this browser only.'}</p>
    {!all.length ? <p>Nothing here yet. <Link to="/practice">Take a test</Link>, mark it and save the result.</p> : <>
      {last && <div className="score"><div><b>{last.total}</b><span>of 90 in your latest test</span></div><div><b>{best}</b><span>your best</span></div><p className={`pen ${last.pass ? 'good' : ''}`}>{last.pass ? 'Your latest test is a pass.' : last.low && last.total >= 63 ? `One dialogue was below ${EACH}, so it is not a pass.` : 'Your latest test is not a pass yet.'}</p></div>}
      {kinds.length > 0 && <><h2>Meaning kept, by kind of segment</h2><table className="data kinds"><tbody>{kinds.map(([k, v]) => <tr key={k}><th scope="row"><Link to={`/practice/${l}/drill/${k}`}>{KINDS[k]}</Link></th><td>{Math.round((v.r / v.t) * 100)}%</td><td><span className="meter"><i style={{ width: `${(v.r / v.t) * 100}%` }} /></span></td></tr>)}</tbody></table></>}
      <h2>All results</h2><div className="scroll"><table className="data"><thead><tr><th>Date</th><th>Practice</th><th>Language</th><th>Result</th></tr></thead><tbody>{all.map((a, i) => <tr key={i}><td>{new Date(a.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td><td>{name(a)}</td><td>{langOf(a.lang)?.name}{a.half ? ' (English half)' : ''}</td><td>{a.scores?.length === 2 ? `${verdict(a.scores).total}/90` : a.scores ? `${a.scores[0]}/45` : `${Math.round((a.right / a.total) * 100)}%`}</td></tr>)}</tbody></table></div>
      <Confirm className="btn ghost" ask="Delete all your saved results? This cannot be undone." no="Keep them" yes="Delete results" onYes={() => { clearAttempts(); setAll([]); if (p?.token) api({ action: 'results', token: p.token, results: [], replace: true }).catch(() => {}); }}>Delete my results</Confirm></>}</main>;
}
