import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { clock, Confirm, useLeaveWarning } from '../components/Confirm.jsx';
import Mark from '../components/Mark.jsx';
import CopyPrompt from '../components/CopyPrompt.jsx';
import { DOMAINS, KINDS } from '../content/kinds.js';
import { chime, onVoices, play, recorder, stop, unlock, voicesFor } from '../lib/audio.js';
import { drillItems, loadDialogues } from '../lib/content.js';
import { isFull, langOf } from '../lib/langs.js';
import { parseId, pickTest } from '../lib/mix.js';
import { chooseLang, lang as currentLang } from '../lib/profile.js';
import { dialogueScore, EACH, isMarked, PASS, verdict } from '../lib/scoring.js';
import { attempts, markSeen, saveAttempt, seenIds, weakKinds } from '../lib/store.js';
import { newSeed } from '../lib/today.js';
import NotFound from './NotFound.jsx';

const LIMIT = 20 * 60, Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const newTest = (l) => pickTest(l, { seen: seenIds(l), weak: weakKinds(l), avoid: (attempts()[0]?.id || '').split('-').map(Number) });

export default function Run() {
  const { lang, id, kind } = useParams(), [q] = useSearchParams(), [again, setAgain] = useState(0), L = langOf(lang);
  useEffect(() => { if (L && !currentLang()) chooseLang(lang); }, [lang]);
  if (!L) return <NotFound />;
  if (id === 'new') return <Navigate replace to={`/practice/${lang}/${newTest(lang)}`} />;
  if (kind ? !KINDS[kind] : !parseId(lang, id)) return <NotFound />;
  return <Loaded key={`${lang}/${id || kind}/${q.get('from')}/${again}`} {...{ L, id, kind, from: ['E', 'L'].includes(q.get('from')) ? q.get('from') : null }} again={() => setAgain(again + 1)} />;
}

