import { useEffect, useRef, useState } from 'react';
const H = 230, T = 22, B = 30, L = 38, R = 26;

/** The drawing gets the real width, so that its text stays readable on a phone. */
function Frame({ n, xAt, tip, label, children }) {
  const box = useRef(null), [w, setW] = useState(0), [i, setI] = useState(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width))); o.observe(box.current); return () => o.disconnect(); }, []);
  const near = (e) => { const x = e.clientX - box.current.getBoundingClientRect().left; let best = 0; for (let k = 1; k < n; k++) if (Math.abs(xAt(k, w) - x) < Math.abs(xAt(best, w) - x)) best = k; setI(best); };
  const key = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setI((k) => Math.max(0, Math.min(n - 1, (k ?? n - 1) + (k == null ? 0 : d)))); } };
  const at = i != null && i < n ? i : null, x = at == null ? 0 : xAt(at, w);
  return <div className="chart" ref={box} tabIndex="0" role="group" aria-label={`${label} Use the left and right arrow keys to read each value.`} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setI(null)} onKeyDown={key} onBlur={() => setI(null)}>
    {w > 0 && <svg width={w} height={H} aria-hidden="true">{children(w, at)}</svg>}
    <div className="tip" role="status" hidden={at == null} style={{ left: Math.max(90, Math.min(w - 90, x)) }}>{at != null && tip(at)}</div></div>;
}
const Grid = ({ w, ticks, y }) => ticks.map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className={v ? 'grid' : 'axis'} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g>);

/** points: [{ v, date, name, text }], oldest first. lines: [{ v, name }] are marks to reach. The page names them under the chart, where they cannot cover the results. */
export function LineChart({ points, max, ticks, lines = [], label }) {
  const n = points.length, y = (v) => T + (1 - v / max) * (H - T - B), xAt = (k, w) => (n === 1 ? (L + w - R) / 2 : L + 12 + (k * (w - L - R - 24)) / (n - 1));
  return <Frame {...{ n, xAt, label }} tip={(k) => <><b>{points[k].text}</b><span>{points[k].date}</span><span>{points[k].name}</span></>}>{(w, at) => <>
    <Grid {...{ w, ticks, y }} />
    {lines.map((l) => <line key={l.name} x1={L} x2={w - R} y1={y(l.v)} y2={y(l.v)} className="goal" />)}
    {at != null && <line x1={xAt(at, w)} x2={xAt(at, w)} y1={T} y2={H - B} className="axis" />}
    <polyline points={points.map((p, k) => `${xAt(k, w)},${y(p.v)}`).join(' ')} className="series" />
    {points.map((p, k) => <circle key={k} cx={xAt(k, w)} cy={y(p.v)} r={k === at ? 6 : 4.5} className="dot" />)}
    <text x={xAt(n - 1, w)} y={y(points[n - 1].v) - 12} textAnchor="middle" className="val halo">{points[n - 1].v}</text>
    <text x={n === 1 ? xAt(0, w) : L} y={H - 8} textAnchor={n === 1 ? 'middle' : 'start'}>{points[0].date}</text>{n > 1 && points[n - 1].date !== points[0].date && <text x={w - R} y={H - 8} textAnchor="end">{points[n - 1].date}</text>}</>}</Frame>;
}
/** bars: [{ label, short, minutes, n }], oldest first. */
export function ColumnChart({ bars, label }) {
  const n = bars.length, most = Math.max(30, ...bars.map((b) => b.minutes)), step = [10, 15, 30, 60, 120, 300, 600].find((s) => most / s <= 4) || 1200, max = Math.ceil(most / step) * step, ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const y = (v) => T + (1 - v / max) * (H - T - B), band = (w) => (w - L - R) / n, xAt = (k, w) => L + band(w) * (k + 0.5), best = bars.reduce((a, b, k) => (b.minutes > bars[a].minutes ? k : a), 0);
  return <Frame {...{ n, xAt, label }} tip={(k) => <><b>{bars[k].minutes} min</b><span>{bars[k].label}</span><span>{bars[k].n} {bars[k].n === 1 ? 'practice' : 'practices'}</span></>}>{(w, at) => { const bw = Math.min(24, band(w) - 2); return <>
    <Grid {...{ w, ticks, y }} />
    {bars.map((b, k) => { if (!b.minutes) return null; const x = xAt(k, w) - bw / 2, h = H - B - y(b.minutes), r = Math.min(4, h, bw / 2); return <path key={k} className={`col ${at != null && at !== k ? 'dim' : ''}`} d={`M${x} ${H - B}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />; })}
    {bars[best].minutes > 0 && <text x={xAt(best, w)} y={y(bars[best].minutes) - 6} textAnchor="middle" className="val halo">{bars[best].minutes}</text>}
    <text x={L} y={H - 8}>{bars[0].short}</text><text x={w - R} y={H - 8} textAnchor="end">{bars[n - 1].short}</text></>; }}</Frame>;
}
