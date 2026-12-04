"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { loadLiquid, type Trajectory } from "@/lib/md/data";
import { useLight } from "@/lib/theme";

const PLAY_SECONDS = 20;  // the whole window plays in this time at speed 1
const O_RADIUS = 0.055;   // nm, drawn smaller than the atoms' size so the network can be seen
const H_RADIUS = 0.032;

const COLORS = {
  dark: { o: "#ff5a5f", h: "#e8ecf3", bond: "#9aa5b8", hbond: "#4cc9f0", box: "#3a4256" },
  light: { o: "#d62839", h: "#8892a6", bond: "#6b7690", hbond: "#0284c7", box: "#c5cbd9" },
};

class Clock {
  frame = 0;
  playing = true;
  speed = 1;
  private sinceReport = 0;

  set(changes: Partial<Pick<Clock, "frame" | "playing" | "speed">>) {
    Object.assign(this, changes);
  }

  advance(delta: number, frames: number) {
    if (this.playing) this.frame = (this.frame + (delta * this.speed * (frames - 1)) / PLAY_SECONDS) % (frames - 1);
    this.sinceReport += delta;
    if (this.sinceReport < 0.1) return false;
    this.sinceReport = 0;
    return true;
  }
}

/**
 * Atom positions at fractional frame f into out (atoms * 3). Between two stored frames a molecule may have been
 * wrapped to the other side of the box: the step of its oxygen is taken as the minimum image, and the whole
 * molecule moves by that step, so it slides out of the box a little instead of jumping across it.
 */
function interpolate(traj: Trajectory, f: number, out: Float32Array) {
  const i = Math.min(Math.floor(f), traj.frames - 1);
  const j = Math.min(i + 1, traj.frames - 1);
  const w = f - i;
  const n = traj.atoms * 3;
  const a = traj.positions.subarray(i * n, i * n + n);
  const b = traj.positions.subarray(j * n, j * n + n);
  const box = traj.box_nm;
  for (let m = 0; m < traj.molecules; m++) {
    for (let k = 0; k < 3; k++) {
      const o = m * 9 + k;
      const shift = box * Math.round((b[o] - a[o]) / box);
      for (let atom = 0; atom < 3; atom++) {
        const p = o + atom * 3;
        out[p] = a[p] + w * (b[p] - shift - a[p]);
      }
    }
  }
}

function Molecules({ traj, clock, hbonds, light, onFrame }:
  { traj: Trajectory; clock: Clock; hbonds: boolean; light: boolean; onFrame: (f: number) => void }) {
  const colors = light ? COLORS.light : COLORS.dark;
  const oxygen = useRef<THREE.InstancedMesh>(null);
  const hbondMesh = useRef<THREE.LineSegments>(null);
  const hydrogen = useRef<THREE.InstancedMesh>(null);
  const work = useMemo(() => ({ pos: new Float32Array(traj.atoms * 3), m: new THREE.Matrix4() }), [traj]);
  const bonds = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(traj.molecules * 2 * 2 * 3), 3));
    return g;
  }, [traj]);
  const hbondLines = useMemo(() => {
    const most = Math.max(...traj.hbond_counts);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(most * 2 * 3), 3));
    return g;
  }, [traj]);
  const edges = useMemo(() => {
    const cube = new THREE.BoxGeometry(traj.box_nm, traj.box_nm, traj.box_nm);
    const g = new THREE.EdgesGeometry(cube);
    cube.dispose();
    return g;
  }, [traj]);
  useEffect(() => () => { bonds.dispose(); hbondLines.dispose(); edges.dispose(); }, [bonds, hbondLines, edges]);

  useFrame((_, delta) => {
    if (clock.advance(delta, traj.frames)) onFrame(clock.frame);
    const p = work.pos;
    interpolate(traj, clock.frame, p);
    const o = oxygen.current;
    const h = hydrogen.current;
    if (!o || !h) return;
    const seg = bonds.getAttribute("position") as THREE.BufferAttribute;
    for (let mol = 0; mol < traj.molecules; mol++) {
      const a = mol * 9;
      o.setMatrixAt(mol, work.m.makeTranslation(p[a], p[a + 1], p[a + 2]));
      for (let k = 1; k <= 2; k++) {
        const c = a + 3 * k;
        h.setMatrixAt(2 * mol + k - 1, work.m.makeTranslation(p[c], p[c + 1], p[c + 2]));
        const s = 2 * (2 * mol + k - 1);
        seg.setXYZ(s, p[a], p[a + 1], p[a + 2]);
        seg.setXYZ(s + 1, p[c], p[c + 1], p[c + 2]);
      }
    }
    o.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
    seg.needsUpdate = true;

    // the bonds of the nearest stored frame (the criterion is evaluated there), drawn to the acceptor image
    // nearest the hydrogen, so a bond across the box edge is a short line
    const near = Math.min(Math.round(clock.frame), traj.frames - 1);
    const attr = hbondLines.getAttribute("position") as THREE.BufferAttribute;
    const box = traj.box_nm;
    let count = 0;
    for (let k = traj.hbondStart[near]; k < traj.hbondStart[near + 1]; k += 2) {
      const hi = traj.hbonds[k] * 3;
      const ai = traj.hbonds[k + 1] * 3;
      const d = [0, 1, 2].map((x) => p[ai + x] - p[hi + x]);
      const end = d.map((v, x) => p[hi + x] + v - box * Math.round(v / box));
      attr.setXYZ(2 * count, p[hi], p[hi + 1], p[hi + 2]);
      attr.setXYZ(2 * count + 1, end[0], end[1], end[2]);
      count++;
    }
    hbondLines.setDrawRange(0, 2 * count);
    attr.needsUpdate = true;
    if (hbondMesh.current) hbondMesh.current.computeLineDistances();  // for the dashes
  });

  const half = traj.box_nm / 2;
  return (
    <group position={[-half, -half, -half]}>
      <instancedMesh ref={oxygen} args={[undefined, undefined, traj.molecules]} frustumCulled={false}>
        <sphereGeometry args={[O_RADIUS, 16, 12]} />
        <meshStandardMaterial color={colors.o} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={hydrogen} args={[undefined, undefined, 2 * traj.molecules]} frustumCulled={false}>
        <sphereGeometry args={[H_RADIUS, 12, 10]} />
        <meshStandardMaterial color={colors.h} roughness={0.5} />
      </instancedMesh>
      <lineSegments geometry={bonds} frustumCulled={false}>
        <lineBasicMaterial color={colors.bond} />
      </lineSegments>
      {/* hydrogen bonds: dashed, to tell them from the covalent O-H bonds (solid) */}
      <lineSegments ref={hbondMesh} geometry={hbondLines} visible={hbonds} frustumCulled={false}>
        <lineDashedMaterial color={colors.hbond} dashSize={0.02} gapSize={0.015} transparent opacity={0.7} />
      </lineSegments>
      <lineSegments position={[half, half, half]} geometry={edges}>
        <lineBasicMaterial color={colors.box} />
      </lineSegments>
    </group>
  );
}

