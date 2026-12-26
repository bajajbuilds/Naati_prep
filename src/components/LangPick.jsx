import { LANGS, isFull } from '../lib/langs.js';
/** Languages with complete tests come first. */
export default function LangPick({ value, set, id }) {
  const row = (l) => <option key={l.code} value={l.code}>{l.name}{l.native !== l.name ? ` (${l.native})` : ''}</option>, full = LANGS.filter((l) => isFull(l.code)), half = LANGS.filter((l) => !isFull(l.code));
  return <select id={id} value={value || ''} onChange={(e) => set(e.target.value)}><option value="" disabled>Choose your language</option>
    <optgroup label="Complete tests, both directions">{full.map(row)}</optgroup>{half.length > 0 && <optgroup label="English into your language only, for now">{half.map(row)}</optgroup>}</select>;
}
