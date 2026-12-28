import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LangStart from '../components/LangStart.jsx';
import { ScoreTrend } from '../components/Summary.jsx';
import { DOMAINS } from '../content/kinds.js';
import { onVoices, play, stop, voicesFor } from '../lib/audio.js';
import { langOf } from '../lib/langs.js';
import { person, useLang, useProfile } from '../lib/profile.js';
import { attempts, readWords, saveAttempt, saveWord, useSaved } from '../lib/store.js';
import { plural, typeOf } from '../lib/summary.js';
import { after, inTopic, isDue, isKnown, knownIn, loadWords, makeQuiz, MIX, nextCards, TERMS, TOPICS } from '../lib/words.js';
import NotFound from './NotFound.jsx';

const EN = { code: 'en', name: 'English', speech: 'en-AU', dir: 'ltr' }, DECK = 20;
const nameFor = (t) => (t === MIX ? 'All topics' : DOMAINS[t]);

export default function Words() {
  useProfile(); const { topic, mode } = useParams(), l = useLang();
  useEffect(() => { document.title = `${topic && nameFor(topic) ? `${nameFor(topic)} vocabulary` : 'Vocabulary'} | CCL Prep`; }, [topic]);
  if ((topic && topic !== MIX && !TOPICS.includes(topic)) || (mode && !['cards', 'quiz'].includes(mode))) return <NotFound />;
  if (!l) return <main><LangStart title="Vocabulary: which language is your test in?"><p className="lead">You get {TERMS.length} terms from the topics of the CCL test, in English and in your language.</p></LangStart></main>;
  return <Loaded key={`${l}${person()}`} {...{ topic, mode }} L={langOf(l)} />;
}
/** Loads the list once for a language. The person's own words go in front of ours. */
function Loaded({ topic, mode, L }) {
  useSaved(); const [base, setBase] = useState(null), [bad, setBad] = useState(false), saved = readWords(L.code), [, again] = useState(0);
  useEffect(() => { let on = true; loadWords(L.code).then((w) => on && setBase(w)).catch(() => on && setBad(true)); const off = onVoices(() => again((n) => n + 1)); return () => { on = false; off(); stop(); }; }, []);
  if (bad) return <main className="wrap"><p className="notice">The word list did not load. Check your connection, then open this page again.</p></main>;
  if (!base) return <main><p className="loading">Loading…</p></main>;
  const all = base.map((t) => { const own = saved[t.key]?.o; return { ...t, list: t.tr, own, tr: own || t.tr }; }), p = { L, all, saved, topic, list: topic && inTopic(all, topic) };
  if (!topic) return <Topics {...p} />;
  return mode === 'cards' ? <Cards key={topic} {...p} /> : mode === 'quiz' ? <Quiz key={topic} {...p} /> : <Topic key={topic} {...p} />;
}
const Status = ({ L }) => (L.words ? <p className="fine">We wrote the {L.name} words for this site. A native speaker has not checked them yet. If you use a different word, tap “Change” and save your own.</p> : <p className="notice">There is no {L.name} word list yet. You get every English term with its meaning, and you can add the {L.name} word yourself. Your words are saved.</p>);
const Meter = ({ n, of }) => <span className="meter"><i style={{ width: `${(n / of) * 100}%` }} /></span>;

