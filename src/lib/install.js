// Installing the site as an app. Chrome, Edge and Android offer a button. Safari needs its own menu.
import { useSyncExternalStore } from 'react';
let offer = null; const subs = new Set(), tell = () => subs.forEach((f) => f());
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; tell(); });
addEventListener('appinstalled', () => { offer = null; tell(); });
export const install = async () => { const e = offer; offer = null; await e?.prompt(); tell(); };
/** 'installed', 'button' or 'menu' */
export const useInstall = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => (installed() ? 'installed' : offer ? 'button' : 'menu'));
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { /* the site works without it */ }));
// an app that stays open for days can ask for a file that a newer version has replaced
addEventListener('vite:preloadError', (e) => { const k = 'naati-prep:reloaded'; try { if (Date.now() - (+sessionStorage.getItem(k) || 0) < 20000) return; sessionStorage.setItem(k, Date.now()); } catch { return; } e.preventDefault(); location.reload(); });
