import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles.css';
import App from './App.jsx';
import './lib/install.js';
import { openPersonalLink } from './lib/profile.js';
openPersonalLink();
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
