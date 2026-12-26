import { useEffect, useRef } from 'react';
export const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, Math.floor(s)) % 60).padStart(2, '0')}`;
/** Two-step button, so one stray click cannot end a test or delete something. */
export function Confirm({ children, ask, yes, no = 'Keep going', onYes, className = 'btn' }) {
  const ref = useRef(null);
  return <><button type="button" className={className} onClick={() => ref.current.showModal()}>{children}</button>
    <dialog ref={ref} className="dialog"><p>{ask}</p><div className="row"><button type="button" className="btn ghost" onClick={() => ref.current.close()}>{no}</button><button type="button" className="btn" onClick={() => { ref.current.close(); onYes(); }}>{yes}</button></div></dialog></>;
}
export function useLeaveWarning(on) { useEffect(() => { if (!on) return; const f = (e) => { e.preventDefault(); e.returnValue = ''; }; addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f); }, [on]); }
