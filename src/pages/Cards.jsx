import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import LangStart from '../components/LangStart.jsx';
import Reminders from '../components/Reminders.jsx';
import TodayCards from '../components/TodayCards.jsx';
import { DOMAINS } from '../content/kinds.js';
import { onVoices, play, stop, voicesFor } from '../lib/audio.js';
import { cardDays, deckName, EN, knownCards, loadCards, makeSet, RATE, rate, sides } from '../lib/cards.js';
import { langOf } from '../lib/langs.js';
import { person, useLang, useProfile } from '../lib/profile.js';
import { pushSync } from '../lib/push.js';
import { CARD_SIZES, cardPrefs, dropSet, openSets, readWords, saveAttempt, saveCardPrefs, saveSet, saveWord, useSaved } from '../lib/store.js';
import { plural } from '../lib/summary.js';
import { today } from '../lib/today.js';
import { TOPICS } from '../lib/words.js';
import NotFound from './NotFound.jsx';

export default function Cards() {
  useProfile(); const { slot } = useParams(), l = useLang(), name = slot && deckName(slot), [cards, setCards] = useState(null), [bad, setBad] = useState(false), who = `${l}${person()}`;
  useEffect(() => { document.title = `${name || 'Flashcards'} | CCL Prep`; }, [name]);
  useEffect(() => { if (!l) return; let on = true; setCards(null); loadCards(l).then((c) => on && setCards({ who, list: c })).catch(() => on && setBad(true)); return () => { on = false; }; }, [who]);
  if (slot && !name) return <NotFound />;
  if (!l) return <main><LangStart title="Flashcards: which language is your test in?"><p className="lead">Words, dialogue lines and test tips on cards, a few minutes at a time.</p></LangStart></main>;
  if (bad) return <main className="wrap"><p className="notice">The cards did not load. Check your connection, then open this page again.</p></main>;
  if (cards?.who !== who) return <main><p className="loading">Loading…</p></main>;
  return slot ? <Play key={`${who}${slot}`} {...{ slot, name }} L={langOf(l)} cards={cards.list} /> : <Overview L={langOf(l)} cards={cards.list} />;
}

function Overview({ L, cards }) {
  useSaved(); const saved = readWords(L.code), p = cardPrefs(), { total } = cardDays(L.code), decks = [['lines', 'line'], ['tips', 'tip'], ...TOPICS.map((t) => [t, 'word'])], set = (v) => { saveCardPrefs(v); pushSync(L.code).catch(() => {}); };
  return <main className="wrap cardhome"><h1>Flashcards: English and {L.name}</h1><p className="lead">{p.n} in the morning, {p.n} in the evening. Tap a card to turn it, then swipe to the next one.</p>
    <TodayCards lang={L.code} /><Reminders lang={L.code} />
    <h2>Choose a deck</h2><ul className="parts topics">{decks.map(([d, kind]) => { const list = cards.filter((c) => c.kind === kind && (kind !== 'word' || c.topic === d)), k = knownCards(list, saved); return list.length > 0 && <li key={d}><h3><Link to={`/cards/${d}`}>{deckName(d)}</Link></h3><p>{k} of {list.length} known</p><span className="meter"><i style={{ width: `${(k / list.length) * 100}%` }} /></span></li>; })}</ul>
    {!L.words && <p className="notice">There is no {L.name} word list or dialogue yet. The cards show each English word with its meaning. If you <Link to="/words">add your own {L.name} words</Link>, they appear on the cards.</p>}
    <h2>Your sets</h2><div className="tools"><div><p id="size">Cards in a set</p><div className="picks" role="group" aria-labelledby="size">{CARD_SIZES.map((n) => <button key={n} type="button" aria-pressed={p.n === n} onClick={() => set({ n })}>{n}</button>)}</div></div>
      {L.words && <div><p id="first">Words start in</p><div className="picks" role="group" aria-labelledby="first">{[['en', 'English'], ['tr', L.name]].map(([k, t]) => <button key={k} type="button" aria-pressed={p.first === k} onClick={() => set({ first: k })}>{t}</button>)}</div></div>}</div>
    <p className="fine">A daily set mixes words, lines from the dialogues and one test tip. Hard cards come back first, medium ones the next day, and easy ones after three days or more. {total > 0 && <>You have done {plural(total, 'card')} so far. <Link to="/progress">See your results</Link></>}</p></main>;
}

