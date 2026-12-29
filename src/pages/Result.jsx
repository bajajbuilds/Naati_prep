import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Note, resultLink } from '../components/Summary.jsx';
import { KINDS } from '../content/kinds.js';
import { loadDialogues } from '../lib/content.js';
import { langOf } from '../lib/langs.js';
import { niceDate } from '../lib/plan.js';
import { useProfile } from '../lib/profile.js';
import { EACH, PASS, verdict } from '../lib/scoring.js';
import { attempts, useSaved } from '../lib/store.js';
import { kindsOf, nameOf, plural, typeOf, valueOf } from '../lib/summary.js';
import { dayOf } from '../lib/today.js';
const MARK = { k: 'Kept', p: 'Partly', l: 'Lost' };

/** One result from the past: the score, the person's notes, and each segment with what was kept or lost. */
export default function Result() {
  useProfile(); useSaved(); const { at } = useParams(), all = attempts(), n = all.findIndex((a) => Date.parse(a.date) === +at), a = all[n], [items, setItems] = useState(null);
  useEffect(() => { document.title = 'One result | CCL Prep'; if (!a?.marks) return; let on = true; loadDialogues(a.lang).then((d) => on && setItems(d.flatMap((x) => x.items))).catch(() => {}); return () => { on = false; }; }, [at]);
  if (!a) return <main className="wrap"><h1>This result is not here</h1><p>It may belong to somebody else who uses this browser, or it was deleted. <Link to="/progress">See all results</Link></p></main>;
  const L = langOf(a.lang), type = typeOf(a), v = a.scores?.length === 2 && verdict(a.scores), kinds = kindsOf([a]), cards = type === 'cards', words = type === 'words' || cards, drill = type === 'drill' || words, before = all.slice(n + 1).find((b) => b.lang === a.lang && typeOf(b) === type), diff = before && valueOf(a) - valueOf(before), names = drill ? [] : nameOf(a).split('; ');
  const rows = items && Object.entries(a.marks).map(([k, m]) => [items.find((x) => x.key === k), m]).filter(([x]) => x);
  return <main className="wrap"><p className="crumb"><Link to="/progress">All results</Link></p><h1>{nameOf(a)}</h1>
    <p className="lead">{niceDate(dayOf(a.date), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}. {[L.name, !words && (a.mode === 'exam' ? 'test mode' : 'practice mode'), a.minutes != null && plural(a.minutes, 'minute'), a.pauses > 0 && `paused ${a.pauses === 1 ? 'once' : `${a.pauses} times`}`, a.half && 'English half only'].filter(Boolean).join(', ')}.</p>
    <div className="score">{v && <div><b>{v.total}</b><span>of 90. The pass mark is {PASS}</span></div>}{a.scores ? a.scores.map((s, k) => <div key={k}><b className={s < EACH ? 'low' : ''}>{s}</b><span>of 45. {names[k]}</span></div>) : <div><b>{valueOf(a)}%</b><span>{words ? cards ? `known: ${a.right} of ${a.total} cards` : `correct: ${a.right} of ${a.total} words` : 'of the meaning kept'}</span></div>}</div>
    {before && <p>{diff === 0 ? 'The same as' : `${Math.abs(diff)} ${drill ? 'percentage ' : ''}${drill ? (Math.abs(diff) === 1 ? 'point' : 'points') : Math.abs(diff) === 1 ? 'mark' : 'marks'} ${diff > 0 ? 'more' : 'less'} than`} <Link to={resultLink(before)}>the one before</Link>.</p>}
    <Note key={a.date} a={a} />
    {kinds.length > 0 && <><h2>Meaning kept, by kind of segment</h2><table className="data kinds"><tbody>{kinds.map((o) => <tr key={o.k}><th scope="row"><Link to={`/practice/${a.lang}/drill/${o.k}`}>{KINDS[o.k]}</Link></th><td>{o.pct}%</td><td><span className="meter"><i style={{ width: `${o.pct}%` }} /></span></td></tr>)}</tbody></table></>}
    {words ? null : !a.marks ? <p className="fine">The segments of this result are only on the device where you did the test.</p> : rows && <><h2>Your marks, segment by segment</h2>{rows.map(([x, m]) => { const lost = [...m].filter((c) => c !== 'k').length, en = x.seg.who === 'E', src = en ? { lang: 'en' } : { lang: L.speech, dir: L.dir }, out = en ? { lang: L.speech, dir: L.dir } : { lang: 'en' };
      return <details key={x.key} className="mark"><summary><b>Segment {x.seg.n}</b> <span>{en ? `English into ${L.name}` : `${L.name} into English`}. {x.seg.kinds.map((k) => KINDS[k]).join(', ')}</span><em className={lost ? 'minus' : 'zero'}>{lost ? `${lost} of ${m.length} not fully kept` : 'All kept'}</em></summary>
        <div className="pair"><div><p className="lbl">What was said</p><p {...src} className="line">{x.source}</p></div><div><p className="lbl">A good answer</p>{x.model ? <p {...out} className="line">{x.model}</p> : <p className="fine">Not written yet in {L.name}.</p>}</div></div>
        <ul className="plain">{x.seg.units.map((u, i) => <li key={i} className="kept"><span>{u}</span><b className={m[i]}>{MARK[m[i]]}</b></li>)}</ul></details>; })}</>}
    <div className="row"><Link className="btn" to={cards ? `/cards/${a.id.slice(6)}` : words ? `/words/${a.id.slice(6)}/quiz` : drill ? `/practice/${a.lang}/drill/${a.id.slice(6)}` : `/practice/${a.lang}/${a.id}`}>{cards ? 'Do more cards' : words ? 'Do this quiz again' : 'Do this one again'}</Link></div></main>;
}