/** Small time series with a cursor at the current frame; linear scale, labelled with its range. */
function Trace({ values, cursor, label, unit, color, reference }:
  { values: number[]; cursor: number; label: string; unit: string; color: string; reference?: number }) {
  const width = 300;
  const height = 64;
  const lo = Math.min(...values, reference ?? Infinity);
  const hi = Math.max(...values, reference ?? -Infinity);
  const x = (i: number) => (i / (values.length - 1)) * width;
  const y = (v: number) => height - 6 - ((v - lo) / (hi - lo || 1)) * (height - 16);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const i = Math.min(Math.round(cursor), values.length - 1);
  return (
    <div>
      <p className="mb-1 flex justify-between text-faint">
        <span>{label}</span>
        <span className="font-mono text-xs tabular-nums text-fg">{values[i].toFixed(unit === "K" ? 0 : 2)} {unit}</span>
      </p>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-md bg-panel/60" role="img"
           aria-label={`${label}: between ${lo.toFixed(1)} and ${hi.toFixed(1)} ${unit}`}>
        {reference !== undefined && (
          <line x1={0} x2={width} y1={y(reference)} y2={y(reference)} stroke="var(--faint)" strokeDasharray="3 3" strokeWidth={1} />
        )}
        <path d={d} fill="none" stroke={color} strokeWidth={1.5} />
        <circle cx={x(i)} cy={y(values[i])} r={3} fill={color} stroke="var(--surface)" strokeWidth={1.5} />
        <text x={4} y={10} fontSize={9} fill="var(--muted)">{hi.toFixed(unit === "K" ? 0 : 2)}</text>
        <text x={4} y={height - 2} fontSize={9} fill="var(--muted)">{lo.toFixed(unit === "K" ? 0 : 2)}</text>
      </svg>
    </div>
  );
}

