import { useState } from 'react';
export default function CopyPrompt({ make }) {
  const [s, setS] = useState(''), [text, setText] = useState('');
  return <div><button type="button" className="btn ghost" onClick={async () => { const t = make(); try { await navigator.clipboard.writeText(t); setS('Copied.'); setText(''); } catch { setS('Your browser blocked copying. Select the text below instead.'); setText(t); } }}>Copy for marking</button> <span role="status">{s}</span>
    {text && <textarea className="promptbox" readOnly rows="8" value={text} onFocus={(e) => e.target.select()} />}</div>;
}
