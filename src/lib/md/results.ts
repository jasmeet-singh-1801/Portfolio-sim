// Written by scripts/export_web.py in the md-water repository; never edited by hand.
import results from "@/data/md-results.json";

export type Property = {
  key: string;
  mean: number;
  error: number | null;
  per_seed: number[];
  paper: number | null;
  paper_sd: number | null;
};

export type Results = {
  seeds: number;
  fit_ps: number[];
  properties: Property[];
  rdf: { r_A: number[]; g_oo: number[]; g_oh: number[] };
  msd: { lag_ps: number[]; msd_A2: number[][] };
  scaling?: { machine: string; series: { name: string; n: number[]; seconds: number[]; slope: number }[] };
  term_costs_ms?: Record<string, number>;
  diffusion_checks?: {
    window_ps: number;
    sd_one_window: number;
    window_mean: number;
    tests: Record<string, { D: number; T: number; z: number }>;
    temperature_split: Record<string, { all: number; "centre of mass": number; "rotation and vibration": number }>;
  };
  rotation?: Record<string, { mean: number; error: number | null; per_seed: number[]; paper: number }>;
  kernel_speedup?: { per_step_ms: { numpy_ms: number; compiled_ms: number } };
  thread_scaling?: { threads: number[]; ms_per_step: number[]; serial_fraction: number; load_average: number };
};

export const RESULTS = results as Results;

export function property(key: string): Property {
  const r = RESULTS.rotation?.[key];
  if (r) return { key, mean: r.mean, error: r.error, per_seed: r.per_seed, paper: r.paper, paper_sd: null };
  const p = RESULTS.properties.find((q) => q.key === key);
  if (!p) throw new Error(`md-results.json has no "${key}"`);
  return p;
}

/** Digits so that the error has two significant figures (as liquid_analysis.py prints it). */
export function digits(error: number | null, fallback = 3): number {
  if (!error) return fallback;
  return Math.max(0, 1 - Math.floor(Math.log10(error)));
}
