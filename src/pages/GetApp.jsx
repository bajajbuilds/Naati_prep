import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { install, useInstall } from '../lib/install.js';

export default function GetApp() {
  const how = useInstall();
  useEffect(() => { document.title = 'Get the app | CCL Prep'; }, []);
  return <main className="wrap"><h1>Get the app</h1><p className="lead">Put CCL Prep on your phone, tablet or computer. It opens from its own icon, in its own window, and is always up to date.</p>
    {how === 'installed' ? <p className="pen good">You are using the app now.</p> : how === 'button' && <div className="row"><button type="button" className="btn big" onClick={install}>Install the app</button></div>}
    <div className="two-col"><section><h2>iPhone and iPad</h2><ol><li>Open this page in Safari.</li><li>Tap the Share button (a square with an arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol></section>
      <section><h2>Android</h2><ol><li>Open this page in Chrome.</li><li>Open the menu (three dots).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol></section>
      <section><h2>Windows, Mac and Chromebook</h2><ol><li>Open this page in Chrome or Edge.</li><li>Click the install icon at the right of the address bar.</li><li>In Safari on a Mac, choose <b>File</b>, then <b>Add to Dock</b>.</li></ol></section></div>
    <h2>Flashcards on your lock screen</h2><p>In the app, open <Link to="/cards">Flashcards</Link> and turn on the reminders. Twice a day a word pops up, and a tap opens your set. On an iPhone this works only from the Home Screen icon, with iOS 16.4 or later.</p>
    <h2>Bring your plan with you</h2><p>If you have a plan already, the app may start empty. Copy the <b>Open my plan</b> link from your email, then paste it on the <Link to="/plan">plan page</Link> in the app.</p>
    <h2>Without a connection</h2><p>Pages you have opened before still work. Recordings need a connection.</p></main>;
}
