import { Link } from 'react-router-dom';
export default function NotFound() { return <main className="wrap"><h1>This page does not exist</h1><p>The address may be wrong, or the test may have changed.</p><Link className="btn" to="/practice">Go to practice</Link></main>; }
