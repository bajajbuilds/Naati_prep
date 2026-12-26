/** Today in the person's own time zone, as YYYY-MM-DD. */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
