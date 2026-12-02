/** Log-scale line of values (one per frame) with a cursor at the current frame. */
export function EnergyPlot({ values, cursor }: { values: number[]; cursor: number }) {
  const width = 300;
  const height = 70;
  const logs = values.map((v) => Math.log10(Math.max(v, 1e-17)));
  const hi = Math.max(...logs);
  const lo = Math.min(...logs.slice(1), hi - 1);
  const x = (i: number) => (i / Math.max(values.length - 1, 1)) * width;
  const y = (l: number) => height - 4 - ((l - lo) / (hi - lo || 1)) * (height - 8);
  const d = logs.map((l, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(Math.max(l, lo)).toFixed(1)}`).join("");
  const exponent = (l: number) => `1e${Math.round(l)}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-md bg-panel/60" role="img"
         aria-label={`energy error up to ${exponent(hi)}`}>
      <path d={d} fill="none" stroke="var(--indigo)" strokeWidth={1.2} />
      <line x1={x(cursor)} x2={x(cursor)} y1={0} y2={height} stroke="var(--gold)" strokeWidth={1} />
      <text x={4} y={11} fontSize={9} fill="var(--muted)">{exponent(hi)}</text>
      <text x={4} y={height - 4} fontSize={9} fill="var(--muted)">{exponent(lo)}</text>
    </svg>
  );
}
