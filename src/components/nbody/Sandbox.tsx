"use client";

import { useEffect, useRef, useState } from "react";

import { bodyColors } from "@/lib/nbody/data";
import { PRESETS, SOFTENING, System, type Integrator } from "@/lib/nbody/sandbox";
import { isLight } from "@/lib/theme";

const MAX_BODIES = 40;
const STEPS_PER_FRAME = 10;
const HISTORY = 800;  // points of the energy-error plot; older ones are thinned out
const STEPS = [0.0005, 0.001, 0.002, 0.005, 0.01, 0.02];

const METHODS: { id: Integrator; short: string; long: string }[] = [
  { id: "velocity-verlet", short: "Verlet", long: "velocity Verlet: 2nd order, symplectic" },
  { id: "symplectic-euler", short: "Sympl. Euler", long: "symplectic Euler: 1st order, symplectic" },
  { id: "explicit-euler", short: "Euler", long: "explicit Euler: 1st order, not symplectic" },
];
const NAME: Record<Integrator, string> = { "velocity-verlet": "Verlet", "symplectic-euler": "symplectic Euler", "explicit-euler": "explicit Euler" };

/** One-click setups; the numbers in the texts were measured with this code (sandbox.ts) */
const EXPERIMENTS: { title: string; preset: string; method: Integrator; compare: Integrator | null; dt: number; watch: string }[] = [
  {
    title: "Euler against Verlet",
    preset: "eccentric", method: "velocity-verlet", compare: "explicit-euler", dt: 0.002,
    watch: "Explicit Euler (rings) gains energy at every pass close to the star; within a few orbits its planet is thrown out. Verlet's error rises at each close pass and falls back again: it stays below 0.2 %.",
  },
  {
    title: "Symplectic is not enough",
    preset: "planets", method: "velocity-verlet", compare: "symplectic-euler", dt: 0.002,
    watch: "Both keep the energy error bounded, no drift. But Verlet is second order: its error here is about 600 times smaller than that of symplectic Euler, at the same cost per step.",
  },
  {
    title: "Break the figure-eight",
    preset: "figure8", method: "velocity-verlet", compare: "explicit-euler", dt: 0.002,
    watch: "Three equal masses on one figure-eight curve. Explicit Euler's energy error reaches about 14 % within 20 time units and the choreography falls apart; Verlet's bodies keep chasing each other.",
  },
  {
    title: "Build a system",
    preset: "planets", method: "velocity-verlet", compare: null, dt: 0.002,
    watch: "Click to add a planet on a circular orbit, drag to throw one. When two bodies pass close, the error jumps: a fixed step resolves a close encounter less well.",
  },
];

type Point = { t: number; a: number; b: number | null };

function build(preset: string) {
  const s = new System();
  PRESETS[preset].build(s);
  s.centre();
  return s;
}

function relError(s: System, e0: number) {
  return Math.abs((s.energy() - e0) / e0);
}

/** Energy error of both runs against time, log scale from 1e-10 to 10. */
function drawPlot(c: HTMLCanvasElement, history: Point[], light: boolean) {
  const ctx = c.getContext("2d")!;
  const dpr = devicePixelRatio;
  const r = c.getBoundingClientRect();
  const w = Math.round(r.width * dpr);
  const h = Math.round(r.height * dpr);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  ctx.clearRect(0, 0, w, h);
  const lo = -10;
  const hi = 1;
  const left = 34 * dpr;
  const y = (e: number) => h - 4 * dpr - ((Math.log10(Math.max(e, 1e-16)) - lo) / (hi - lo)) * (h - 8 * dpr);
  ctx.font = `${10 * dpr}px ui-monospace, monospace`;
  ctx.textBaseline = "middle";
  for (const d of [-9, -6, -3, 0]) {
    const yy = y(10 ** d);
    ctx.strokeStyle = light ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(left, yy);
    ctx.lineTo(w, yy);
    ctx.stroke();
    ctx.fillStyle = light ? "#7b859b" : "#6b7690";
    ctx.fillText(d === 0 ? "1" : `1e${d}`, 2 * dpr, yy);
  }
  if (history.length < 2) return;
  const t1 = history[history.length - 1].t || 1;
  const x = (t: number) => left + (t / t1) * (w - left - 2 * dpr);
  const line = (key: "a" | "b", color: string, dash: number[]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5 * dpr;
    ctx.setLineDash(dash);
    ctx.beginPath();
    history.forEach((p, i) => {
      const v = p[key];
      if (v === null) return;
      if (i === 0) ctx.moveTo(x(p.t), y(v));
      else ctx.lineTo(x(p.t), y(v));
    });
    ctx.stroke();
    ctx.setLineDash([]);
  };
  line("a", light ? "#6d4fe0" : "#a78bfa", []);  // --accent
  if (history[history.length - 1].b !== null) line("b", light ? "#b45309" : "#f59e0b", [4 * dpr, 3 * dpr]);  // --gold
}

