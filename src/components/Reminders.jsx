import { useEffect, useState } from 'react';
import { pushInfo, pushOff, pushOn, pushState, pushSync, pushTimes } from '../lib/push.js';
import { cardPrefs } from '../lib/store.js';

export const clockText = (m) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
const range = (from, to) => Array.from({ length: (to - from) / 30 + 1 }, (_, i) => from + i * 30), TIMES = { am: ['Morning', range(300, 870), 480], pm: ['Evening', range(900, 1410), 1140] };
const Share = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2" /></svg>;

/** Switches the morning and evening reminders on. On an iPhone it first shows how to add the app. */
export default function Reminders({ lang }) {
  const [state, setState] = useState(pushState), [t, setT] = useState(() => { const x = pushTimes(); return { am: x.am, pm: x.pm }; }), [info, setInfo] = useState(null), [busy, setBusy] = useState(false), [say, setSay] = useState(''), { n } = cardPrefs();
  useEffect(() => { let on = true; pushInfo().then((i) => on && setInfo(i)); return () => { on = false; }; }, []);
  const run = (f, done) => async () => { setBusy(true); setSay(''); try { setSay((await f()) === false ? 'Reminders are on, but the first one could not be sent. Check that notifications are allowed for this app.' : done); } catch (e) { setSay(e.message); } setState(pushState()); setBusy(false); };
  const change = (k, v) => { const next = { ...t, [k]: v }; if (next.am == null && next.pm == null) return setSay('Keep at least one of the two, or turn the reminders off.'); setT(next); setSay(''); if (state === 'on') run(() => pushSync(lang, next), 'Saved.')(); };
  const times = <div className="times">{Object.entries(TIMES).map(([k, [name, list, usual]]) => <div key={k}><label className="opt"><input type="checkbox" checked={t[k] != null} disabled={busy} onChange={() => change(k, t[k] == null ? usual : null)} /><b>{name}</b></label>{t[k] != null && <select aria-label={`${name} time`} value={t[k]} disabled={busy} onChange={(e) => change(k, +e.target.value)}>{list.map((m) => <option key={m} value={m}>{clockText(m)}</option>)}</select>}</div>)}</div>;
  if (info && !info.on) return null;
  return <section className="remind"><h2>{state === 'on' ? 'Your reminders are on' : 'Get your cards on the lock screen'}</h2>
    {state === 'homescreen' ? <><p>An iPhone shows reminders only for apps on the Home Screen. This takes a minute, once:</p><ol><li>Tap <b>Share</b> <Share /> in Safari. You may need to tap the three dots first.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open <b>CCL Prep</b> from its new icon, tap <b>Flashcards</b>, and turn the reminders on.</li></ol><p className="fine">You need iOS 16.4 or later. If you came here from WhatsApp or another app, open this page in Safari first.</p></>
      : state === 'none' ? <p>This browser cannot show reminders. On a phone, <a href="/app">add the app</a> and open the flashcards there.</p>
        : state === 'blocked' ? <p>Notifications are blocked for CCL Prep. Allow them in your phone or browser settings, then open this page again. On an iPhone: Settings, Notifications, CCL Prep.</p>
          : <><p>{state === 'on' ? 'Each reminder shows one word. Tap it to open the set.' : `A reminder pops up with one word on it. Tap it, and your ${n} cards open.`}</p>{times}
            <div className="row">{state === 'on' ? <><button className="btn small" disabled={busy || !info} onClick={run(() => pushOn(info.key, lang, t), 'Sent. It should pop up in a moment.')}>Send me one now</button><button className="link" disabled={busy} onClick={run(pushOff, 'Reminders are off.')}>Turn off</button></> : <button className="btn" disabled={busy || !info} onClick={run(() => pushOn(info.key, lang, t), 'Reminders are on. The first one should pop up in a moment.')}>{busy ? 'One moment…' : 'Turn on reminders'}</button>}</div>
            <p className="fine">They arrive within about half an hour of the time you choose, and stop if you do not open the app for three weeks. No name or email needed.</p></>}
    <p role="status">{say}</p></section>;
}
