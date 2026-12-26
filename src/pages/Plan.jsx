import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Tasks, useDone } from '../components/Day.jsx';
import { Confirm } from '../components/Confirm.jsx';
import { daysBetween, makePlan, niceDate } from '../lib/plan.js';
import People from '../components/People.jsx';
import { api, person, setProfile, signIn, useLinkState, useProfile } from '../lib/profile.js';
import { attempts } from '../lib/store.js';
import { newSeed, today } from '../lib/today.js';

export default function PlanPage() {
  const p = useProfile(), link = useLinkState();
  useEffect(() => { document.title = 'My plan | CCL Prep'; }, []);
  if (link === 'loading') return <p className="loading">Opening your plan…</p>;
  const problem = link === 'gone' ? 'That link has expired, or the account was deleted. Links that are never opened stop working after 7 days.' : link === 'error' ? 'Your saved plan could not be loaded just now. Please open the link in your email again in a minute.' : null;
  if (!p) return <main className="wrap"><h1>My plan</h1>{problem && <p className="notice">{problem}</p>}<p className="lead">Tell us your language, your test date and the mark you want. You get a day-by-day plan with a link to every task.</p><div className="row"><Link className="btn" to="/start">Make my study plan</Link></div><OpenLink /><People /></main>;
  return <Mine key={`${person()}${p.seed}`} p={p} problem={problem} />;
}

/** An installed app does not receive links from the email, so the link can be pasted here. */
function OpenLink() {
  const [text, setText] = useState(''), [bad, setBad] = useState(false);
  return <form className="openlink" onSubmit={(e) => { e.preventDefault(); const m = text.match(/#k=([A-Za-z0-9_-]{22,64})/); if (m) signIn(m[1]); else setBad(true); }}><h2>Already have a plan?</h2>
    <label className="field"><b>Paste the link from your email</b><span>Press and hold the "Open my plan" button in the email, and copy the link.</span><input type="text" value={text} autoComplete="off" onChange={(e) => { setText(e.target.value); setBad(false); }} /></label>
    {bad && <p className="pen" role="alert">That is not a plan link. Copy the whole link from the "Open my plan" button.</p>}<button className="btn ghost">Open my plan</button></form>;
}

function Mine({ p, problem }) {
  const plan = useMemo(() => makePlan(p), [p]), [is, toggle] = useDone(), { state } = useLocation(), nav = useNavigate();
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const now = today(), day = plan.days.find((d) => d.date === now), left = p.exam ? daysBetween(now, p.exam) : null, over = now > plan.days.at(-1).date;
  const tasks = plan.days.flatMap((d) => d.tasks).filter((t) => t.to), done = tasks.filter(is).length;
  const run = async (f) => { setBusy(true); setMsg(''); try { await f(); } catch (e) { setMsg(e.message); } setBusy(false); };
  const saved = (r) => setProfile({ ...r.profile, token: p.token });

  // a new plan from today, with the latest results on this site in place of the old scores
  const renew = () => run(async () => {
    const got = attempts().find((a) => a.lang === p.lang && a.scores?.length === 2)?.scores, prev = got || p.prev;
    const next = { ...p, start: now, exam: left > 0 ? p.exam : null, prev, seed: newSeed() };
    if (p.token) saved(await api({ action: 'update', token: p.token, profile: next })); else setProfile(next);
    nav('/plan', { replace: true, state: null }); scrollTo(0, 0);
  });

  return <main className="wrap plan"><People />
    {state?.sent && <div className="notice" role="status"><p><b>Your plan is on its way to {state.sent}.</b> {state.first ? 'Open the link in that email to see your plan and results on any device. If it is not there in a few minutes, look in your spam folder.' : 'Check your spam folder if you do not see it.'}</p></div>}
    {(problem || state?.note) && <p className="notice">{problem || `Your plan was saved, but not emailed. ${state.note}`}</p>}
    <h1>{p.name}, {left > 0 ? `${left} ${left === 1 ? 'day' : 'days'} to go` : left === 0 ? 'today is the day' : 'here is your plan'}</h1>
    <p className="lead">{left > 0 ? `Your test is on ${niceDate(p.exam, { weekday: 'long', day: 'numeric', month: 'long' })}. ` : ''}{plan.why}</p>
    <dl className="facts"><div><dt>Language</dt><dd>{plan.langName}</dd></div><div><dt>Target</dt><dd><mark>{p.target} of 90</mark></dd></div>{p.prev && <div><dt>Last result</dt><dd>{p.prev[0]} + {p.prev[1]} = {p.prev[0] + p.prev[1]}</dd></div>}</dl>
    {day ? <section className="todaybox"><h2>Today</h2><Tasks {...{ day, is, toggle }} /></section> : over && <div className="notice"><p>{left > 0 || left == null ? 'You have finished these four weeks. Make the next plan from your latest results.' : 'Your test date has passed. How did it go? You can make a new plan at any time.'}</p><button type="button" className="btn" disabled={busy} onClick={renew}>Make the next plan</button></div>}
    <p>{done} of {tasks.length} tasks done. Tests and drills are ticked for you when you save a result.</p>
    {plan.weeks.map((w) => <details key={w.n} className="week" open={now >= w.from && now <= w.to}><summary><b>Week {w.n}: {w.title}</b> <span>{niceDate(w.from)} to {niceDate(w.to)}</span></summary><p>{w.about}</p>
      {w.days.map((d) => <div key={d.date} className={`day ${d.date === now ? 'now' : ''}`}><h3>{niceDate(d.date)}</h3><Tasks {...{ day: d, is, toggle }} /></div>)}</details>)}
    <h2>Change your plan</h2><div className="row"><Link className="btn ghost" to="/start">Change my date, language or target</Link>
      <Confirm className="btn ghost" ask="Make a new plan that starts today, using your latest results? Ticks on the old plan are removed. Your results stay." yes="Make a new plan" onYes={renew}>Start again from today</Confirm>
      {p.token && <button type="button" className="btn ghost" disabled={busy} onClick={() => run(async () => { const r = await api({ action: 'update', token: p.token, profile: p, send: true }); setMsg(r.emailed ? `Sent to ${p.email}.` : r.note || 'The email could not be sent. Please try again later.'); })}>Email me this plan</button>}</div>
    {msg && <p className="pen" role="status">{msg}</p>}
    <h2>Your details</h2><p>{p.token ? `Your plan and results are saved to your account for ${p.email}. Anyone with the link in your email can open it.` : p.email ? `Your account for ${p.email} is ready. Open the link in the email on this device too, so that your results are saved to it.` : 'Your plan and results are kept in this browser only.'}</p>
    <Confirm className="btn ghost" ask={p.token ? 'Delete your account, your plan and all your results? This cannot be undone. If you used other browsers, remove the plan there too.' : 'Remove your plan and results from this browser? This cannot be undone.'} yes="Delete" onYes={() => run(async () => { if (p.token) await api({ action: 'delete', token: p.token }); setProfile(null); })}>{p.token ? 'Delete my account' : 'Remove my plan and results'}</Confirm>
  </main>;
}
