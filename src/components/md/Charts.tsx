"use client";

import Plot, { type Series } from "@/components/md/Plot";
import { property, RESULTS } from "@/lib/md/results";

const mean = (rows: number[][]) => rows[0].map((_, i) => rows.reduce((s, r) => s + r[i], 0) / rows.length);

export function RdfChart() {
  const { r_A, g_oo, g_oh } = RESULTS.rdf;
  return (
    <Plot ariaLabel="Radial distribution functions g_OO and g_OH of the liquid" xLabel="r (Å)" yLabel="g(r)" hline={1}
          format={(v) => v.toFixed(2)} series={[
            { name: "O–O", x: r_A, y: g_oo, color: "var(--series-1)", label: "O–O" },
            { name: "O–H, other molecules", x: r_A, y: g_oh, color: "var(--series-2)", label: "O–H" },
          ]} />
  );
}

/**
 * Mean MSD of the seeds with a straight line fitted in the fit range (as in liquid_analysis.py), and a line with
 * the paper's slope through the same intercept, so the difference in D shows as a difference in slope.
 */
export function MsdChart() {
  const { lag_ps, msd_A2 } = RESULTS.msd;
  const [from, to] = RESULTS.fit_ps;
  const y = mean(msd_A2);
  const fit = lag_ps.map((t, i) => [t, y[i]]).filter(([t]) => t >= from && t <= to);
  const n = fit.length;
  const sx = fit.reduce((s, [t]) => s + t, 0);
  const sy = fit.reduce((s, [, v]) => s + v, 0);
  const sxx = fit.reduce((s, [t]) => s + t * t, 0);
  const sxy = fit.reduce((s, [t, v]) => s + t * v, 0);
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const c = (sy - slope * sx) / n;
  const d = property("D (1e-5 cm^2/s)");
  // MSD in Å², t in ps: 6 D t with D in 1e-5 cm²/s = 1e-1 Å²/ps
  const paperSlope = 6 * (d.paper ?? 0) * 0.1;
  const line = (k: number) => lag_ps.map((t) => c + k * t);
  const seeds: Series[] = msd_A2.map((m, k) => ({ name: `seed ${k + 1}`, x: lag_ps, y: m, color: "var(--faint)", width: 1, quiet: true }));
  return (
    <Plot ariaLabel="Mean squared displacement of the molecules against lag time, with this work's fit and the paper's slope"
          xLabel="lag (ps)" yLabel="MSD (Å²)" band={{ from, to, label: "fit range" }} format={(v) => v.toFixed(1)}
          series={[
            ...seeds,
            { name: `mean of ${RESULTS.seeds} runs`, x: lag_ps, y, color: "var(--series-1)" },
            { name: `fit: D = ${(slope / 0.6).toFixed(2)}`, x: lag_ps, y: line(slope), color: "var(--series-1)", dash: "5 4", width: 1.5, label: "this work" },
            { name: `paper: D = ${d.paper}`, x: lag_ps, y: line(paperSlope), color: "var(--series-2)", dash: "5 4", width: 1.5, label: "paper" },
          ]} />
  );
}

const SCALING_COLORS: Record<string, string> = {
  "all pairs": "var(--series-1)",
  "cell list": "var(--series-2)",
  "Ewald, fixed cutoff": "var(--series-3)",
  "Ewald, cutoff ~ N^(1/6)": "var(--series-4)",
  PME: "var(--series-5)",
};
const SCALING_NAMES: Record<string, string> = {
  "Ewald, fixed cutoff": "Ewald, fixed α",
  "Ewald, cutoff ~ N^(1/6)": "Ewald, balanced α",
};

export function ScalingCharts() {
  const all = RESULTS.scaling?.series ?? [];
  const panel = (names: string[], title: string) => {
    const series = all.filter((s) => names.includes(s.name)).map((s) => {
      const name = SCALING_NAMES[s.name] ?? s.name;
      return { name: `${name} (slope ${s.slope.toFixed(2)})`, x: s.n, y: s.seconds, color: SCALING_COLORS[s.name], markers: true, label: `${s.slope.toFixed(2)}` };
    });
    return (
      <div>
        <h3 className="mb-1 text-sm font-medium">{title}</h3>
        <Plot log ariaLabel={`${title}: time against number of molecules, log-log`} xLabel="molecules N" yLabel="seconds per call"
              format={(v) => (v >= 100 ? v.toFixed(0) : v.toPrecision(2))} series={series} />
      </div>
    );
  };
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {panel(["all pairs", "cell list"], "Neighbour list of the oxygens")}
      {panel(["Ewald, fixed cutoff", "Ewald, cutoff ~ N^(1/6)", "PME"], "Coulomb force, one call")}
    </div>
  );
}
