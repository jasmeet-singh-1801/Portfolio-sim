"use client";

import { useEffect, useRef, useState } from "react";

import { Fluid } from "@/lib/fluid";
import { isLight } from "@/lib/theme";

const N = 96;
const DT = 0.02;
const KAPPA = 2e-4;

type Mode = "dye" | "convection";

function dyeColour(d: number, light: boolean): [number, number, number] {
  const t = Math.min(1, d);
  if (light) return [250 - 238 * t, 251 - 150 * t, 253 - 60 * t];
  return [10 + 80 * t, 14 + 200 * t, 30 + 225 * t];
}

/** temperature 0 (cold, blue) .. 1 (hot, orange) */
function heatColour(T: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, T));
  return [30 + 225 * t, 60 + 110 * (1 - Math.abs(2 * t - 1)), 220 * (1 - t) + 20];
}

/** A few dyed vortex pushes, so the dye experiment starts with something moving. */
function swirl(f: Fluid) {
  for (let a = 0; a < 6; a++) {
    const t = (a / 6) * 2 * Math.PI;
    f.stir(N / 2 + 22 * Math.cos(t), N / 2 + 22 * Math.sin(t), -0.6 * Math.sin(t), 0.6 * Math.cos(t), 1, 7);
  }
  return f;
}

export default function FluidSim() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>("dye");
  const [buoyancy, setBuoyancy] = useState(0.5);
  const [jet, setJet] = useState(true);
  const [running, setRunning] = useState(true);
  const [fluid] = useState(() => swirl(new Fluid(N)));
  const settings = useRef({ mode, buoyancy, jet, running });
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    settings.current = { mode, buoyancy, jet, running };
  }, [mode, buoyancy, jet, running]);

  const restart = (m: Mode) => {
    fluid.clear();
    if (m === "convection") fluid.heatProfile();
    else swirl(fluid);
  };

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const grid = document.createElement("canvas");
    grid.width = N;
    grid.height = N;
    const gctx = grid.getContext("2d")!;
    const image = gctx.createImageData(N, N);
    let id = 0;
    let t = 0;
    const loop = () => {
      const { mode, buoyancy, jet, running } = settings.current;
      if (running) {
        for (let s = 0; s < 2; s++) {
          if (mode === "dye" && jet) {
            // a slowly swinging jet from the bottom keeps the picture alive
            t += DT;
            fluid.stir(N / 2 + 10 * Math.sin(0.7 * t), 6, 0.025 * Math.sin(1.3 * t), 0.1, 0.35, 3);
          }
          fluid.step(DT, { buoyancy: mode === "convection" ? buoyancy : 0, kappa: KAPPA, dyeFade: 0.999 });
        }
      }
      const light = isLight();
      for (let j = 1; j <= N; j++) {
        for (let i = 1; i <= N; i++) {
          const k = fluid.ix(i, j);
          const [r, g, b] = mode === "dye" ? dyeColour(fluid.dye[k], light) : heatColour(fluid.temp[k]);
          const p = 4 * ((N - j) * N + (i - 1));  // j = 1 is the bottom row
          image.data[p] = r;
          image.data[p + 1] = g;
          image.data[p + 2] = b;
          image.data[p + 3] = 255;
        }
      }
      gctx.putImageData(image, 0, 0);
      const rect = c.getBoundingClientRect();
      const w = Math.round(rect.width * devicePixelRatio);
      const h = Math.round(rect.height * devicePixelRatio);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const side = Math.min(c.width, c.height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(grid, (c.width - side) / 2, (c.height - side) / 2, side, side);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [fluid]);

  /** pointer position in grid cells, (1, 1) bottom left */
  const toGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const side = Math.min(r.width, r.height);
    return {
      x: ((e.clientX - r.left - (r.width - side) / 2) / side) * N + 0.5,
      y: (1 - (e.clientY - r.top - (r.height - side) / 2) / side) * N + 0.5,
    };
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const p = toGrid(e);
    const dx = p.x - last.current.x;
    const dy = p.y - last.current.y;
    if (p.x > 1 && p.x < N && p.y > 1 && p.y < N) fluid.stir(p.x, p.y, dx * 0.25, dy * 0.25, 0.6, 4);
    last.current = p;
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
      <canvas ref={canvas} className="w-full touch-none rounded-xl border border-line bg-space"
              style={{ height: "var(--sim-h, 32rem)" }}
              onPointerDown={(e) => { last.current = toGrid(e); }} onPointerMove={onMove}
              onPointerUp={() => { last.current = null; }} onPointerLeave={() => { last.current = null; }} />
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-muted">Experiment</span>
          <select className="rounded-md border border-line-strong bg-panel px-2 py-1.5" value={mode}
                  onChange={(e) => { const m = e.target.value as Mode; setMode(m); restart(m); }}>
            <option value="dye">Stir with dye</option>
            <option value="convection">Heated from below (Rayleigh-Bénard)</option>
          </select>
        </label>
        {mode === "convection" ? (
          <label className="flex flex-col gap-1">
            <span className="text-muted">Buoyancy: {buoyancy.toFixed(1)}</span>
            <input type="range" min={0.1} max={2} step={0.1} value={buoyancy} onChange={(e) => setBuoyancy(Number(e.target.value))} />
          </label>
        ) : (
          <label className="flex items-center gap-2 text-muted">
            <input type="checkbox" checked={jet} onChange={(e) => setJet(e.target.checked)} /> jet from the bottom
          </label>
        )}
        <div className="flex gap-2">
          <button className="rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                  onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Run"}</button>
          <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => restart(mode)}>Restart</button>
        </div>
        <p className="text-muted">
          {mode === "dye"
            ? "Drag through the fluid to stir it. The dye is carried along; it smears out slowly because the advection scheme interpolates."
            : "The bottom wall is hot, the top cold. Warm fluid rises, cold fluid sinks, and the small initial noise grows into convection cells. Drag to disturb them."}
        </p>
      </div>
    </div>
  );
}
