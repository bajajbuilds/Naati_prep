import { useEffect, useState } from 'react';
import { KINDS } from '../content/kinds.js';
import { FLAGS, isMarked, segmentLoss } from '../lib/scoring.js';
const LEVELS = [['kept', 'Kept'], ['part', 'Partly'], ['lost', 'Lost']];

/** One segment with the recording, the source, a good answer, and buttons to mark each piece of meaning. */
export default function Mark({ x, a, L, set, open = true }) {
  // stays open after the last piece is marked, so that the delivery boxes can still be ticked
  const [shown, setShown] = useState(!!open); useEffect(() => { if (open) setShown(true); }, [open]);
  const m = a.mark || {}, en = x.seg.who === 'E', unit = (i, v) => set({ ...m, units: { ...m.units, [i]: v } }), all = (v) => set({ ...m, units: Object.fromEntries(x.seg.units.map((_, i) => [i, v])) });
  const src = en ? { lang: 'en' } : { lang: L.speech, dir: L.dir }, out = en ? { lang: L.speech, dir: L.dir } : { lang: 'en' }, loss = segmentLoss(m, a.auto);
  const body = <>
    {a.url ? <><p className="lbl">Your answer</p><audio controls src={a.url} preload="metadata" /></> : <p className="fine">{a.skipped ? 'You did not answer this segment.' : 'No recording. Mark this one from memory.'}</p>}
    {a.said && <p className="said"><b>Written down by your browser, so it may contain mistakes:</b> <span {...out}>{a.said}</span></p>}
    <div className="pair"><div><p className="lbl">What was said{en ? ' (English)' : ` (${L.name})`}</p><p {...src} className="line">{x.source}</p></div>
      <div><p className="lbl">A good answer{en ? ` (${L.name})` : ' (English)'}</p>{x.model ? <p {...out} className="line">{x.model}</p> : <p className="fine">A model answer in {L.name} is not written yet. Check your recording against the list below.</p>}</div></div>
    <div className="units"><div className="uhead"><p className="lbl">Did each piece of meaning survive?</p><button type="button" className="link" onClick={() => all('kept')}>All kept</button></div>
      {x.seg.units.map((u, i) => <div key={i} className="unit" role="radiogroup" aria-label={u}><span>{u}</span><div>{LEVELS.map(([k, t]) => <button type="button" key={k} role="radio" aria-checked={m.units?.[i] === k} className={k} onClick={() => unit(i, k)}>{t}</button>)}</div></div>)}</div>
    <div className="flags">{Object.entries(FLAGS).map(([k, t]) => <label key={k}><input type="checkbox" checked={!!m[k]} onChange={(e) => set({ ...m, [k]: e.target.checked })} />{t}</label>)}</div>
    {(a.auto?.late || a.auto?.pause || a.repeats > 0) && <p className="fine">Measured for you: {[a.auto?.late && 'you started more than five seconds after the chime', a.auto?.pause && `there was a silence of about ${Math.round(a.longest)} seconds`, a.repeats > 0 && `you repeated this segment ${a.repeats === 1 ? 'once' : `${a.repeats} times`}`].filter(Boolean).join(', ')}.</p>}
  </>;
  const head = <><b>Segment {x.seg.n}</b> <span>{en ? `English into ${L.name}` : `${L.name} into English`}. {x.seg.kinds.map((k) => KINDS[k]).join(', ')}</span><em className={isMarked(x.seg, m) ? (loss ? 'minus' : 'zero') : ''}>{isMarked(x.seg, m) ? (loss ? `−${loss}` : 'No loss') : 'To mark'}</em></>;
  return open === null ? <div className="mark solo"><p className="mhead">{head}</p>{body}</div> : <details className="mark" open={shown} onToggle={(e) => setShown(e.currentTarget.open)}><summary>{head}</summary>{body}</details>;
}