export default function WaterReplay() {
  const [traj, setTraj] = useState<Trajectory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [hbonds, setHbonds] = useState(true);
  const [spin, setSpin] = useState(true);
  const [clock] = useState(() => new Clock());
  const light = useLight();
  const colors = light ? COLORS.light : COLORS.dark;

  useEffect(() => {
    let live = true;
    loadLiquid().then((t) => live && setTraj(t)).catch((e) => live && setError(String(e)));
    return () => { live = false; };
  }, [attempt]);

  const perMolecule = useMemo(() => traj?.hbond_counts.map((n) => n / traj.molecules) ?? [], [traj]);
  const time = (f: number) => (traj ? traj.t0_ps + f * traj.dt_ps : 0);
  const togglePlaying = () => { clock.set({ playing: !playing }); setPlaying(!playing); };
  const changeSpeed = (s: number) => { clock.set({ speed: s }); setSpeed(s); };
  const seek = (f: number) => { clock.set({ frame: f }); setFrame(f); };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="relative overflow-hidden rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }}>
        {traj && (
          <Canvas dpr={[1, 2]} camera={{ position: [2.6, 1.6, 3.2], fov: 40, near: 0.05, far: 50 }}>
            <ambientLight intensity={1.1} />
            <directionalLight position={[3, 5, 4]} intensity={2} />
            <Molecules traj={traj} clock={clock} hbonds={hbonds} light={light} onFrame={setFrame} />
            <OrbitControls enableDamping makeDefault autoRotate={spin} autoRotateSpeed={0.6} />
          </Canvas>
        )}
        {!traj && !error && <p className="absolute inset-0 grid place-items-center text-sm text-muted">Loading trajectory (1 MB)…</p>}
        {error && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm">
            <div>
              <p className="text-bad">Could not load the data ({error}).</p>
              <button onClick={() => { setError(null); setAttempt((a) => a + 1); }}
                      className="mt-3 rounded-md bg-panel px-3 py-1.5 hover:bg-line">Try again</button>
            </div>
          </div>
        )}
        <p className="pointer-events-none absolute left-3 top-3 font-mono text-sm text-fg-2">
          {traj ? `t = ${time(frame).toFixed(1)} ps` : ""}
        </p>
        <p className="pointer-events-none absolute bottom-3 right-3 text-xs text-faint">drag to rotate, scroll to zoom</p>
      </div>

      <aside className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-surface p-4 text-sm">
        <div>
          <p className="text-xs uppercase tracking-wide text-accent/80">Liquid water, 298 K</p>
          <p className="mt-1 text-muted">
            {traj ? `${traj.molecules} flexible SPC/Fw molecules in a periodic box ${traj.box_nm.toFixed(3)} nm wide, ` +
              `${traj.density_g_cm3} g/cm³. ${((traj.frames - 1) * traj.dt_ps).toFixed(0)} ps of one production run, ` +
              `a frame every ${Math.round(traj.dt_ps * 1000)} fs.` : "Loading…"}
          </p>
        </div>

        {traj && (
          <>
            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <div className="flex items-center gap-2">
                <button className="w-20 rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                        onClick={togglePlaying}>{playing ? "Pause" : "Play"}</button>
                <select className="rounded-md border border-line-strong bg-panel px-2 py-1.5" value={speed}
                        onChange={(e) => changeSpeed(Number(e.target.value))} aria-label="speed">
                  {[0.1, 0.25, 0.5, 1, 2].map((s) => <option key={s} value={s}>{s}×</option>)}
                </select>
                <label className="ml-auto flex items-center gap-1.5 text-muted">
                  <input type="checkbox" checked={spin} onChange={(e) => setSpin(e.target.checked)} /> turn
                </label>
              </div>
              <input type="range" min={0} max={traj.frames - 1} step={0.1} value={frame} aria-label="time"
                     onChange={(e) => seek(Number(e.target.value))} />
              <p className="flex justify-between font-mono text-xs tabular-nums text-muted">
                <span>{time(frame).toFixed(1)} ps</span>
                <span>{time(0).toFixed(0)}–{time(traj.frames - 1).toFixed(0)} ps</span>
              </p>
            </div>

            <ul className="flex flex-col gap-1.5 border-t border-line pt-3">
              <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colors.o }} />oxygen</li>
              <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colors.h }} />hydrogen</li>
              <li className="flex items-center gap-2">
                <svg width="12" height="4" aria-hidden="true"><line x1="0" x2="12" y1="2" y2="2" stroke={colors.bond} strokeWidth="2" /></svg>
                covalent O–H bond (inside a molecule)
              </li>
              <li>
                <label className="flex items-center gap-2">
                  <svg width="12" height="4" aria-hidden="true"><line x1="0" x2="12" y1="2" y2="2" stroke={colors.hbond} strokeWidth="2" strokeDasharray="3 2" /></svg>
                  hydrogen bond (between molecules)
                  <input className="ml-auto" type="checkbox" checked={hbonds} onChange={(e) => setHbonds(e.target.checked)} aria-label="show hydrogen bonds" />
                </label>
                <span className="mt-0.5 block text-xs text-faint">From an H to the oxygen of a neighbour: O–O below 3.5 Å and
                  O–H···O angle above 150°. On average {Math.round((100 * perMolecule.reduce((a, b) => a + b, 0)) / perMolecule.length / 2)} % of the H atoms have one, which is what
                  holds liquid water together.</span>
              </li>
            </ul>

            <div className="flex flex-col gap-3 border-t border-line pt-3">
              <Trace values={traj.temperature} cursor={frame} label="Temperature" unit="K" color="var(--series-2)"
                     reference={traj.temperature_target} />
              <Trace values={perMolecule} cursor={frame} label="Hydrogen bonds per molecule" unit="" color="var(--series-1)" />
              <p className="text-xs text-faint">
                The temperature of 216 molecules fluctuates by about ±{(298 * Math.sqrt(2 / (3 * traj.atoms))).toFixed(0)} K
                (dashed: the thermostat target). Each bond joins two molecules, so a molecule takes part in twice
                this number. Vibrations (9–20 fs) are faster than the frames and are not shown.
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
