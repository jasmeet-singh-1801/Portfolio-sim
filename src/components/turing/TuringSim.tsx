"use client";

import { useEffect, useRef, useState } from "react";
import { isLight } from "@/lib/theme";

import { GrayScott, PATTERNS } from "@/lib/turing";

const N = 200;

/** v in [0, 0.4] -> dark blue, teal, warm white */
function colour(v: number, light: boolean): [number, number, number] {
  const t = Math.min(1, Math.max(0, v / 0.4));
  if (light) return [248 - 205 * Math.sqrt(t), 249 - 190 * t, 252 - 120 * t * t];
  return [12 + 240 * t * t, 18 + 200 * t, 40 + 170 * Math.sqrt(t)];
}

export default function TuringSim() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pattern, setPattern] = useState("coral");
  const [speed, setSpeed] = useState(12);
  const [running, setRunning] = useState(true);
  const [sim] = useState(() => new GrayScott(N, N));
  const settings = useRef({ pattern, speed, running });
  const painting = useRef(false);

  useEffect(() => {
    settings.current = { pattern, speed, running };
  }, [pattern, speed, running]);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const grid = document.createElement("canvas");
    grid.width = N;
    grid.height = N;
    const gctx = grid.getContext("2d")!;
    const image = gctx.createImageData(N, N);
    let id = 0;
    const loop = () => {
      const { pattern, speed, running } = settings.current;
      const { F, k } = PATTERNS[pattern];
      if (running) for (let s = 0; s < speed; s++) sim.step(F, k);
      const light = isLight();
      for (let i = 0; i < N * N; i++) {
        const [r, g, b] = colour(sim.v[i], light);
        image.data[4 * i] = r;
        image.data[4 * i + 1] = g;
        image.data[4 * i + 2] = b;
        image.data[4 * i + 3] = 255;
      }
      gctx.putImageData(image, 0, 0);
      const r = c.getBoundingClientRect();
      const w = Math.round(r.width * devicePixelRatio);
      const h = Math.round(r.height * devicePixelRatio);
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
  }, [sim]);

  const paint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    const side = Math.min(r.width, r.height);
    const x = ((e.clientX - r.left - (r.width - side) / 2) / side) * N;
    const y = ((e.clientY - r.top - (r.height - side) / 2) / side) * N;
    if (x >= 0 && x < N && y >= 0 && y < N) sim.seed(x, y, 5);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
      <canvas ref={canvas} className="w-full touch-none rounded-xl border border-line bg-space"
              style={{ height: "var(--sim-h, 32rem)" }}
              onPointerDown={(e) => { painting.current = true; paint(e); }}
              onPointerMove={(e) => painting.current && paint(e)}
              onPointerUp={() => { painting.current = false; }} onPointerLeave={() => { painting.current = false; }} />
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-muted">Pattern (feed rate F, kill rate k)</span>
          <select className="rounded-md border border-line-strong bg-panel px-2 py-1.5" value={pattern}
                  onChange={(e) => setPattern(e.target.value)}>
            {Object.entries(PATTERNS).map(([key, p]) => (
              <option key={key} value={key}>{p.label} (F = {p.F}, k = {p.k})</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-muted">Steps per frame: {speed}</span>
          <input type="range" min={1} max={30} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        </label>
        <div className="flex gap-2">
          <button className="rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                  onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Run"}</button>
          <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => sim.reset()}>Restart</button>
        </div>
        <p className="text-muted">
          Drag across the picture to add the second chemical. Switching the pattern while it runs changes only F and k:
          the existing structure reorganises into the new pattern.
        </p>
      </div>
    </div>
  );
}
