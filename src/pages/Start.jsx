import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LangPick from '../components/LangPick.jsx';
import { isFull, langOf } from '../lib/langs.js';
import { api, apiStatus, DEFAULT_TARGET, lang, person, setProfile, switchPerson, useProfile } from '../lib/profile.js';
import { newSeed, today } from '../lib/today.js';

const TARGETS = [[63, '63: the pass mark'], [70, '70: a safe pass'], [80, '80: very strong']];
export default function Start() { useProfile(); return <Form key={person()} />; }
function Form() {
  const old = useProfile(), nav = useNavigate(), [name, setName] = useState(old?.name || ''), [l, setL] = useState(old?.lang || lang() || ''), [exam, setExam] = useState(old?.exam || ''), [target, setTarget] = useState(old?.target || DEFAULT_TARGET);
  const [taken, setTaken] = useState(old ? (old.prev ? 'yes' : 'no') : ''), [prev, setPrev] = useState(old?.prev || ['', '']), [weak, setWeak] = useState(old?.weak || ''), [email, setEmail] = useState(old?.email || ''), [can, setCan] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { document.title = 'Make my study plan | CCL Prep'; apiStatus().then((s) => setCan(!!s.email)); }, []);
  const L = langOf(l);
  async function submit(e) {
    e.preventDefault(); if (busy) return; setErr('');
    if (!name.trim()) return setErr('Please enter your name.'); if (!l) return setErr('Please choose your language.'); if (!taken) return setErr('Please say whether you have taken the test before.');
    const marks = prev.map((x) => (x === '' ? NaN : +x)); if (taken === 'yes' && !marks.every((x) => Number.isInteger(x) && x >= 0 && x <= 45)) return setErr('Please enter both marks. Each dialogue is marked out of 45.');
    const p = { name: name.trim(), lang: l, start: today(), exam: exam || null, target, prev: taken === 'yes' ? marks : null, weak: weak || null, seed: newSeed() }, to = email.trim(); let state = null; setBusy(true);
    try {
      if (old?.token) { const r = await api({ action: 'update', token: old.token, profile: p, send: true }); setProfile({ ...r.profile, token: old.token }); state = { sent: r.emailed ? r.profile.email : null, note: r.note }; }
      else if (can && to) { await api({ action: 'create', profile: p, email: to }); setProfile({ ...p, email: to }); state = { sent: to, first: true }; }
      else setProfile(p);
      nav('/plan', { state });
    } catch (x) { setErr(x.message); setBusy(false); }
  }
  const pick = (v, set, list) => <div className="picks">{list.map(([k, t]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => set(k)}>{t}</button>)}</div>;
  return <main className="wrap form"><h1>{old ? `Change ${old.name}'s plan` : 'Make my study plan'}</h1><p className="lead">A few short questions. You get a plan for the days you have, with a direct link to every task.</p>
    {old && <p>Making a plan for somebody else? <button type="button" className="link" onClick={() => switchPerson(null)}>Add another person</button></p>}
    <form onSubmit={submit} noValidate>
      <label className="field"><b>Your first name</b><input type="text" value={name} maxLength="30" autoComplete="given-name" onChange={(e) => setName(e.target.value)} /></label>
      <label className="field" htmlFor="lang"><b>Your language</b><LangPick id="lang" value={l} set={setL} />{L && !isFull(l) && <span>For now, {L.name} has the English speaker's half only.</span>}</label>
      <label className="field"><b>When is your test?</b><span>Leave this empty if you have not booked yet.</span><input type="date" value={exam} min={today()} onChange={(e) => setExam(e.target.value)} /></label>
      <fieldset><legend>What mark do you want?</legend><p>You need 63 of 90 to pass, with at least 29 in each dialogue. We suggest 70, so that a bad moment does not cost you the test.</p>{pick(target, setTarget, TARGETS)}</fieldset>
      <fieldset><legend>Have you taken the test before?</legend><label className="opt"><input type="radio" name="taken" checked={taken === 'yes'} onChange={() => setTaken('yes')} /> Yes</label><label className="opt"><input type="radio" name="taken" checked={taken === 'no'} onChange={() => setTaken('no')} /> No, the plan should start with a test of my level</label>
        {taken === 'yes' && <div className="calc">{[0, 1].map((i) => <label key={i}>Dialogue {i + 1}, out of 45<input type="number" inputMode="numeric" min="0" max="45" value={prev[i]} onChange={(e) => setPrev(prev.map((x, k) => (k === i ? e.target.value : x)))} /></label>)}</div>}</fieldset>
      <fieldset><legend>Which direction is harder for you?</legend>{pick(weak, setWeak, [['E', `Into ${L?.name || 'my language'}`], ['L', 'Into English'], ['', 'Not sure']])}</fieldset>
      {old?.token ? <p>The new plan will also be sent to <b>{old.email}</b>.</p> : can ? <label className="field"><b>Your email</b><span>We send your plan here, with a link to every task. The link in the email also opens your plan on any device. Leave this empty to keep the plan in this browser only.</span><input type="email" value={email} maxLength="120" autoComplete="email" onChange={(e) => setEmail(e.target.value)} /></label>
        : can === false && <p className="fine">Your plan is kept in this browser. Emailed plans are not available at the moment.</p>}
      {err && <p className="pen" role="alert">{err}</p>}
      <div className="row"><button className="btn big" disabled={busy || can === null}>{busy ? 'Making your plan' : old ? 'Make the new plan' : 'Make my plan'}</button>{old && <Link to="/plan">Keep the plan I have</Link>}</div>
      <p className="fine">With an email address, we store your name, address, language, test date, marks and practice results, only to run this plan. You can delete them at any time on your plan page.</p>
    </form></main>;
}
