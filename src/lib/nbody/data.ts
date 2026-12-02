export type RunInfo = {
  id: string;
  title: string;
  label: string;
  group: string;
  description: string;
  file: string;
  bodies: number;
  frames: number;
  extent: number;
  /** float32 for few bodies (positions / extent), int16 for galaxies (positions / extent * 32767) */
  dtype: "int16" | "float32";
  masses: number[];
  names: string[] | null;
  /** planet -> names of its moons in this run */
  moons?: Record<string, string[]> | null;
  dtPerFrame: number;
  dayPerUnit: number | null;
  integrator: string;
  force: string;
  energyError: number[];
};

export type Run = RunInfo & {
  /** positions divided by the run's extent, (frame, body, xyz) flattened */
  positions: Float32Array;
};

const BASE = "/data/nbody";

export async function loadManifest(): Promise<RunInfo[]> {
  const res = await fetch(`${BASE}/manifest.json`);
  if (!res.ok) throw new Error(`manifest.json: ${res.status}`);
  return (await res.json()).runs;
}

export async function loadRun(info: RunInfo): Promise<Run> {
  const res = await fetch(`${BASE}/${info.file}`);
  if (!res.ok) throw new Error(`${info.file}: ${res.status}`);
  // little endian, written by scripts/export_web.py in the simulation repo
  const buffer = await res.arrayBuffer();
  if (info.dtype === "float32") return { ...info, positions: new Float32Array(buffer) };
  const raw = new Int16Array(buffer);
  const positions = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) positions[i] = raw[i] / 32767;
  return { ...info, positions };
}

/** "3.2 years", "41 days" for runs in physical units, "t = 4.21" otherwise. */
export function formatTime(t: number, dayPerUnit: number | null): string {
  if (dayPerUnit === null) return `t = ${t.toFixed(2)}`;
  const days = t * dayPerUnit;
  return days < 730 ? `${days.toFixed(0)} days` : `${(days / 365.25).toFixed(1)} years`;
}

/** Distinct bright colours; a dominant mass (star) is gold. Same palette as the Python animation. */
export const PALETTE = ["#ffd166", "#4cc9f0", "#f72585", "#80ed99", "#ff9f1c", "#b388ff",
  "#90e0ef", "#e9ff70", "#ff6b6b", "#c0fdfb", "#f4a261", "#cdb4db", "#ffafcc", "#a8dadc", "#e76f51"];
/** The same hues, darker, for a white background (light theme) */
export const LIGHT_PALETTE = ["#d97706", "#0284c7", "#db2777", "#16a34a", "#ea580c", "#7c3aed",
  "#0891b2", "#65a30d", "#dc2626", "#0d9488", "#c2410c", "#9333ea", "#e11d48", "#0f766e", "#b45309"];

/** a PALETTE colour in the current theme */
export function themed(color: string, light: boolean): string {
  const i = PALETTE.indexOf(color);
  return light && i >= 0 ? LIGHT_PALETTE[i] : color;
}

export function bodyColors(masses: number[], light = false): string[] {
  const n = masses.length;
  const heaviest = masses.indexOf(Math.max(...masses));
  const others = masses.filter((_, i) => i !== heaviest).sort((a, b) => a - b);
  const median = others.length ? others[Math.floor(others.length / 2)] : 0;
  const palette = light ? LIGHT_PALETTE : PALETTE;
  if (n > 1 && masses[heaviest] > 10 * median) {
    return masses.map((_, i) => (i === heaviest ? palette[0] : palette[(i % (palette.length - 1)) + 1]));
  }
  return masses.map((_, i) => palette[i % palette.length]);
}

/**
 * Sphere radius in screen pixels, the same at any zoom: sizes relative to the system would make the Sun
 * cover the inner orbits of the whole solar system. Masses within a factor 1000: radius ~ m^(1/3), as for
 * equal density (half the mass, 0.79 times the radius); wider ranges grow with log mass.
 */
export function bodyRadii(masses: number[]): number[] {
  const max = Math.max(...masses);
  const min = Math.min(...masses);
  if (max / min < 1 + 1e-12) return masses.map(() => 6);
  if (max / min <= 1e3) return masses.map((m) => Math.max(3, 9 * Math.cbrt(m / max)));
  const lo = Math.log10(min);
  const span = Math.log10(max) - lo;
  return masses.map((m) => 3 + 6 * ((Math.log10(m) - lo) / span));
}
