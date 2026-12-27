/** The day of a moment in the person's own time zone, as YYYY-MM-DD. */
export const dayOf = (when) => { const d = new Date(when); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const today = () => dayOf(Date.now());
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