function Segmented<T extends string | number>({ value, options, onChange }: {
  value: T; options: { value: T; label: string; title?: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-panel/60 p-1">
      {options.map((o) => (
        <button key={String(o.value)} title={o.title} onClick={() => onChange(o.value)}
                className={`flex-1 rounded-md px-2 py-1 text-xs transition ${o.value === value ? "bg-accent/20 text-accent" : "text-muted hover:text-fg"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Sandbox() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const plot = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState("planets");
  const [method, setMethod] = useState<Integrator>("velocity-verlet");
  const [compare, setCompare] = useState<Integrator | null>(null);
  const [dt, setDt] = useState(PRESETS.planets.dt);
  const [running, setRunning] = useState(true);
  const [experiment, setExperiment] = useState<number | null>(null);
  const [readout, setReadout] = useState({ t: 0, a: 0, b: null as number | null, n: 0 });
  const [initial] = useState(() => {
    const s = build("planets");
    return { a: s, energy: s.energy() };
  });
  // run a with the chosen integrator, run b (if comparing) with the other one, from the same start
  const runs = useRef<{ a: System; b: System | null; e0: number; history: Point[] }>({ a: initial.a, b: null, e0: initial.energy, history: [] });
  const settings = useRef({ method, compare, dt, running, view: PRESETS.planets.view, clear: false });
  const drag = useRef<{ x: number; y: number; sx: number; sy: number } | null>(null);

  useEffect(() => {
    settings.current = { ...settings.current, method, compare, dt, running };
  }, [method, compare, dt, running]);

  const restart = (name: string, withCompare: boolean) => {
    const a = build(name);
    runs.current = { a, b: withCompare ? build(name) : null, e0: a.energy(), history: [] };
    settings.current.view = PRESETS[name].view;
    settings.current.clear = true;
  };

  const choosePreset = (name: string) => {
    setPreset(name);
    setDt(PRESETS[name].dt);
    setExperiment(null);
    restart(name, compare !== null);
  };
  const chooseCompare = (c: Integrator | null) => {
    setCompare(c);
    setExperiment(null);
    restart(preset, c !== null);
  };
  const startExperiment = (k: number) => {
    const e = EXPERIMENTS[k];
    setExperiment(k);
    setPreset(e.preset);
    setMethod(e.method);
    setCompare(e.compare);
    setDt(e.dt);
    setRunning(true);
    settings.current = { ...settings.current, method: e.method, compare: e.compare, dt: e.dt, running: true };
    restart(e.preset, e.compare !== null);
  };

  // screen pixels <-> simulation coordinates; the canvas is passed in, the ref can be null after unmounting
  const scale = (c: HTMLCanvasElement) => Math.min(c.width, c.height) / (2 * settings.current.view);
  const toWorld = (c: HTMLCanvasElement, px: number, py: number): [number, number] => {
    const s = scale(c);
    return [(px - c.width / 2) / s, -(py - c.height / 2) / s];
  };

  useEffect(() => {
    const c = canvas.current!;
    const p = plot.current!;
    const ctx = c.getContext("2d")!;
    const resize = () => {
      const r = c.getBoundingClientRect();
      c.width = Math.round(r.width * devicePixelRatio);
      c.height = Math.round(r.height * devicePixelRatio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(c);

    let frame = 0;
    let id = 0;
    const loop = () => {
      const { a, b, e0, history } = runs.current;
      const { method, compare, dt, running } = settings.current;
      if (running) {
        for (let k = 0; k < STEPS_PER_FRAME; k++) {
          a.step(dt, method);
          if (b && compare) b.step(dt, compare);
        }
      }
      const light = isLight();
      if (settings.current.clear) {
        ctx.clearRect(0, 0, c.width, c.height);
        settings.current.clear = false;
      }
      // fading trails: cover the last picture with a translucent background
      ctx.fillStyle = light ? "rgba(236, 230, 220, 0.12)" : "rgba(11, 13, 23, 0.12)";
      ctx.fillRect(0, 0, c.width, c.height);
      const sc = scale(c);
      const dpr = devicePixelRatio;
      const draw = (s: System, ring: boolean) => {
        const colors = bodyColors(s.m, light);  // a dominant star gold, as in the replays
        for (let i = 0; i < s.n; i++) {
          const px = c.width / 2 + s.x[i] * sc;
          const py = c.height / 2 - s.y[i] * sc;
          const radius = (2 + 2.2 * Math.max(0, Math.log10(s.m[i]) + 3)) * dpr;
          const color = colors[i];
          ctx.beginPath();
          if (ring) {
            ctx.arc(px, py, radius + 1.5 * dpr, 0, 2 * Math.PI);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5 * dpr;
            ctx.stroke();
          } else {
            ctx.arc(px, py, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
          }
        }
      };
      if (b) draw(b, true);
      draw(a, false);
      const d = drag.current;
      if (d) {
        // arrow from the start point: the velocity the new planet gets
        ctx.strokeStyle = ctx.fillStyle = light ? "#1e293b" : "#e2e8f0";
        ctx.lineWidth = 1.5 * dpr;
        ctx.beginPath();
        ctx.arc(d.sx, d.sy, 4 * dpr, 0, 2 * Math.PI);
        ctx.moveTo(d.sx, d.sy);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
        const angle = Math.atan2(d.y - d.sy, d.x - d.sx);
        if (Math.hypot(d.x - d.sx, d.y - d.sy) > 8 * dpr) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 9 * dpr * Math.cos(angle - 0.4), d.y - 9 * dpr * Math.sin(angle - 0.4));
          ctx.lineTo(d.x - 9 * dpr * Math.cos(angle + 0.4), d.y - 9 * dpr * Math.sin(angle + 0.4));
          ctx.fill();
        }
      }
      if (++frame % 6 === 0) {
        const ea = relError(a, e0);
        const eb = b ? relError(b, e0) : null;
        if (running) {
          history.push({ t: a.t, a: ea, b: eb });
          if (history.length > HISTORY) runs.current.history = history.filter((_, i) => i % 2 === 0);
        }
        drawPlot(p, runs.current.history, light);
        setReadout({ t: a.t, a: ea, b: eb, n: a.n });
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, []);

  const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio];
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointer(e);
    drag.current = { x, y, sx: x, sy: y };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const [x, y] = pointer(e);
    drag.current = { ...drag.current, x, y };
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    const c = canvas.current;
    const { a, b } = runs.current;
    if (!d || !c || a.n >= MAX_BODIES) return;
    const [wx, wy] = toWorld(c, d.sx, d.sy);
    const [ex, ey] = toWorld(c, d.x, d.y);
    // a click gives a circular orbit, a drag the velocity of the dragged arrow
    const [vx, vy] = Math.hypot(d.x - d.sx, d.y - d.sy) < 6 * devicePixelRatio ? a.circularVelocity(wx, wy) : [ex - wx, ey - wy];
    a.add(wx, wy, vx, vy, 1e-3);
    // the comparison run gets the same planet, and both errors count from the new state
    if (b) b.add(wx, wy, vx, vy, 1e-3);
    runs.current.e0 = a.energy();
    runs.current.history = [];
  };

  const active = experiment === null ? null : EXPERIMENTS[experiment];
  const methodOptions = METHODS.map((m) => ({ value: m.id, label: m.short, title: m.long }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <p className="eyebrow">Experiments</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {EXPERIMENTS.map((e, k) => (
            <button key={e.title} onClick={() => startExperiment(k)}
                    className={`rounded-xl border px-4 py-3 text-left text-sm transition ${k === experiment ? "border-accent/60 bg-accent/10 text-fg" : "border-line bg-surface text-fg-2 hover:border-line-strong"}`}>
              <span className="mr-2 font-mono text-xs text-faint">{k + 1}</span>{e.title}
            </button>
          ))}
        </div>
        {active && (
          <p className="rounded-xl border-l-2 border-gold bg-surface px-4 py-3 text-sm text-fg-2">
            <span className="font-medium text-fg">What to watch: </span>{active.watch}
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-2">
          <canvas ref={canvas} className="w-full touch-none rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }}
                  onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={() => { drag.current = null; }} />
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
            <span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-fg-2 align-middle" />{NAME[method]}</span>
            {compare && <span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full border-[1.5px] border-fg-2 align-middle" />{NAME[compare]}, same start</span>}
            <span className="ml-auto">click: circular orbit · drag: throw a planet</span>
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-muted">Start from</span>
            <select className="rounded-md border border-line-strong bg-panel px-2 py-1.5" value={preset} onChange={(e) => choosePreset(e.target.value)}>
              {Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
            </select>
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted">Integrator</span>
            <Segmented value={method} options={methodOptions} onChange={(m) => { setMethod(m); setExperiment(null); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted">Compare with (drawn as rings)</span>
            <Segmented value={compare ?? "off"} onChange={(v) => chooseCompare(v === "off" ? null : (v as Integrator))}
                       options={[{ value: "off", label: "Off" }, ...methodOptions] as { value: string; label: string }[]} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs text-muted">Time step</span>
            <Segmented value={dt} options={STEPS.map((v) => ({ value: v, label: String(v) }))} onChange={(v) => { setDt(v); setExperiment(null); }} />
          </div>
          <div className="flex gap-2">
            <button className="rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25" onClick={() => setRunning((r) => !r)}>
              {running ? "Pause" : "Run"}
            </button>
            <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => restart(preset, compare !== null)}>Reset</button>
            <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={() => { settings.current.clear = true; }}>Clear trails</button>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
            <div className="flex items-baseline justify-between text-xs text-muted">
              <span>Energy error |ΔE/E₀|</span>
              <span className="font-mono">t = {readout.t.toFixed(1)} · {readout.n}/{MAX_BODIES} bodies</span>
            </div>
            <canvas ref={plot} className="h-28 w-full" aria-label="energy error against time, log scale" />
            <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-xs">
              <dt className="text-muted"><span className="mr-1.5 inline-block h-0.5 w-4 bg-accent align-middle" />{NAME[method]}</dt>
              <dd className="font-mono text-fg">{readout.a.toExponential(1)}</dd>
              {readout.b !== null && compare && (
                <>
                  <dt className="text-muted"><span className="mr-1.5 inline-block w-4 border-t-2 border-dashed border-gold align-middle" />{NAME[compare]}</dt>
                  <dd className="font-mono text-fg">{readout.b.toExponential(1)}</dd>
                </>
              )}
            </dl>
          </div>
          <p className="text-xs text-faint">
            Direct summation in the browser, G = 1, forces softened by ε = {SOFTENING}; the energy uses the same softened
            potential, so a symplectic method keeps its error bounded.
          </p>
        </div>
      </div>
    </div>
  );
}