function Topics({ L, all, saved }) {
  const [q, setQ] = useState(''), f = q.trim().toLowerCase(), hits = f && all.filter((t) => t.en.toLowerCase().includes(f) || t.tr?.toLowerCase().includes(f)), known = knownIn(L.code), due = all.filter((t) => saved[t.key]?.t && isDue(saved[t.key])).length, quizzes = attempts().filter((a) => a.lang === L.code && typeOf(a) === 'words');
  return <main className="wrap"><h1>Vocabulary: English and {L.name}</h1><p className="lead">{all.length} terms from the {TOPICS.length} topics that CCL dialogues use. When you can say a term without stopping to think, you have time for the rest of the sentence.</p>
    <div className="score"><div><b>{known}</b><span>of {all.length} words known</span></div><div><b>{due}</b><span>to review now</span></div><div><b>{quizzes.length}</b><span>{quizzes.length === 1 ? 'quiz' : 'quizzes'} done</span></div></div>
    <div className="row"><Link className="btn big" to={`/words/${MIX}/cards`}>{known || due ? 'Continue with cards' : 'Start with cards'}</Link><Link className="btn ghost big" to={`/words/${MIX}/quiz`}>Take a 10-word quiz</Link></div>
    <Status L={L} />
    <label className="field find"><b>Search the list</b><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    {f ? hits.length ? <List {...{ L, saved }} list={hits} topics /> : <p>No term matches “{q}”.</p> : <><h2>Topics</h2><ul className="parts topics">{TOPICS.map((t) => { const n = knownIn(L.code, t), of = inTopic(all, t).length; return <li key={t}><h3><Link to={`/words/${t}`}>{DOMAINS[t]}</Link></h3><p>{n} of {of} known</p><Meter n={n} of={of} /></li>; })}</ul></>}
    {quizzes.length > 0 && <><ScoreTrend list={quizzes} /><p><Link to="/progress">See every result</Link></p></>}</main>;
}
function Topic({ L, topic, list, saved }) {
  const known = list.filter((t) => isKnown(saved[t.key])).length;
  return <main className="wrap"><p className="crumb"><Link to="/words">All topics</Link></p><h1>{nameFor(topic)}</h1><p className="lead">You know {known} of {plural(list.length, 'word')}.</p><Meter n={known} of={list.length} />
    <div className="row"><Link className="btn" to={`/words/${topic}/cards`}>Learn with cards</Link><Link className="btn ghost" to={`/words/${topic}/quiz`}>Take the quiz</Link></div>
    <List {...{ L, list, saved }} /><Status L={L} /></main>;
}
const Say = ({ text, lang }) => (text && voicesFor(lang).length ? <button type="button" className="say" aria-label={`Listen to ${text}`} onClick={() => play({ text, lang })}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button> : null);
const HIDE = [['', 'Show both'], ['tr', 'Hide'], ['en', 'Hide English']], SHOW = [['', 'All'], ['new', 'Still to learn'], ['known', 'Known']];

/** The list itself: English, the meaning and the other language. One side can be covered, to test yourself. */
function List({ L, list, saved, topics }) {
  const [hide, setHide] = useState(''), [show, setShow] = useState(''), [open, setOpen] = useState({}), [edit, setEdit] = useState(null);
  const rows = list.filter((t) => !show || (show === 'known') === isKnown(saved[t.key])), cover = (t, side, node) => (hide === side && !open[t.key] ? <button type="button" className="cover" onClick={() => setOpen({ ...open, [t.key]: true })}>Show</button> : node);
  return <><div className="tools"><div className="picks" role="group" aria-label="Cover one side">{HIDE.map(([k, t]) => <button type="button" key={k} aria-pressed={hide === k} onClick={() => { setHide(k); setOpen({}); }}>{k === 'tr' ? `Hide ${L.name}` : t}</button>)}</div><div className="picks" role="group" aria-label="Which words">{SHOW.map(([k, t]) => <button type="button" key={k} aria-pressed={show === k} onClick={() => setShow(k)}>{t}</button>)}</div></div>
    {!rows.length && <p>{show === 'known' ? 'No words here yet. Words count as known once you get them right on a card or in a quiz.' : 'You know every word here.'}</p>}
    <ul className="vocab">{rows.map((t) => { const k = isKnown(saved[t.key]); return <li key={t.key}>
      <div className="en">{cover(t, 'en', <><b>{t.en}</b> <Say text={t.en} lang={EN} /><span>{t.meaning}</span></>)}{topics && <span className="fine">{DOMAINS[t.topic]}</span>}</div>
      <div className="tr">{edit === t.key ? <Own {...{ t, L }} close={() => setEdit(null)} /> : cover(t, 'tr', t.tr ? <><b lang={L.speech} dir={L.dir}>{t.tr}</b> <Say text={t.tr} lang={L} /><button type="button" className="link" aria-label={`Change the ${L.name} word for ${t.en}`} onClick={() => setEdit(t.key)}>Change</button>{t.own && <span className="fine">Your word</span>}</> : <button type="button" className="link" onClick={() => setEdit(t.key)}>Add the {L.name} word</button>)}</div>
      <label className="know"><input type="checkbox" checked={k} onChange={() => saveWord(L.code, t.key, { b: k ? 0 : 1, t: Date.now() })} /><span>I know it<span className="sr">: {t.en}</span></span></label></li>; })}</ul></>;
}
function Own({ t, L, close }) {
  const [v, set] = useState(t.own || t.list || ''), save = (e) => { e.preventDefault(); const o = v.trim().slice(0, 80); saveWord(L.code, t.key, { o: o === t.list ? '' : o, ot: Date.now() }); close(); };
  return <form className="own" onSubmit={save}><input autoFocus aria-label={`Your ${L.name} word for ${t.en}`} lang={L.speech} dir={L.dir} maxLength="80" value={v} onChange={(e) => set(e.target.value)} /><button className="btn small">Save</button><button type="button" className="link" onClick={close}>Cancel</button></form>;
}

