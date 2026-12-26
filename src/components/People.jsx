import { useNavigate } from 'react-router-dom';
import { people, person, switchPerson, useProfile } from '../lib/profile.js';

/** Lets several people use the same browser, each with their own plan and results. */
export default function People() {
  useProfile(); const nav = useNavigate(), list = people(), now = person();
  if (!list.length) return null;
  return <div className="people" role="group" aria-label="Who is practising?"><span>Who is practising?</span>{list.map((x) => <button type="button" key={x.id} aria-pressed={x.id === now} onClick={() => { switchPerson(x.id); nav('.', { replace: true, state: null }); }}>{x.profile.name}</button>)}<button type="button" className="link" onClick={() => { switchPerson(null); nav('/start'); }}>Add another person</button></div>;
}
