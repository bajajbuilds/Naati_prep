import { Link } from 'react-router-dom';
import { cardDays, SETS, setNow } from '../lib/cards.js';
import { cardPrefs, openSets, useSaved } from '../lib/store.js';
import { plural } from '../lib/summary.js';
import { today } from '../lib/today.js';

/** Today's two sets: ready, half done or finished. */
export default function TodayCards({ lang }) {
  useSaved(); const { n } = cardPrefs(), { row, today: done } = cardDays(lang), open = openSets().filter((s) => s.lang === lang && s.date === today()), now = setNow();
  return <><ul className="sets">{Object.entries(SETS).map(([k, name]) => { const d = done.find((a) => a.id === `cards-${k}`), o = !d && open.find((s) => s.slot === k), main = !d && (k === now || o); return <li key={k}><Link to={d ? '/cards/more' : `/cards/${k}`} className={d ? 'done' : main ? 'now' : ''}><b>{name}</b><span>{d ? `Done. You knew ${d.right} of ${d.total}` : o ? `Card ${o.i + 1} of ${o.keys.length}` : `${n} cards`}</span><em>{d ? 'Do extra cards' : o ? 'Continue' : 'Start'}</em></Link></li>; })}</ul>
    {row > 1 && <p>{plural(row, 'day')} in a row with flashcards.</p>}</>;
}