function Loaded({ L, id, kind, from, again }) {
  const [groups, setGroups] = useState(null), [bad, setBad] = useState(false), [cfg, setCfg] = useState(null), [answers, setAnswers] = useState({}), [done, setDone] = useState(false), stream = useRef(null), full = isFull(L.code);
  const started = useRef(0), ids = kind ? null : parseId(L.code, id);
  useEffect(() => { let on = true; loadDialogues(L.code).then((all) => { if (!on) return; setGroups(kind ? [{ title: KINDS[kind], items: drillItems(all, kind, full ? from : null, newSeed()) }] : ids.map((i) => all.find((d) => d.id === i))); }).catch(() => on && setBad(true)); return () => { on = false; }; }, []);
  const release = () => { stop(); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
  useEffect(() => release, []);
  useEffect(() => { document.title = `${kind ? `Drill: ${KINDS[kind].toLowerCase()}` : ids.length === 2 ? 'Practice test' : 'One dialogue'} | CCL Prep`; }, []);
  useLeaveWarning(!!cfg && !(done && done !== 'mark'));
  if (bad) return <main className="wrap"><p className="notice">The dialogues could not be loaded. Check your connection and reload the page.</p></main>;
  if (!groups) return <p className="loading">Loading…</p>;
  const begin = async (c) => { unlock(); try { stream.current = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { stream.current = null; } if (ids) markSeen(L.code, ids); started.current = Date.now(); setCfg({ ...c, mic: !!stream.current }); };
  const items = groups.flatMap((g, gi) => g.items.map((x) => ({ ...x, gi })));
  if (cfg && done) return <Review {...{ L, id, kind, groups, items, answers, setAnswers, again, cfg, full }} minutes={Math.max(1, Math.round((Date.now() - started.current) / 60000))} saved={() => setDone('saved')} />;
  if (cfg) return <Session {...{ L, groups, items, cfg, answers, setAnswers, kind }} stream={stream.current} finish={() => { release(); setDone('mark'); }} />;
  return <Intro {...{ L, groups, kind, full, begin, from }} two={ids?.length === 2} />;
}

function Intro({ L, groups, kind, full, begin, two, from }) {
  const [text, setText] = useState(false), [, tick] = useState(0); useEffect(() => onVoices(() => tick((x) => x + 1)), []);
  const needVoice = full && from !== 'E' && !L.audio, has = voicesFor(L).length > 0;
  return <main className="wrap"><p className="crumb"><Link to="/practice">All practice</Link></p><h1>{kind ? `Drill: ${KINDS[kind].toLowerCase()}` : two ? `${L.name} practice test` : groups[0].title}</h1>
    {kind ? <p className="lead">{groups[0].items.length} segments of one kind, taken from different dialogues. <Link to={`/learn/segments#${kind}`}>Read the method first</Link></p> : two ? <ol className="briefs">{groups.map((g) => <li key={g.id}><b>{g.title}</b><span>{DOMAINS[g.domain]}. {g.brief}</span></li>)}</ol> : <p className="lead">{groups[0].brief}</p>}
    {!full && <p className="notice">The {L.name} side of the dialogues is not written yet. For now you practise the English half: you hear the English speaker and interpret into {L.name}. That is half of the real test.</p>}
    {needVoice && <p className="notice">{has ? `We have no recordings in ${L.name}, so your device's own ${L.name} voice reads those lines. Quality differs between devices.` : `We have no recordings in ${L.name}, and this browser has no ${L.name} voice. You will read those lines on screen instead. Microsoft Edge and Android phones usually have more voices.`}</p>}
    <div className="modes"><section><h2>Practice mode</h2><ul><li>Check and mark each segment straight after you say it</li><li>Repeat as often as you like, but the marks count it</li></ul><button className="btn" onClick={() => begin({ exam: false, text })}>Start practice mode</button></section>
      {!kind && <section><h2>Test mode</h2><ul><li>No pauses and no feedback until the end</li><li>One free repeat in each dialogue</li><li>{two ? '20 minutes in total' : 'The clock keeps running'}</li></ul><button className="btn" onClick={() => begin({ exam: true, text })}>Start test mode</button></section>}</div>
    <h2>Before you start</h2><ul><li>Take a pen and loose paper. Notes on a screen are not allowed in the real test.</li><li>Use your speakers, not headphones. Headsets are banned in the real test.</li><li>Speak as the person: "I have a fever", not "he says he has a fever".</li><li>Start within five seconds of the chime.</li></ul>
    {Rec && <label className="opt"><input type="checkbox" checked={text} onChange={(e) => setText(e.target.checked)} /> Write down what I say. Your browser may send the sound to its own speech service to do this.</label>}
    <p className="fine">Your browser will ask to use the microphone. Recordings stay in this tab and disappear when you close it.</p></main>;
}

function Session({ L, groups, items, cfg, stream, answers, setAnswers, finish, kind }) {
  const [i, setI] = useState(0), [state, setState] = useState(kind ? 'ready' : 'brief'), [secs, setSecs] = useState(0), [wait, setWait] = useState(0), [rate, setRate] = useState(1), x = items[i], g = groups[x.gi];
  const rec = useRef(null), sr = useRef(null), said = useRef(''), reps = useRef({}), alive = useRef(true), run = useRef(0), en = x.seg.who === 'E';
  useEffect(() => { document.body.classList.add('in-exam'); alive.current = true; return () => { alive.current = false; run.current++; stop(); rec.current?.stop(); try { sr.current?.abort(); } catch { /* gone */ } document.body.classList.remove('in-exam'); }; }, []);
  // performance time only: the clock stops on instructions, as in the real test
  const live = state === 'play' || state === 'answer' || state === 'read';
  useEffect(() => { if (!live) return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [live]);
  useEffect(() => { if (state !== 'answer') return setWait(0); const t0 = Date.now(), t = setInterval(() => setWait((Date.now() - t0) / 1000), 200); return () => clearInterval(t); }, [state]);
  const over = cfg.exam && secs >= LIMIT;

  async function hear() {
    const me = ++run.current; setState('play');
    const r = x.src || !en ? await play({ src: x.src, text: x.source, lang: L, rate: cfg.exam ? 1 : rate, gender: x.d.roles[x.seg.who][1] }) : 'failed';
    if (me !== run.current || !alive.current) return; if (r === 'failed') return setState('read');
    if (r === 'ok') answer(me);
  }
  async function answer(me = ++run.current) {
    await chime(); if (me !== run.current || !alive.current) return; said.current = '';
    if (stream) try { rec.current = recorder(stream); } catch { rec.current = null; }
    if (cfg.text && Rec) try { const s = new Rec(); s.lang = en ? L.speech : 'en-AU'; s.continuous = true; s.onresult = (e) => { said.current = [...e.results].map((y) => y[0].transcript).join(' '); }; s.onerror = () => {}; s.start(); sr.current = s; } catch { sr.current = null; }
    setState('answer');
  }
  async function endAnswer() {
    run.current++; const r = await rec.current?.stop(); rec.current = null; try { sr.current?.stop(); } catch { /* gone */ } if (sr.current) await new Promise((f) => setTimeout(f, 500)); sr.current = null;
    return { url: r?.url || null, longest: r?.longest || 0, said: said.current, repeats: reps.current[x.key] || 0, auto: r ? { late: r.first == null || r.first > 5, pause: r.longest > 5 } : {}, silent: r ? r.first == null : false };
  }
  async function submit() {
    setState('busy'); const a = await endAnswer(); if (!alive.current) return;
    if (a.silent) a.mark = { units: Object.fromEntries(x.seg.units.map((_, k) => [k, 'lost'])) };
    setAnswers((o) => ({ ...o, [x.key]: a })); if (cfg.exam) next(); else setState('check');
  }
  async function repeat() { reps.current[x.key] = (reps.current[x.key] || 0) + 1; setState('busy'); if (state === 'answer') await endAnswer(); hear(); }
  function next() { if (i + 1 >= items.length || over) return finish(); setI(i + 1); setState(!kind && items[i + 1].gi !== x.gi ? 'brief' : 'ready'); }
  // each new segment starts by itself
  useEffect(() => { if (state === 'ready') hear(); }, [state, i]);
  const used = g.items.reduce((n, y) => n + (reps.current[y.key] || 0), 0), part = g.items.findIndex((y) => y.key === x.key) + 1, a = answers[x.key];

  return <div className="exam"><header className="xbar"><strong>{kind ? KINDS[kind] : g.title}</strong><span>Segment {part} of {g.items.length}</span>{cfg.exam && <span className={`timer ${LIMIT - secs < 180 ? 'low' : ''}`} role="timer">{clock(LIMIT - secs)}</span>}
    <div className="xtools"><Confirm className="btn ghost small" ask="Stop here? Segments you have not answered count as lost." yes="Stop and mark" onYes={async () => { run.current++; stop(); if (state === 'answer') { const r = await endAnswer(); setAnswers((o) => ({ ...o, [x.key]: r })); } finish(); }}>Stop</Confirm></div></header>
    <div className="segs" aria-hidden="true">{g.items.map((y) => <i key={y.key} className={`${y.seg.who === 'E' ? 'e' : 'l'} ${y.key === x.key ? 'now' : answers[y.key] ? 'done' : ''}`} />)}</div>
    <main className="stage">
      {state === 'brief' && <div className="brief"><p className="kicker">Dialogue {x.gi + 1} of {groups.length}. {DOMAINS[g.domain]}</p><h1>{g.title}</h1><p>{g.brief}</p><p>One speaker uses English. The other uses {L.name}.</p><button autoFocus className="btn big" onClick={() => setState('ready')}>Start the dialogue</button></div>}
      {state !== 'brief' && state !== 'check' && <>
        <div className={`bubble ${en ? 'e' : 'l'} ${state === 'play' ? 'on' : ''}`}><b>{x.d.roles[x.seg.who][0]}</b><span>{en ? 'speaks English' : `speaks ${L.name}`}</span>{state === 'read' && <p lang={en ? 'en' : L.speech} dir={en ? 'ltr' : L.dir} className="line">{x.source}</p>}</div>
        <div className={`bubble you ${en ? 'l' : 'e'} ${state === 'answer' ? 'on' : ''}`}><b>You</b><span>into {en ? L.name : 'English'}</span></div>
        <p className="status" role="status">{state === 'play' ? 'Listen and take notes' : state === 'read' ? 'Read this once, take notes, then look away' : state === 'answer' ? (stream ? 'Speak now. You are being recorded' : 'Speak now') : ' '}</p>
        {state === 'answer' && <div className="five" aria-hidden="true"><i style={{ width: `${Math.max(0, 100 - wait * 20)}%` }} /></div>}
        <div className="row">{state === 'answer' && <button autoFocus className="btn big" onClick={submit}>Finish this segment</button>}{state === 'read' && <button autoFocus className="btn big" onClick={() => { setState('busy'); answer(); }}>Hide it and answer</button>}
          {(state === 'answer' || (state === 'play' && !cfg.exam)) && <button className="btn ghost" onClick={repeat}>{state === 'play' ? 'Start again' : 'Repeat the segment'}{state === 'answer' && <small> {used === 0 ? '(free once)' : '(costs marks)'}</small>}</button>}</div>
        {!cfg.exam && <label className="speed">Speed <select value={rate} onChange={(e) => setRate(+e.target.value)}><option value="0.85">Slower</option><option value="1">Normal</option><option value="1.15">Faster</option></select></label>}
        {over && <p className="pen">The 20 minutes have passed. Finish this segment and the test ends.</p>}</>}
      {state === 'check' && <div className="checkbox"><Mark open={null} {...{ x, a, L }} set={(m) => setAnswers((o) => ({ ...o, [x.key]: { ...o[x.key], mark: m } }))} /><div className="row"><button className="btn big" onClick={next}>{i + 1 < items.length ? 'Next segment' : 'See the result'}</button>{!isMarked(x.seg, a.mark) && <span className="fine">You can also mark this one at the end.</span>}</div></div>}
    </main></div>;
}

function Review({ L, id, kind, groups, items, answers, setAnswers, again, cfg, full, minutes, saved }) {
  const nav = useNavigate(), [ok, setOk] = useState(false), mins = useRef(minutes);
  const get = (x) => answers[x.key] || { skipped: true, mark: { units: Object.fromEntries(x.seg.units.map((_, k) => [k, 'lost'])) } };
  const left = items.filter((x) => !isMarked(x.seg, get(x).mark)).length, set = (x) => (m) => setAnswers((o) => ({ ...o, [x.key]: { ...get(x), mark: m } }));
  const scores = kind || left ? null : groups.map((g) => dialogueScore(g.items.map((x) => ({ seg: x.seg, ...get(x) })), { allUnits: full ? null : g.segs.reduce((n, s) => n + s.units.length, 0) })), v = scores && verdict(scores);
  const units = items.flatMap((x) => x.seg.units.map((_, k) => get(x).mark?.units?.[k])), kept = units.filter((u) => u === 'kept').length + units.filter((u) => u === 'part').length / 2;
  const byKind = {}; items.forEach((x) => x.seg.kinds.forEach((k) => { const o = (byKind[k] ||= { right: 0, total: 0 }); x.seg.units.forEach((_, n) => { const u = get(x).mark?.units?.[n]; o.total++; o.right += u === 'kept' ? 1 : u === 'part' ? 0.5 : 0; }); }));
  const worst = Object.entries(byKind).filter(([, o]) => o.right < o.total).sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total).slice(0, 3);
  useEffect(() => { scrollTo(0, 0); }, []);
  const save = () => { saveAttempt({ lang: L.code, id: kind ? `drill-${kind}` : id, mode: cfg.exam ? 'exam' : 'practice', half: !full || undefined, scores, right: Math.round(kept), total: units.length, minutes: mins.current, byKind }); setOk(true); saved(); };
  const prompt = useMemo(() => () => `You are marking a practice NAATI CCL test (English and ${L.name}). The candidate interprets each segment into the other language. Judge accuracy (omissions, additions, changed meaning), language quality and register, and delivery. Each dialogue starts with 45 marks. NAATI does not publish the cost of each error, so say that your marks are an estimate. For each segment, list the errors in order of importance and give a better version. Then give a mark out of 45 for each dialogue and the three habits to work on.\n\nThe candidate's words were written down by a browser and may contain recognition mistakes. Ignore errors that look like that.\n\n${items.map((x) => `[${x.d.title}, segment ${x.seg.n}]\nSource: ${x.source}\nReference: ${x.model || '(none)'}\nCandidate: ${get(x).said || '(no text)'}`).join('\n\n')}`, [answers]);
  return <main className="wrap review"><h1>{kind ? 'How did the drill go?' : left ? 'Now mark your answers' : v.total === undefined ? '' : 'Your result'}</h1>
    {left > 0 ? <p className="lead">Listen to each recording and decide what a listener would have understood. {left} {left === 1 ? 'segment is' : 'segments are'} still to mark.</p> : <>
      {scores ? <div className="score">{scores.length === 2 && <div><b>{v.total}</b><span>of 90. The pass mark is {PASS}</span></div>}{scores.map((s, k) => <div key={k}><b className={s < EACH ? 'low' : ''}>{s}</b><span>of 45. {groups[k].title}</span></div>)}
        {scores.length === 2 && <p className={`pen ${v.pass ? 'good' : ''}`}>{v.pass ? (v.total >= 70 ? 'A pass, with room to spare.' : 'A pass, but a narrow one. Aim for 70, because nerves cost marks.') : v.total >= PASS ? `Not a pass. The total is high enough, but each dialogue needs at least ${EACH}.` : `Not a pass yet. You need ${PASS - v.total} more marks.`}</p>}</div>
        : <div className="score"><div><b>{Math.round((kept / units.length) * 100)}%</b><span>of the meaning kept</span></div></div>}
      <p className="fine">This is an estimate from your own marking. NAATI does not publish how many marks each error costs.{!full && scores ? ' It is based on the English half only.' : ''} <Link to="/scores">How the score is worked out</Link></p>
      {worst.length > 0 && <><h2>Where the meaning was lost</h2><ul className="plain">{worst.map(([k, o]) => <li key={k}><b>{KINDS[k]}</b>: {Math.round((o.right / o.total) * 100)}% kept. <Link to={`/learn/segments#${k}`}>Method</Link>, <Link to={`/practice/${L.code}/drill/${k}`}>drill</Link></li>)}</ul></>}
      <div className="row">{ok ? <span className="pen good" role="status">Saved to your progress.</span> : <button className="btn" onClick={save}>Save this result</button>}<button className="btn ghost" onClick={again}>{kind ? 'Another 8 segments' : 'Do it again'}</button>{!kind && <button className="btn ghost" onClick={() => nav(`/practice/${L.code}/new`)}>A different test</button>}</div></>}
    {groups.map((g, gi) => <section key={gi}><h2>{g.title}</h2>{g.items.map((x) => <Mark key={x.key} {...{ x, L }} a={get(x)} set={set(x)} open={!isMarked(x.seg, get(x).mark) && x.key === items.find((y) => !isMarked(y.seg, get(y).mark))?.key} />)}</section>)}
    {items.some((x) => get(x).said) && <><h2>Get a second opinion</h2><p>Copy your answers with a marking request, and paste them into an AI assistant. It sees the written words only, not your voice.</p><CopyPrompt make={prompt} /></>}
  </main>;
}
