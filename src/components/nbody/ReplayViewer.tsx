"use client";

import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { EnergyPlot } from "@/components/nbody/EnergyPlot";
import { bodyColors, bodyRadii, formatTime, loadManifest, loadRun, themed, type Run, type RunInfo } from "@/lib/nbody/data";
import { useLight } from "@/lib/theme";

const MANY_BODIES = 50;
const TRAIL_FRACTION = 0.25;  // trail length as a fraction of the run
const PLAY_SECONDS = 20;      // a whole run plays in this time at speed 1, however many frames it has

/** Position of body b at fractional frame f, linear between stored frames. */
function position(run: Run, f: number, b: number, out: THREE.Vector3) {
  const i = Math.min(Math.floor(f), run.frames - 1);
  const j = Math.min(i + 1, run.frames - 1);
  const w = f - i;
  const p = run.positions;
  const a = (i * run.bodies + b) * 3;
  const c = (j * run.bodies + b) * 3;
  return out.set(p[a] + w * (p[c] - p[a]), p[a + 1] + w * (p[c + 1] - p[a + 1]), p[a + 2] + w * (p[c + 2] - p[a + 2]));
}

/** Playback position shared by the scene (advanced every frame) and the controls. */
class Clock {
  frame = 0;
  playing = true;
  speed = 1;
  private sinceReport = 0;

  set(changes: Partial<Pick<Clock, "frame" | "playing" | "speed">>) {
    Object.assign(this, changes);
  }

  /** Advance by delta seconds; true about ten times a second, when the controls should update. */
  advance(delta: number, frames: number) {
    const perSecond = (frames - 1) / PLAY_SECONDS;
    if (this.playing) this.frame = (this.frame + delta * perSecond * this.speed) % (frames - 1);
    this.sinceReport += delta;
    if (this.sinceReport < 0.1) return false;
    this.sinceReport = 0;
    return true;
  }
}

/**
 * Orthographic camera: a body's drawn size does not depend on its distance from the camera, so sizes can be
 * compared. The zoom keeps the system (about +-1.2) in view when the canvas is resized or full screen.
 */
function FitView() {
  const size = useThree((s) => s.size);
  return <OrthographicCamera makeDefault position={[0, -1.9, 1.5]} near={-10} far={10}
                             zoom={Math.min(size.width, size.height) / 2.6} />;
}

function Playback({ run, clock, onFrame }: { run: Run; clock: Clock; onFrame: (f: number) => void }) {
  useFrame((_, delta) => {
    if (clock.advance(delta, run.frames)) onFrame(clock.frame);
  });
  return null;
}

