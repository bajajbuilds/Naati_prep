import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doneTasks, setDone, profile } from '../lib/profile.js';
import { attempts } from '../lib/store.js';
import { dayOf } from '../lib/today.js';

/** Tasks that are ticked, or that are exams with a saved result since the plan began. */
export function useDone() {
  const [keys, set] = useState(doneTasks);
  const from = profile()?.start, tries = attempts();
  const is = (t) => keys[t.key] ?? ((t.kind === 'exam' || t.kind === 'drill' || t.kind === 'words') && tries.some((a) => a.lang === t.lang && a.id === t.id && dayOf(a.date) >= from));
  return [is, (t) => { const k = { ...keys, [t.key]: !is(t) }; set(k); setDone(k); }];
}

export function Tasks({ day, is, toggle }) {
  return <ul className="todo">{day.tasks.map((t) => <li key={t.key} className={is(t) ? 'done' : ''}>{t.to ? <><input type="checkbox" aria-label={`Done: ${t.text}`} checked={!!is(t)} onChange={() => toggle(t)} /><Link to={t.to}>{t.text}</Link><span>{t.mins} min</span></> : <p>{t.text}</p>}</li>)}</ul>;
}
