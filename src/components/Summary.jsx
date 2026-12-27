import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { langOf } from '../lib/langs.js';
import { niceDate } from '../lib/plan.js';
import { PASS } from '../lib/scoring.js';
import { dropOpen, openTests, saveNote, useSaved } from '../lib/store.js';
import { byDay, byWeek, nameOf, plural, resultText, trendText, typeOf, TYPES, valueOf } from '../lib/summary.js';
import { dayOf, today } from '../lib/today.js';
import { ColumnChart, LineChart } from './Charts.jsx';
import { clock, Confirm } from './Confirm.jsx';

export const shortDay = (iso) => niceDate(dayOf(iso), { day: 'numeric', month: 'short' });
const Tabs = ({ value, set, list, label }) => <div className="picks" role="group" aria-label={label}>{list.map(([k, t]) => <button type="button" key={k} aria-pressed={value === k} onClick={() => set(k)}>{t}</button>)}</div>;

/** The scores as a line, one kind of practice at a time, with the trend in words. list: latest first. */
export function ScoreTrend({ list, target }) {
  const has = Object.keys(TYPES).filter((t) => list.some((a) => typeOf(a) === t)), [type, setType] = useState(has[0]), t = has.includes(type) ? type : has[0]; if (!t) return null;
  const { max, unit, ticks } = TYPES[t], all = list.filter((a) => typeOf(a) === t).reverse(), some = all.slice(-20), text = trendText(all.map(valueOf), t);
  const lines = t === 'test' ? [{ v: PASS, name: `the pass mark ${PASS}` }, ...(target > PASS ? [{ v: target, name: `your target ${target}` }] : [])] : [];
  return <section><h2>Your scores <small>{unit}</small></h2>{has.length > 1 && <Tabs label="Kind of practice" value={t} set={setType} list={has.map((k) => [k, TYPES[k].name])} />}<p>{text}</p>
    <LineChart {...{ max, ticks, lines }} points={some.map((a) => ({ v: valueOf(a), date: shortDay(a.date), name: nameOf(a), text: resultText(a) }))} label={`${TYPES[t].name}, ${plural(some.length, 'result')}. ${text}`} />{lines.length > 0 && <p className="fine">Dashed {lines.length > 1 ? 'lines' : 'line'}: {lines.map((l) => l.name).join(' and ')}.</p>}</section>;
}
/** Minutes of practice for each day or week. */
export function TimeSpent({ list }) {
  const [by, setBy] = useState('day'), bars = by === 'day' ? byDay(list, today()) : byWeek(list, today()), sum = bars.reduce((n, b) => n + b.minutes, 0), what = by === 'day' ? 'the last 14 days' : 'the last 8 weeks', on = bars.filter((b) => b.n).length;
  const text = `${plural(sum, 'minute')} in ${what}. You practised on ${on} of ${bars.length} ${by === 'day' ? 'days' : 'weeks'}.`;
  return <section><h2>Your practice <small>minutes</small></h2><Tabs label="Show by" value={by} set={setBy} list={[['day', 'Day by day'], ['week', 'Week by week']]} /><p>{by === 'day' ? text : text.replace('practised on', 'practised in')}</p><ColumnChart bars={bars} label={text} />
    <details><summary>See the numbers</summary><table className="data"><thead><tr><th>{by === 'day' ? 'Day' : 'Week'}</th><th>Practices</th><th>Minutes</th></tr></thead><tbody>{bars.filter((b) => b.n).reverse().map((b) => <tr key={b.key}><td>{b.label}</td><td>{b.n}</td><td>{b.minutes}</td></tr>)}</tbody></table></details></section>;
}
/** Tests that were paused, or that still have to be marked. */
export function OpenTests({ lang }) {
  useSaved(); const list = openTests().filter((o) => !lang || o.lang === lang); if (!list.length) return null;
  return <section className="open"><h2>Continue where you left off</h2><ul className="plain">{list.map((o) => <li key={o.uid}><div><b>{nameOf(o)}</b><span>{langOf(o.lang)?.name}. {o.stage === 'mark' ? 'Finished, and waiting for your marks.' : `Segment ${o.i + 1} of ${o.keys.length}.${o.exam ? ` ${clock(20 * 60 - o.secs)} left.` : ''}`} Saved {shortDay(o.at)}.</span></div>
    <div className="row"><Link className="btn small" to={o.key}>{o.stage === 'mark' ? 'Mark it' : 'Continue'}</Link><Confirm className="btn ghost small" ask="Throw this unfinished test away? Its answers and recordings are deleted." no="Keep it" yes="Throw it away" onYes={() => dropOpen(o.key)}>Throw away</Confirm></div></li>)}</ul></section>;
}
/** The person's own words about one result. Saves by itself. */
export function Note({ a }) {
  const [text, setText] = useState(a.note || ''), [ok, setOk] = useState(false), now = useRef(text), base = useRef(a.note || ''), timer = useRef(0); now.current = text;
  // a newer note from another device replaces the one shown, unless this one is being changed
  useEffect(() => { if ((a.note || '') !== base.current) { if (now.current === base.current) setText(a.note || ''); base.current = a.note || ''; } }, [a.note]);
  const save = () => { clearTimeout(timer.current); if (now.current === base.current) return; base.current = now.current; saveNote(a.date, now.current); setOk(true); };
  useEffect(() => { addEventListener('pagehide', save); return () => { removeEventListener('pagehide', save); save(); }; }, []);
  return <div className="note"><label><b>My notes</b><span>What went well? What will you do differently next time?</span><textarea rows="4" maxLength="1000" value={text} onChange={(e) => { setText(e.target.value); setOk(false); clearTimeout(timer.current); timer.current = setTimeout(save, 700); }} onBlur={save} /></label><p role="status" className="fine">{ok ? 'Notes saved.' : 'Your notes save by themselves.'}</p></div>;
}
export const resultLink = (a) => `/progress/${Date.parse(a.date)}`;
/** Saved results, latest first. Each one opens its own page. */
export const Results = ({ list }) => { const langs = new Set(list.map((a) => a.lang)).size > 1; return <ul className="results">{list.map((a) => <li key={a.date}><Link to={resultLink(a)}><span>{shortDay(a.date)}</span><b>{nameOf(a)}{langs && <small>{langOf(a.lang)?.name}</small>}</b><em>{a.note ? 'Has notes' : ''}</em><strong>{resultText(a)}</strong></Link></li>)}</ul>; };