const Face = ({ how }) => <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true"><circle cx="24" cy="24" r="21" /><g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{how === 'easy' ? <path d="M13 20q3-4 6 0m10 0q3-4 6 0" /> : <path d="M16.5 19v1.5m15-1.5v1.5" />}{how === 'hard' ? <path d="M16 34q8-8 16 0" /> : how === 'ok' ? <path d="M16 31q8 4 16 0" /> : <path d="M14 28h20q-2 9-10 9t-10-9z" />}</g></svg>;
const Sound = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const FAR = 90, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One set, on the whole screen. Every answer is saved at once, so the app can be closed at any card. */
function Play({ L, slot, name, cards }) {
  const [q] = useSearchParams(), nav = useNavigate(), { n, first } = cardPrefs(), daily = slot === 'am' || slot === 'pm', find = (k) => cards.find((c) => c.key === k);
  const fresh = (keys) => ({ lang: L.code, slot, date: today(), keys: keys || makeSet(cards, readWords(L.code), slot, n, q.get('w')), i: 0, r: [], ms: 0 });
  const [s, setS] = useState(() => { const o = openSets().find((x) => x.lang === L.code && x.slot === slot && x.date === today() && x.keys.every(find)); return o || fresh(); });
  const [turned, setTurned] = useState(false), [drag, setDrag] = useState(null), [gone, setGone] = useState(null), [result, setResult] = useState(null), [, voices] = useState(0), from = useRef(null), moved = useRef(false), at = useRef(Date.now()), timer = useRef(0), box = useRef(null);
  const c = find(s.keys[s.i]);
  useEffect(() => { document.body.classList.add('in-cards'); navigator.clearAppBadge?.().catch(() => {}); const off = onVoices(() => voices((x) => x + 1)); return () => { document.body.classList.remove('in-cards'); off(); stop(); clearTimeout(timer.current); }; }, []);
  useEffect(() => { box.current?.scrollTo(0, 0); }, [s.i, turned]);
  const begin = (keys) => { setResult(null); setS(fresh(keys)); setTurned(false); at.current = Date.now(); };
  // the card leaves the screen first, then the next one comes
  const answer = (how, way = how === 'hard' ? -1 : 1) => {
    if (gone || !c) return; stop(); const was = readWords(L.code)[c.key]; setGone(way); setDrag(null);
    timer.current = setTimeout(() => {
      const now = Date.now(), next = { ...s, i: s.i + 1, r: [...s.r, { how, b: was?.b || 0 }], ms: s.ms + Math.min(60000, now - at.current) }; at.current = now;
      saveWord(L.code, c.key, rate(was, how, now)); setGone(null); setTurned(false);
      if (next.i < next.keys.length) { setS(next); if (!s.again) saveSet(next); return; }
      if (!s.again) { const date = new Date().toISOString(); saveAttempt({ date, lang: L.code, id: `cards-${slot}`, mode: 'practice', scores: null, right: next.r.filter((x) => x.how !== 'hard').length, total: next.keys.length, minutes: Math.max(1, Math.round(next.ms / 6e4)) }); }
      dropSet(L.code, slot); setS(next); setResult(next);
    }, still() ? 0 : 190);
  };
  const back = () => { if (!s.i || gone) return; const k = s.keys[s.i - 1], r = s.r[s.i - 1], prev = { ...s, i: s.i - 1, r: s.r.slice(0, -1) }; stop(); saveWord(L.code, k, { b: r.b, t: Date.now() }); setS(prev); if (!s.again) saveSet(prev); setTurned(false); };
  useEffect(() => { const f = (e) => { if (e.target.closest?.('input,select') || result) return; if (e.key === 'ArrowRight') answer('easy'); else if (e.key === 'ArrowLeft') answer('hard'); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const bar = <header className="playbar"><button type="button" className="shut" aria-label="Close the cards" onClick={() => nav('/cards')}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg></button><h1>{s.again ? 'Hard cards again' : name}</h1><span>{Math.min(s.i + 1, s.keys.length)} of {s.keys.length}</span></header>, meter = <span className="meter"><i style={{ width: `${(s.i / s.keys.length) * 100}%` }} /></span>;
  if (result) { const hard = result.keys.filter((_, i) => result.r[i].how === 'hard'), ok = result.keys.length - hard.length; return <main className="play">{bar}{meter}<div className="playend"><p className="big">{ok} of {result.keys.length}</p><p className="lead">{hard.length ? `${plural(hard.length, 'card')} to go over. ${hard.length === 1 ? 'It comes' : 'They come'} first in your next set.` : 'You knew every card.'}</p>
    <div className="col">{hard.length > 0 && <button className="btn big" onClick={() => { begin(hard); setS((x) => ({ ...x, again: true })); }}>Go over {hard.length === 1 ? 'it' : `those ${hard.length}`} now</button>}{daily ? <Link className="btn ghost big" to="/cards/more">{n} extra cards</Link> : <button className="btn ghost big" onClick={() => begin()}>More cards</button>}<Link className="btn ghost big" to="/cards">Finish</Link></div></div></main>; }
  const [front, rear] = sides(c, first), face = turned ? rear : front, long = face.text.length > 60, canHear = (x) => x.src || voicesFor(x.lang).length > 0, dx = gone ? gone * 520 : drag || 0;
  const hear = () => play({ src: face.src, text: face.text, lang: face.lang, gender: c.gender }), show = c.kind === 'word' && c.use && (turned || front.lang === EN), use = show && c.use.split('*');
  const down = (e) => { if (e.button || e.target.closest('.hear')) return; from.current = [e.clientX, e.clientY]; moved.current = false; };
  const move = (e) => { if (!from.current) return; const x = e.clientX - from.current[0]; if (!moved.current && Math.abs(x) > 8) { moved.current = true; e.currentTarget.setPointerCapture(e.pointerId); } if (moved.current) setDrag(x); };
  const up = () => { if (!from.current) return; from.current = null; if (moved.current && Math.abs(drag) > FAR) answer(drag > 0 ? 'easy' : 'hard'); else setDrag(null); };
  return <main className="play">{bar}{meter}<div className="playarea" ref={box}>
    <div className="stack"><i /><i /><div key={`${s.i}${s.again}`} className={`flash k-${c.kind} ${turned ? 'turned' : ''} ${drag == null ? 'ease' : ''}`} style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 22}deg)` : undefined, opacity: gone ? 0 : 1 }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null; setDrag(null); }} onClick={(e) => { if (!moved.current && !e.target.closest('.hear')) { stop(); setTurned(!turned); } }}>
      {Math.abs(dx) > 30 && <span className={`sway ${dx > 0 ? 'right' : 'left'}`}>{dx > 0 ? 'I know it' : 'Not yet'}</span>}
      <p className="tag">{c.label}</p>{canHear(face) && <button type="button" className="hear" aria-label="Listen" onClick={hear}><Sound /></button>}
      <div aria-live="polite"><p className={long ? 'text long' : 'text'} lang={face.lang.speech} dir={face.lang.dir}>{face.text}</p>{turned && c.kind === 'word' && rear.text !== c.meaning && <p className="gloss">{front.lang === EN ? c.en.text : front.text}: {c.meaning}</p>}</div>
      <p className="hint">{turned ? 'Tap to turn it back' : c.kind === 'tip' ? 'Tap for the answer' : rear.lang === EN ? (c.tr || c.kind !== 'word' ? 'Say it in English, then tap' : 'Say what it means, then tap') : `Say it in ${L.name}, then tap`}</p></div></div>
    {use && <div className="use"><b>Word in use</b><p>{use[0]}<em>{use[1]}</em>{use[2]}</p></div>}
    {turned && c.units && <div className="use"><b>Keep every piece</b><ul>{c.units.map((u) => <li key={u}>{u}</li>)}</ul></div>}
    {turned && c.signals && <div className="use"><b>Listen for</b><ul>{c.signals.map((u) => <li key={u}>{u}</li>)}</ul></div>}</div>
    <footer className="playfoot">{turned ? <div className="faces" role="group" aria-label="How well did you know it?">{Object.entries(RATE).map(([k, t]) => <button key={k} type="button" className={k} onClick={() => answer(k)}><Face how={k} />{t}</button>)}</div> : <button className="btn big" onClick={() => setTurned(true)}>Show the answer</button>}
      <p className="fine">{s.i > 0 ? <button type="button" className="link" onClick={back}>Back one card</button> : <>Swipe right if you know it, left if not yet.</>}</p></footer></main>;
}
