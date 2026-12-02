import { readFile } from "node:fs/promises";
import path from "node:path";

import { cacheLife } from "next/cache";

import type { Thumb } from "@/components/nbody/ReplayViewer";
import { bodyColors, type RunInfo } from "@/lib/nbody/data";

const DIR = path.join(process.cwd(), "public", "data", "nbody");
const POINTS = 120;
const STARS = 900;

/** Small top-view SVG of every exported run, made at build time from the same data files. */
export async function loadThumbs(): Promise<Thumb[]> {
  "use cache";
  cacheLife("max");  // the data only changes with a new export and deploy
  const runs: RunInfo[] = JSON.parse(await readFile(path.join(DIR, "manifest.json"), "utf8")).runs;
  return Promise.all(
    runs.map(async (run) => {
      const buf = await readFile(path.join(DIR, run.file));
      const raw = Uint8Array.from(buf).buffer;  // aligned copy for the typed array
      const pos = run.dtype === "float32" ? new Float32Array(raw) : new Int16Array(raw);
      const unit = run.dtype === "float32" ? 1 : 32767;
      const at = (f: number, b: number, c: number) => pos[(f * run.bodies + b) * 3 + c] / unit;
      // draw in the two coordinates with the largest spread (figure-8 moves in x-z, the planets in x-y)
      const spread = [0, 1, 2].map((c) => {
        let lo = Infinity, hi = -Infinity;
        for (let i = c; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); }
        return hi - lo;
      });
      const [ca, cb] = [0, 1, 2].sort((a, b) => spread[b] - spread[a]).slice(0, 2).sort();
      const xy = (f: number, b: number) => `${at(f, b, ca).toFixed(3)} ${(-at(f, b, cb)).toFixed(3)}`;
      if (run.bodies > 50) {
        // stars at a third of the run, when the spiral arms are visible; "h0" draws a dot with round caps
        const f = Math.floor(run.frames / 3);
        const step = Math.max(1, Math.floor(run.bodies / STARS));
        const dots = [];
        for (let b = 0; b < run.bodies; b += step) dots.push(`M${xy(f, b)}h0`);
        return { id: run.id, label: run.label, group: run.group, paths: [], dots: dots.join("") };
      }
      const colors = bodyColors(run.masses);
      const stride = Math.max(1, Math.floor(run.frames / POINTS));
      const paths = colors.map((color, b) => {
        const pts = [];
        for (let f = 0; f < run.frames; f += stride) pts.push(xy(f, b));
        return { d: `M${pts.join("L")}`, color };
      });
      return { id: run.id, label: run.label, group: run.group, paths, dots: null };
    }),
  );
}
