"use client";

import { useState } from "react";

export type Series = {
  name: string;
  x: number[];
  y: number[];
  color: string;
  dash?: string;
  width?: number;
  /** points as markers as well as a line */
  markers?: boolean;
  /** text at the end of the line; the legend always lists the series */
  label?: string;
  /** left out of the legend and the tooltip (e.g. individual seeds behind the mean) */
  quiet?: boolean;
};

type Props = {
  series: Series[];
  xLabel: string;
  yLabel: string;
  log?: boolean;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  /** shaded x range with a caption */
  band?: { from: number; to: number; label: string };
  /** horizontal reference line */
  hline?: number;
  format?: (v: number) => string;
  ariaLabel: string;
};

const W = 520;
const H = 300;
const M = { left: 52, right: 92, top: 14, bottom: 42 };

function niceTicks(lo: number, hi: number, n = 5) {
  const step0 = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= step0) ?? step0;
  const ticks = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9 * step; t += step) ticks.push(Number(t.toPrecision(10)));
  return ticks;
}

function decades(lo: number, hi: number) {
  const ticks = [];
  for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e++) ticks.push(10 ** e);
  return ticks;
}

const sup = (e: number) => String(e).split("").map((c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]).join("");
const logTick = (v: number) => {
  const e = Math.round(Math.log10(v));
  return e >= 0 && e <= 4 ? String(10 ** e) : `10${sup(e)}`;
};

/**
 * Line chart on one y axis, with a legend, end labels and a hover readout (nearest x for shared-x lines,
 * nearest point on log axes). Colours come from the theme's --series-N variables.
 */