function FewBodies({ run, clock, trails }: { run: Run; clock: Clock; trails: boolean }) {
  const light = useLight();
  const colors = useMemo(() => bodyColors(run.masses, light), [run, light]);
  const radii = useMemo(() => bodyRadii(run.masses), [run]);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  // one line per body holding its whole path; only a window of it is drawn
  const lines = useMemo(
    () =>
      colors.map((color, b) => {
        const path = new Float32Array(run.frames * 3);
        for (let f = 0; f < run.frames; f++) path.set(run.positions.subarray((f * run.bodies + b) * 3, (f * run.bodies + b) * 3 + 3), f * 3);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(path, 3));
        return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }));
      }),
    [run, colors],
  );
  useEffect(() => () => lines.forEach((l) => { l.geometry.dispose(); (l.material as THREE.Material).dispose(); }), [lines]);

  useFrame((state) => {
    const f = clock.frame;
    meshes.current.forEach((mesh, b) => {
      if (!mesh) return;
      position(run, f, b, mesh.position);
      mesh.scale.setScalar(radii[b] / state.camera.zoom);  // radius in pixels whatever the zoom
    });
    const head = Math.floor(f);
    const start = Math.max(0, head - Math.round(TRAIL_FRACTION * run.frames));
    lines.forEach((line) => {
      line.visible = trails;
      line.geometry.setDrawRange(start, head - start + 1);
    });
  });

  return (
    <group>
      {lines.map((line, b) => <primitive key={`l${b}`} object={line} />)}
      {colors.map((color, b) => (
        <mesh key={b} ref={(m) => { meshes.current[b] = m; }} position={position(run, 0, b, v).toArray()}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

function ManyBodies({ run, clock }: { run: Run; clock: Clock }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  const central = useMemo(() => run.masses.indexOf(Math.max(...run.masses)), [run]);
  const light = useLight();
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(run.positions.slice(0, run.bodies * 3), 3));
    // colour by initial angle, so differential rotation shows as winding colours
    const colors = new Float32Array(run.bodies * 3);
    const c = new THREE.Color();
    for (let b = 0; b < run.bodies; b++) {
      const x = run.positions[b * 3];
      const y = run.positions[b * 3 + 1];
      c.setHSL((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1, light ? 0.8 : 0.75, light ? 0.42 : 0.62);
      colors.set([c.r, c.g, c.b], b * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return { geometry: g, material: new THREE.PointsMaterial({ size: run.bodies > 1000 ? 2 : 3.5, sizeAttenuation: false, vertexColors: true }) };
  }, [run, light]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const centre = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const f = clock.frame;
    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let b = 0; b < run.bodies; b++) {
      position(run, f, b, v);
      attr.setXYZ(b, v.x, v.y, v.z);
    }
    attr.needsUpdate = true;
    if (centre.current) {
      position(run, f, central, centre.current.position);
      centre.current.scale.setScalar(6 / state.camera.zoom);
    }
  });

  return (
    <group>
      <points geometry={geometry} material={material} />
      <mesh ref={centre}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color={light ? "#d97706" : "#ffd166"} />
      </mesh>
    </group>
  );
}

const ZOOMS = [1, 4, 16, 64];  // relative to the farthest moon; Metis is 90 times closer to Jupiter than Himalia

/**
 * Moons around their planet at true scale: they are too close to be seen in the main view.
 * The orbits are drawn once into an offscreen canvas; the dots follow the playback clock every animation frame.
 */
function MoonInset({ run, clock }: { run: Run; clock: Clock }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useLight();
  const names = useMemo(() => run.names ?? [], [run]);
  const systems = Object.entries(run.moons ?? {})
    .map(([planet, moons]) => ({ planet, host: names.indexOf(planet), moons: moons.map((m) => names.indexOf(m)) }))
    .filter((s) => s.host >= 0)
    .sort((a, b) => b.moons.length - a.moons.length);  // the system with the most moons first
  const [chosen, setChosen] = useState("");
  const [zoom, setZoom] = useState(1);
  const system = systems.find((s) => s.planet === chosen) ?? systems[0];
  const host = system?.host ?? -1;
  const moonKey = system?.moons.join(",") ?? "";

  useEffect(() => {
    const c = canvas.current;
    const moons = moonKey ? moonKey.split(",").map(Number) : [];
    if (!c || host < 0 || moons.length === 0) return;
    const ctx = c.getContext("2d")!;
    const a = new THREE.Vector3();
    const rel = (f: number, moon: number, out: THREE.Vector3) => {
      position(run, f, moon, out);
      return out.sub(position(run, f, host, a));
    };
    const v = new THREE.Vector3();
    const colors = bodyColors(run.masses, light);  // same colours as the main view and the legend
    let radius = 0;
    for (const moon of moons) for (let f = 0; f < run.frames; f += 10) radius = Math.max(radius, rel(f, moon, v).length());
    const size = c.width;
    const s = (0.42 * size * zoom) / radius;
    const orbits = document.createElement("canvas");
    orbits.width = orbits.height = size;
    const o = orbits.getContext("2d")!;
    o.globalAlpha = 0.45;
    for (const moon of moons) {
      o.strokeStyle = colors[moon];
      o.beginPath();
      for (let f = 0; f < run.frames; f++) {
        rel(f, moon, v);
        const x = size / 2 + v.x * s;
        const y = size / 2 - v.y * s;
        if (f === 0) o.moveTo(x, y);
        else o.lineTo(x, y);
      }
      o.stroke();
    }
    let id = 0;
    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(orbits, 0, 0);
      ctx.fillStyle = colors[host];
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 5, 0, 2 * Math.PI);
      ctx.fill();
      for (const moon of moons) {
        rel(clock.frame, moon, v);
        ctx.fillStyle = colors[moon];
        ctx.beginPath();
        ctx.arc(size / 2 + v.x * s, size / 2 - v.y * s, 3, 0, 2 * Math.PI);
        ctx.fill();
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [run, clock, host, moonKey, zoom, light]);

  if (!system) return null;
  const cap = (w: string) => w[0].toUpperCase() + w.slice(1);
  const label = system.moons.length > 1 ? "Moons" : cap(names[system.moons[0]]);
  const button = (active: boolean) =>
    `rounded px-1.5 py-0.5 ${active ? "bg-line text-fg" : "text-muted hover:text-fg"}`;
  const big = system.moons.length > 2;
  return (
    <div className="absolute bottom-3 left-3 rounded-lg border border-line-strong bg-space/90 p-2">
      {systems.length > 1 ? (
        <div className="mb-1 flex gap-1 text-[11px]">
          {systems.map((s) => (
            <button key={s.planet} className={button(s === system)} onClick={() => { setChosen(s.planet); setZoom(1); }}>
              {cap(s.planet)}
            </button>
          ))}
        </div>
      ) : null}
      <p className="mb-1 text-[11px] text-muted">{label} around {cap(system.planet)}, true scale</p>
      <canvas ref={canvas} width={big ? 200 : 150} height={big ? 200 : 150} key={big ? "big" : "small"}
              className={big ? "h-[200px] w-[200px]" : "h-[150px] w-[150px]"} />
      {system.moons.length > 1 ? (
        <div className="mt-1 flex items-center gap-1 text-[11px]">
          <span className="text-faint">zoom</span>
          {ZOOMS.map((z) => (
            <button key={z} className={button(z === zoom)} onClick={() => setZoom(z)}>{z}×</button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Colour, name and mass of each body, so the drawing can be checked against the masses. */
function Legend({ run }: { run: Run }) {
  const colors = bodyColors(run.masses, useLight());
  const wide = Math.max(...run.masses) / Math.min(...run.masses) > 1e3;
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr className="text-left text-xs text-faint">
          <th className="w-5 pb-1 font-normal" />
          <th className="pb-1 font-normal">body</th>
          <th className="w-24 pb-1 text-right font-normal">mass</th>
        </tr>
      </thead>
      <tbody>
        {run.masses.map((m, b) => (
          <tr key={b}>
            <td className="py-0.5"><span className="block h-2.5 w-2.5 rounded-full" style={{ background: colors[b] }} /></td>
            <td className="truncate py-0.5 capitalize text-fg">{run.names ? run.names[b] : `body ${b + 1}`}</td>
            <td className="py-0.5 text-right font-mono text-xs tabular-nums text-fg-2">
              {wide ? m.toExponential(2) : m.toPrecision(3)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export type Thumb = { id: string; label: string; group: string; paths: { d: string; color: string }[]; dots: string | null };

/** Items grouped by their group, in order of first appearance. */
function byGroup<T extends { group: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
  return [...groups.entries()];
}

export default function ReplayViewer({ thumbs }: { thumbs: Thumb[] }) {
  const [runs, setRuns] = useState<RunInfo[]>([]);
  const light = useLight();
  const [selected, setSelected] = useState("figure-8");
  const [loaded, setLoaded] = useState<Record<string, Run>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [trails, setTrails] = useState(true);
  const [clock] = useState(() => new Clock());
  const run = loaded[selected] ?? null;
  const info = runs.find((r) => r.id === selected) ?? null;
  const error = manifestError ?? errors[selected] ?? null;

  useEffect(() => {
    loadManifest().then(setRuns).catch((e) => setManifestError(String(e)));
  }, []);

  useEffect(() => {
    if (!info || loaded[info.id] || errors[info.id]) return;
    loadRun(info)
      .then((r) => setLoaded((all) => ({ ...all, [r.id]: r })))
      .catch((e) => setErrors((all) => ({ ...all, [info.id]: String(e) })));
  }, [info, loaded, errors]);

  // a failed download is kept per run, so other runs still work; "Try again" clears it and reloads
  const retry = () => {
    if (manifestError) {
      setManifestError(null);
      loadManifest().then(setRuns).catch((e) => setManifestError(String(e)));
      return;
    }
    setErrors((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== selected)));
  };
  const select = (id: string) => {
    clock.set({ frame: 0 });
    setFrame(0);
    setSelected(id);
  };
  const togglePlaying = () => {
    clock.set({ playing: !playing });
    setPlaying(!playing);
  };
  const changeSpeed = (s: number) => {
    clock.set({ speed: s });
    setSpeed(s);
  };
  const seek = (f: number) => {
    clock.set({ frame: f });
    setFrame(f);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="relative overflow-hidden rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }}>
          {run && (
            <Canvas dpr={[1, 2]}>
              <FitView />
              <Playback run={run} clock={clock} onFrame={setFrame} />
              {run.bodies > MANY_BODIES ? <ManyBodies run={run} clock={clock} /> : <FewBodies run={run} clock={clock} trails={trails} />}
              <OrbitControls enableDamping makeDefault />
            </Canvas>
          )}
          {!run && !error && <p className="absolute inset-0 grid place-items-center text-sm text-muted">Loading run…</p>}
          {error && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm">
              <div>
                <p className="text-bad">Could not load the data ({error}).</p>
                <p className="mt-1 text-muted">Is the site still running? Other runs are not affected.</p>
                <button onClick={retry} className="mt-3 rounded-md bg-panel px-3 py-1.5 hover:bg-line">Try again</button>
              </div>
            </div>
          )}
          <p className="pointer-events-none absolute left-3 top-3 font-mono text-sm text-fg-2">
            {run ? formatTime(frame * run.dtPerFrame, run.dayPerUnit) : ""}
          </p>
          <p className="pointer-events-none absolute bottom-3 right-3 text-xs text-faint">drag to rotate, scroll to zoom</p>
          {run && <MoonInset run={run} clock={clock} />}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-surface p-4 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-faint">Run</span>
            <select className="w-full rounded-md border border-line-strong bg-panel px-2 py-1.5" value={selected}
                    onChange={(e) => select(e.target.value)}>
              {byGroup(runs).map(([group, items]) => (
                <optgroup key={group} label={group}>
                  {items.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>

          {info && (
            <div>
              <p className="text-xs uppercase tracking-wide text-accent/80">{info.group}</p>
              <h3 className="mt-0.5 text-base font-medium text-fg">{info.label}</h3>
              <p className="mt-1 text-muted">{info.description}</p>
            </div>
          )}

          {run && (
            <>
              <div className="flex flex-col gap-2 border-t border-line pt-3">
                <div className="flex items-center gap-2">
                  <button className="w-20 rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                          onClick={togglePlaying}>{playing ? "Pause" : "Play"}</button>
                  <select className="rounded-md border border-line-strong bg-panel px-2 py-1.5" value={speed}
                          onChange={(e) => changeSpeed(Number(e.target.value))} aria-label="speed">
                    {[0.1, 0.25, 0.5, 1, 2, 4].map((s) => <option key={s} value={s}>{s}×</option>)}
                  </select>
                  {run.bodies <= MANY_BODIES && (
                    <label className="ml-auto flex items-center gap-1.5 text-muted">
                      <input type="checkbox" checked={trails} onChange={(e) => setTrails(e.target.checked)} /> trails
                    </label>
                  )}
                </div>
                <input type="range" min={0} max={run.frames - 1} step={0.1} value={frame} aria-label="time"
                       onChange={(e) => seek(Number(e.target.value))} />
                <p className="flex justify-between font-mono text-xs tabular-nums text-muted">
                  <span>{formatTime(frame * run.dtPerFrame, run.dayPerUnit)}</span>
                  <span>of {formatTime((run.frames - 1) * run.dtPerFrame, run.dayPerUnit)}</span>
                </p>
              </div>

              <div className="border-t border-line pt-3">
                {run.bodies <= MANY_BODIES ? <Legend run={run} /> : (
                  <p className="text-fg-2">{run.bodies.toLocaleString("en")} bodies: a central mass and {(run.bodies - 1).toLocaleString("en")} stars,
                    coloured by their starting angle.</p>
                )}
              </div>

              <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-line pt-3">
                <dt className="text-faint">integrator</dt><dd className="text-fg">{run.integrator}</dd>
                <dt className="text-faint">forces</dt><dd className="text-fg">{run.force === "barnes-hut" ? "Barnes-Hut tree" : "direct sum"}</dd>
                <dt className="text-faint">stored frames</dt><dd className="tabular-nums text-fg">{run.frames}</dd>
                <dt className="text-faint">scenario</dt><dd className="truncate font-mono text-xs text-fg-2">{run.title}</dd>
              </dl>

              <div className="border-t border-line pt-3">
                <p className="mb-1 text-faint">Relative energy error |ΔE/E₀|</p>
                <EnergyPlot values={run.energyError} cursor={(frame / (run.frames - 1)) * (run.energyError.length - 1)} />
              </div>
            </>
          )}
        </aside>
      </div>

      {byGroup(thumbs).map(([group, items]) => (
        <section key={group}>
          <h3 className="mb-2 text-sm text-muted">{group}</h3>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {items.map((t) => (
              <li key={t.id}>
                <button onClick={() => select(t.id)} title={t.label}
                        className={`w-full rounded-lg border p-2 text-left transition ${t.id === selected ? "border-accent/70 bg-accent/10" : "border-line hover:border-faint"}`}>
                  <svg viewBox="-1.05 -1.05 2.1 2.1" className="aspect-square w-full rounded bg-space" aria-hidden="true">
                    {t.paths.map((p, i) => <path key={i} d={p.d} fill="none" stroke={themed(p.color, light)} strokeWidth={0.015} strokeOpacity={0.85} />)}
                    {t.dots && <path d={t.dots} stroke={light ? "#3b5bdb" : "#9ecbff"} strokeWidth={0.02} strokeLinecap="round" strokeOpacity={0.7} />}
                  </svg>
                  <span className="mt-1.5 block truncate text-xs text-fg-2">{t.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
