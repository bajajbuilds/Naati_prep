// Upstash Redis over its REST interface. The free database is shared with other sites, so every key here starts with "naati:".
const url = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const key = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export const hasStore = () => !!(url() && key());
export async function redis(...commands) {
  const r = await fetch(`${url()}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${key()}`, 'content-type': 'application/json' }, body: JSON.stringify(commands) });
  if (!r.ok) throw new Error(`Redis answered ${r.status}`);
  return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; });
}
/** Counts one use and says whether the limit has been passed. */
export async function overLimit(name, max, seconds) {
  const [n] = await redis(['INCR', `naati:limit:${name}`], ['EXPIRE', `naati:limit:${name}`, seconds, 'NX']);
  return n > max;
}
