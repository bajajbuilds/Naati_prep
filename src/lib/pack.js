/** Reads a language file: "@7" starts dialogue 7, then one line for each segment, in the order of dialogues.js. */
export function pack(code, text, words = null) {
  const dialogues = {}; let now;
  text.trim().split('\n').forEach((l) => { const t = l.trim(); if (!t) return; if (/^@\d+$/.test(t)) dialogues[t.slice(1)] = now = []; else now.push(t); });
  return { code, dialogues, words };
}