/** Twenty cards. The person says the word aloud first, then turns the card and judges it. */
function Cards({ L, topic, list, saved }) {
  const [to, setTo] = useState('tr'), [deck, setDeck] = useState(() => nextCards(list, saved, DECK).map((t) => t.key)), [i, setI] = useState(0), [turned, setTurned] = useState(false), [miss, setMiss] = useState([]), btn = useRef(null);
  const t = list.find((x) => x.key === deck[i]), start = (keys) => { setDeck(keys); setI(0); setMiss([]); setTurned(false); };
  useEffect(() => { btn.current?.focus({ preventScroll: true }); }, [i, turned]);
  const answer = (ok) => { stop(); saveWord(L.code, t.key, after(saved[t.key], ok)); if (!ok) setMiss([...miss, t.key]); setTurned(false); setI(i + 1); };
  const crumb = <p className="crumb"><Link to={topic === MIX ? '/words' : `/words/${topic}`}>{topic === MIX ? 'All topics' : nameFor(topic)}</Link></p>;
  if (!t) return <main className="wrap">{crumb}<h1>{deck.length - miss.length} of {deck.length} known</h1><p className="lead">{miss.length ? `${plural(miss.length, 'word')} to go over again. They come first next time.` : 'You knew every word. They come back in a few days, so that they stay with you.'}</p>
    <div className="row">{miss.length > 0 && <button className="btn" onClick={() => start(miss)}>Repeat those {miss.length}</button>}<button className={`btn ${miss.length ? 'ghost' : ''}`} onClick={() => start(nextCards(list, saved, DECK).map((x) => x.key))}>Next cards</button><Link className="btn ghost" to={`/words/${topic}/quiz`}>Take the quiz</Link></div>{miss.length > 0 && <List {...{ L, saved }} list={list.filter((x) => miss.includes(x.key))} />}</main>;
  const en = { text: t.en, lang: EN }, tr = { text: t.tr, lang: L }, [front, back] = to === 'tr' || !t.tr ? [en, tr] : [tr, en], Word = ({ x }) => <p className="word"><b lang={x.lang.speech} dir={x.lang.dir}>{x.text}</b> <Say {...x} /></p>;
  return <main className="wrap">{crumb}<h1 className="small">{nameFor(topic)}: card {i + 1} of {deck.length}</h1>
    {L.words && <div className="picks" role="group" aria-label="Direction">{[['tr', `English into ${L.name}`], ['en', `${L.name} into English`]].map(([k, n]) => <button type="button" key={k} aria-pressed={to === k} onClick={() => { setTo(k); setTurned(false); }}>{n}</button>)}</div>}
    <Meter n={i} of={deck.length} />
    <div className="card" aria-live="polite"><p className="fine">{DOMAINS[t.topic]}. Say it aloud in {t.tr ? back.lang.name : L.name}.</p><Word x={front} />
      {turned && <div className="answer">{back.text ? <Word x={back} /> : <p>You have not added the {L.name} word yet. <Link to={`/words/${t.topic}`}>Add it in the list</Link></p>}<p>{t.meaning}</p></div>}</div>
    <div className="row">{turned ? <><button ref={btn} className="btn big" onClick={() => answer(true)}>I knew it</button><button className="btn ghost big" onClick={() => answer(false)}>Not yet</button></> : <button ref={btn} className="btn big" onClick={() => setTurned(true)}>Show the answer</button>}</div></main>;
}

