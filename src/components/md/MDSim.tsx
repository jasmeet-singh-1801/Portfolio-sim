"use client";

import { useEffect, useRef, useState } from "react";
import { isLight } from "@/lib/theme";

import { LJSystem } from "@/lib/md";

const N = 400;
const BOX = 36.5;
const DT = 0.005;
const STEPS_PER_FRAME = 8;

const PHASES = [
  { label: "Solid", T: 0.15 },
  { label: "Liquid", T: 0.45 },
  { label: "Gas", T: 1.2 },
];

export default function MDSim() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [T, setT] = useState(0.15);
  const [running, setRunning] = useState(true);
  const [readout, setReadout] = useState({ T: 0, u: 0 });
  const [system] = useState(() => {
    const s = new LJSystem(N, BOX);
    s.crystal(0.15);
    return s;
  });
  const settings = useRef({ T, running });

  useEffect(() => {
    settings.current = { T, running };
  }, [T, running]);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let id = 0;
    let frame = 0;
    const loop = () => {
      const { T, running } = settings.current;
      if (running) for (let k = 0; k < STEPS_PER_FRAME; k++) system.step(DT, T);
      const r = c.getBoundingClientRect();
      const w = Math.round(r.width * devicePixelRatio);
      const h = Math.round(r.height * devicePixelRatio);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const light = isLight();
      ctx.fillStyle = light ? "#ffffff" : "#0b0d17";
      ctx.fillRect(0, 0, c.width, c.height);
      const side = Math.min(c.width, c.height);
      const ox = (c.width - side) / 2;
      const oy = (c.height - side) / 2;
      const s = side / BOX;
      ctx.strokeStyle = light ? "rgba(15,23,42,0.18)" : "rgba(255,255,255,0.12)";
      ctx.strokeRect(ox, oy, side, side);
      for (let k = 0; k < N; k++) {
        // colour by speed relative to the thermal speed sqrt(2T)
        const v = Math.hypot(system.vx[k], system.vy[k]) / Math.sqrt(2 * Math.max(T, 0.02));
        const t = Math.min(1, v / 2);
        ctx.fillStyle = `hsl(${210 - 190 * t}, 85%, ${light ? 45 + 5 * t : 50 + 15 * t}%)`;
        ctx.beginPath();
        ctx.arc(ox + system.x[k] * s, oy + (BOX - system.y[k]) * s, 0.5 * s, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (++frame % 10 === 0) setReadout({ T: system.temperature(), u: system.potential / N });
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [system]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
      <canvas ref={canvas} className="w-full rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }} />
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-muted">Target temperature: {T.toFixed(2)}</span>
          <input type="range" min={0.05} max={1.5} step={0.05} value={T} onChange={(e) => setT(Number(e.target.value))} />
        </label>
        <div className="flex flex-wrap gap-2">
          {PHASES.map((p) => (
            <button key={p.label} className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => setT(p.T)}>
              {p.label} (T = {p.T})
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button className="rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                  onClick={() => setRunning((r) => !r)}>{running ? "Pause" : "Run"}</button>
          <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => system.crystal(T)}>New crystal</button>
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-muted">
          <dt>temperature</dt><dd className="font-mono text-fg">{readout.T.toFixed(2)}</dd>
          <dt>potential / particle</dt><dd className="font-mono text-fg">{readout.u.toFixed(2)}</dd>
          <dt>particles</dt><dd className="font-mono text-fg">{N}</dd>
        </dl>
        <p className="text-muted">
          Heat the crystal: it melts into a droplet, then particles evaporate until a gas fills the box. Colour shows
          speed. Units: σ = ε = m = k<sub>B</sub> = 1.
        </p>
      </div>
    </div>
  );
}
