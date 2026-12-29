import { lazy, Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Practice from './pages/Practice.jsx';
import NotFound from './pages/NotFound.jsx';
import LangPick from './components/LangPick.jsx';
import { chooseLang, useLang } from './lib/profile.js';
import { pushSync } from './lib/push.js';

const page = (load, name = 'default') => lazy(() => load().then((m) => ({ default: m[name] })));
const learn = () => import('./pages/Learn.jsx');
const Run = page(() => import('./pages/Run.jsx')), Start = page(() => import('./pages/Start.jsx')), Plan = page(() => import('./pages/Plan.jsx')), Progress = page(() => import('./pages/Progress.jsx')), Result = page(() => import('./pages/Result.jsx')), Scores = page(() => import('./pages/Scores.jsx')), GetApp = page(() => import('./pages/GetApp.jsx')), Words = page(() => import('./pages/Words.jsx')), Cards = page(() => import('./pages/Cards.jsx'));
const Learn = page(learn, 'Learn'), Segments = page(learn, 'Segments'), Skills = page(learn, 'Skills'), Samples = page(learn, 'Samples'), TestDay = page(learn, 'TestDay');

function Layout() {
  const l = useLang();
  return <><a className="skip" href="#main">Skip to content</a>
    <header className="site"><Link to="/" className="brand">CCL Prep</Link>{l && <label className="mylang"><span>Test language</span><LangPick value={l} set={chooseLang} /></label>}<nav aria-label="Main"><NavLink to="/" end>Home</NavLink><NavLink to="/words">Vocabulary</NavLink><NavLink to="/cards">Flashcards</NavLink><NavLink to="/practice">Tests</NavLink><NavLink to="/learn">Learn</NavLink><NavLink to="/plan">My plan</NavLink><NavLink to="/progress">Results</NavLink><NavLink to="/scores">Test guide</NavLink></nav></header>
    <div id="main"><Suspense fallback={<p className="loading">Loading…</p>}><Outlet /></Suspense></div>
    <footer className="site"><p><Link to="/app">Get the app</Link></p><p>All dialogues, answers and explanations are original and were written for this site to match the published format. The people in them are invented. The voices are computer-generated. The dialogues are for language practice, so do not use them as medical, legal, financial or migration advice.</p><p>This is an independent study site. It is not connected with or approved by NAATI. Scores are estimates.</p></footer></>;
}
export default function App() {
  const { pathname, hash } = useLocation(), nav = useNavigate(), l = useLang();
  // a tap on a reminder while the app is open (see sw.js)
  useEffect(() => { const sw = navigator.serviceWorker, f = (e) => { if (/^\/cards(\/|\?|$)/.test(e.data?.go || '')) nav(e.data.go); }; sw?.addEventListener('message', f); return () => sw?.removeEventListener('message', f); }, []);
  useEffect(() => { pushSync(l).catch(() => {}); }, [l]);
  useEffect(() => { if (!hash) { scrollTo(0, 0); return; } let n = 0; const id = setInterval(() => { const e = document.getElementById(hash.slice(1)); if (e || n++ > 20) { clearInterval(id); e?.scrollIntoView(); } }, 100); return () => clearInterval(id); }, [pathname, hash]);
  return <Routes><Route element={<Layout />}>
    <Route index element={<Home />} /><Route path="start" element={<Start />} /><Route path="plan" element={<Plan />} /><Route path="app" element={<GetApp />} />
    <Route path="practice" element={<Practice />} /><Route path="practice/:lang/drill/:kind" element={<Run />} /><Route path="practice/:lang/:id" element={<Run />} />
    <Route path="learn" element={<Learn />} /><Route path="learn/segments" element={<Segments />} /><Route path="learn/skills" element={<Skills />} /><Route path="learn/samples" element={<Samples />} /><Route path="learn/test-day" element={<TestDay />} />
    <Route path="words" element={<Words />} /><Route path="words/:topic" element={<Words />} /><Route path="words/:topic/:mode" element={<Words />} /><Route path="cards" element={<Cards />} /><Route path="cards/:slot" element={<Cards />} /><Route path="scores" element={<Scores />} /><Route path="progress" element={<Progress />} /><Route path="progress/:at" element={<Result />} /><Route path="*" element={<NotFound />} />
  </Route></Routes>;
}