/** Ten questions, saved as a result like every other test. */
function Quiz({ L, topic, list, all, saved }) {
  const [round, setRound] = useState(0), qs = useMemo(() => makeQuiz(list, all, saved), [round]), [i, setI] = useState(0), [picked, setPicked] = useState(null), [log, setLog] = useState([]), t0 = useRef(Date.now()), next = useRef(null), q = qs[i], date = useRef(null);
  useEffect(() => { if (picked != null) next.current?.focus({ preventScroll: true }); }, [picked]);
  const pick = (o) => { if (picked != null) return; const ok = o === q.right; setPicked(o); saveWord(L.code, q.t.key, after(saved[q.t.key], ok)); setLog([...log, ok]); };
  const go = () => {
    setPicked(null); setI(i + 1); if (i + 1 < qs.length) return;
    date.current = new Date().toISOString(); saveAttempt({ date: date.current, lang: L.code, id: `words-${topic}`, mode: 'practice', scores: null, right: log.filter(Boolean).length, total: qs.length, minutes: Math.min(60, Math.max(1, Math.round((Date.now() - t0.current) / 6e4))) });
  };
  const crumb = <p className="crumb"><Link to={topic === MIX ? '/words' : `/words/${topic}`}>{topic === MIX ? 'All topics' : nameFor(topic)}</Link></p>;
  if (!q) { const right = log.filter(Boolean).length, wrong = qs.filter((_, k) => !log[k]).map((x) => x.t.key), past = attempts().filter((a) => a.lang === L.code && typeOf(a) === 'words'); return <main className="wrap">{crumb}<h1>{right} of {qs.length} correct</h1><p className="lead">{wrong.length ? 'Go over the words below, then try another quiz.' : 'Every answer was right.'} This result is saved. <Link to={`/progress/${Date.parse(date.current)}`}>Add a note to it</Link></p>
    <div className="row"><button className="btn" onClick={() => { setRound(round + 1); setI(0); setLog([]); t0.current = Date.now(); }}>Another quiz</button><Link className="btn ghost" to={`/words/${topic}/cards`}>Learn with cards</Link></div>
    {wrong.length > 0 && <><h2>Words to go over</h2><List {...{ L, saved }} list={all.filter((x) => wrong.includes(x.key))} /></>}<ScoreTrend list={past} /></main>; }
  const of = (k) => (k === 'tr' ? { lang: L.speech, dir: L.dir } : { lang: 'en' }), what = q.other === 'meaning' ? 'What does it mean?' : `What is this in ${q.other === 'tr' ? L.name : 'English'}?`;
  return <main className="wrap">{crumb}<h1 className="small">{nameFor(topic)}: question {i + 1} of {qs.length}</h1><Meter n={i} of={qs.length} /><p className="word"><b {...of(q.ask)}>{q.t[q.ask]}</b> <Say text={q.t[q.ask]} lang={q.ask === 'tr' ? L : EN} /></p><p id="what">{what}</p>
    <ul className="answers" aria-labelledby="what">{q.options.map((o) => <li key={o}><button type="button" aria-disabled={picked != null} className={picked == null ? '' : o === q.right ? 'right' : o === picked ? 'wrong' : 'off'} onClick={() => pick(o)}><span {...of(q.other)}>{o}</span>{picked != null && (o === q.right ? <em>Correct answer</em> : o === picked ? <em>Your answer</em> : null)}</button></li>)}</ul>
    <div role="status">{picked != null && <><p className={`pen ${picked === q.right ? 'good' : ''}`}>{picked === q.right ? 'Correct.' : 'Not this time.'}</p><p>{q.t.en}: {q.t.meaning}.</p></>}</div>
    {picked != null && <button ref={next} className="btn" onClick={go}>{i + 1 < qs.length ? 'Next question' : 'See my result'}</button>}</main>;
}
