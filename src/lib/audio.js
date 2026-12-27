// Plays one segment: a recording if there is one, otherwise the voice for that language on the person's device.
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const norm = (s) => s.toLowerCase().replace('_', '-');
const ALIAS = { fil: ['fil', 'tl'], yue: ['yue', 'zh-hk'], zh: ['zh-cn', 'cmn'], prs: ['prs', 'fa-af'], haz: ['haz', 'prs', 'fa-af'] };
export const voicesFor = (lang) => { const a = ALIAS[lang.code] || [lang.code], v = synth?.getVoices() || []; return v.filter((x) => a.some((y) => norm(x.lang) === y || norm(x.lang).startsWith(`${y}-`))); };
/** Voices load late in some browsers, so ask again when they arrive. */
export const onVoices = (f) => { synth?.addEventListener?.('voiceschanged', f); return () => synth?.removeEventListener?.('voiceschanged', f); };

let ctx; export const audioContext = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
export function chime() {
  try { const c = audioContext(); [880, 1175].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.45); }); } catch { /* no sound */ }
  return new Promise((r) => setTimeout(r, 480));
}
const el = typeof Audio === 'undefined' ? null : new Audio();
let stopNow = null;
export function stop() { stopNow?.(); stopNow = null; }
/** Resolves 'ok', 'stopped', or 'failed' when nothing could be heard. */
export function play({ src, text, lang, rate = 1, gender = 'f' }) {
  stop();
  return new Promise((done) => {
    let over = false; const end = (r) => { if (over) return; over = true; clearTimeout(guard); el.onended = el.onerror = null; el.pause(); synth?.cancel(); done(r); }; let guard;
    stopNow = () => end('stopped');
    if (src) { el.src = src; el.playbackRate = rate; el.onended = () => end('ok'); el.onerror = () => end('failed'); el.play().catch((e) => { if (e.name !== 'AbortError') end('failed'); }); return; }
    const v = voicesFor(lang); if (!v.length) return end('failed');
    const u = new SpeechSynthesisUtterance(text); u.voice = v.find((x) => /natural|online/i.test(x.name)) || v[gender[0] === 'm' ? v.length - 1 : 0]; u.lang = u.voice.lang; u.rate = rate; u.onend = () => end('ok'); u.onerror = () => end('failed');
    guard = setTimeout(() => end('failed'), 45000); synth.speak(u);
  });
}
/** Unlocks sound on phones. Call it inside a tap. */
export function unlock() { audioContext(); el.muted = true; el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; el.play().catch(() => {}).finally(() => { el.muted = false; }); }

/** Records an answer, and measures how long it took to start and the longest silence after that. */
export function recorder(stream) {
  const chunks = [], r = new MediaRecorder(stream), c = audioContext(), src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const buf = new Float32Array(an.fftSize), t0 = performance.now(); let floor = 0.01, first = null, lastLoud = null, longest = 0, n = 0;
  const id = setInterval(() => { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const v = Math.sqrt(s / buf.length), t = (performance.now() - t0) / 1000; if (n++ < 3) floor = Math.max(0.008, Math.min(0.03, v * 2.5)); if (v > floor) { if (first == null) first = t; else longest = Math.max(longest, t - lastLoud); lastLoud = t; } }, 80);
  r.ondataavailable = (e) => e.data.size && chunks.push(e.data); r.start();
  return { stop: () => new Promise((done) => { clearInterval(id); src.disconnect(); const secs = (performance.now() - t0) / 1000, out = () => { const blob = chunks.length ? new Blob(chunks, { type: r.mimeType }) : null; done({ blob, url: blob && URL.createObjectURL(blob), secs, first, longest }); }; if (r.state === 'inactive') return out(); r.onstop = out; r.stop(); }) };
}