export default function Plot({ series, xLabel, yLabel, log, xMax, yMin, yMax, band, hline, format = (v) => v.toPrecision(3), ariaLabel }: Props) {
  const [hover, setHover] = useState<{ sx: number; sy: number; rows: { s: Series; x: number; y: number }[] } | null>(null);
  const xs = series.flatMap((s) => s.x);
  const ys = series.flatMap((s) => s.y);
  const f = log ? Math.log10 : (v: number) => v;
  const x0 = log ? Math.min(...xs) / 1.3 : 0;
  const x1 = xMax ?? (log ? Math.max(...xs) * 1.3 : Math.max(...xs));
  const y0 = yMin ?? (log ? Math.min(...ys) / 1.5 : 0);
  const y1 = yMax ?? (log ? Math.max(...ys) * 1.5 : Math.max(...ys) * 1.05);
  const px = (v: number) => M.left + ((f(v) - f(x0)) / (f(x1) - f(x0))) * (W - M.left - M.right);
  const py = (v: number) => H - M.bottom - ((f(v) - f(y0)) / (f(y1) - f(y0))) * (H - M.top - M.bottom);
  const xTicks = log ? decades(x0, x1) : niceTicks(x0, x1, 6);
  const yTicks = log ? decades(y0, y1) : niceTicks(y0, y1, 5);
  const path = (s: Series) =>
    s.x.map((x, i) => [x, s.y[i]] as const).filter(([x]) => x <= x1)
      .map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)},${py(Math.min(Math.max(y, y0), y1)).toFixed(1)}`).join("");

  const shown = series.filter((s) => !s.quiet);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    const sy = ((e.clientY - r.top) / r.height) * H;
    if (sx < M.left || sx > W - M.right) { setHover(null); return; }
    if (log) {
      let best: { s: Series; x: number; y: number; d: number } | null = null;
      for (const s of shown) s.x.forEach((x, i) => {
        const d = Math.hypot(px(x) - sx, py(s.y[i]) - sy);
        if (!best || d < best.d) best = { s, x, y: s.y[i], d };
      });
      const b = best as { s: Series; x: number; y: number; d: number } | null;
      setHover(b && b.d < 30 ? { sx: px(b.x), sy: py(b.y), rows: [b] } : null);
      return;
    }
    const rows = shown.map((s) => {
      let i = 0;
      s.x.forEach((x, k) => { if (Math.abs(px(x) - sx) < Math.abs(px(s.x[i]) - sx)) i = k; });
      return { s, x: s.x[i], y: s.y[i] };
    });
    setHover({ sx: px(rows[0].x), sy: sy, rows });
  };

  // end labels, pushed apart vertically so they do not overlap
  const ends = shown.filter((s) => s.label).map((s) => {
    const k = s.x.findLastIndex((x) => x <= x1);
    return { s, x: px(s.x[k]), y: py(Math.min(Math.max(s.y[k], y0), y1)) };
  }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 13);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" role="img" aria-label={ariaLabel}
             onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {band && (
            <g>
              <rect x={px(band.from)} width={px(band.to) - px(band.from)} y={M.top} height={H - M.top - M.bottom}
                    fill="var(--line)" opacity={0.6} />
              <text x={px(band.from) + 4} y={M.top + 11} fontSize={10} fill="var(--muted)">{band.label}</text>
            </g>
          )}
          {yTicks.map((t) => (
            <g key={`y${t}`}>
              <line x1={M.left} x2={W - M.right} y1={py(t)} y2={py(t)} stroke="var(--line)" strokeWidth={1} />
              <text x={M.left - 6} y={py(t) + 3.5} fontSize={10} fill="var(--muted)" textAnchor="end">{log ? logTick(t) : t}</text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={`x${t}`} x={px(t)} y={H - M.bottom + 15} fontSize={10} fill="var(--muted)" textAnchor="middle">{log ? logTick(t) : t}</text>
          ))}
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="var(--line-strong)" />
          {hline !== undefined && (
            <line x1={M.left} x2={W - M.right} y1={py(hline)} y2={py(hline)} stroke="var(--faint)" strokeDasharray="2 4" />
          )}
          <text x={(M.left + W - M.right) / 2} y={H - 6} fontSize={11} fill="var(--muted)" textAnchor="middle">{xLabel}</text>
          <text transform={`translate(13 ${(M.top + H - M.bottom) / 2}) rotate(-90)`} fontSize={11} fill="var(--muted)" textAnchor="middle">{yLabel}</text>

          {series.map((s) => (
            <g key={s.name}>
              <path d={path(s)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dash}
                    strokeLinejoin="round" strokeLinecap="round" />
              {s.markers && s.x.map((x, i) => (
                <circle key={i} cx={px(x)} cy={py(s.y[i])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              ))}
            </g>
          ))}
          {ends.map(({ s, x, y }) => (
            <text key={s.name} x={x + 6} y={y + 3.5} fontSize={10.5} fill="var(--fg-2)">{s.label}</text>
          ))}

          {hover && (
            <g pointerEvents="none">
              {!log && <line x1={hover.sx} x2={hover.sx} y1={M.top} y2={H - M.bottom} stroke="var(--faint)" />}
              {hover.rows.map(({ s, x, y }) => (
                <circle key={s.name} cx={px(x)} cy={py(y)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
        {hover && (
          <div className="pointer-events-none absolute rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-xs shadow-lg"
               style={{ left: `${(hover.sx / W) * 100}%`, top: `${(Math.min(hover.sy, H - 80) / H) * 100}%`,
                        transform: hover.sx > W / 2 ? "translate(calc(-100% - 10px), -50%)" : "translate(10px, -50%)" }}>
            <p className="text-faint">{xLabel.replace(/ \(.*\)$/, "")} {format(hover.rows[0].x)}</p>
            {hover.rows.map(({ s, y }) => (
              <p key={s.name} className="flex items-center gap-1.5 whitespace-nowrap text-fg">
                <span className="h-0.5 w-3" style={{ background: s.color }} />
                {s.name}: <span className="font-mono tabular-nums">{format(y)}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      {shown.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {shown.map((s) => (
            <li key={s.name} className="flex items-center gap-1.5">
              <svg width="18" height="6" aria-hidden="true">
                <line x1="1" x2="17" y1="3" y2="3" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash ? "3 3" : undefined} />
              </svg>
              {s.name}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
