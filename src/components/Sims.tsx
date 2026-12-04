"use client";

import dynamic from "next/dynamic";

// the simulations need the browser (canvas, WebGL, animation frames), so they render on the client only
function Placeholder() {
  return <div className="rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }} />;
}

export const ReplayViewer = dynamic(() => import("@/components/nbody/ReplayViewer"), { ssr: false, loading: Placeholder });
export const Sandbox = dynamic(() => import("@/components/nbody/Sandbox"), { ssr: false, loading: Placeholder });
export const TuringSim = dynamic(() => import("@/components/turing/TuringSim"), { ssr: false, loading: Placeholder });
export const FluidSim = dynamic(() => import("@/components/fluid/FluidSim"), { ssr: false, loading: Placeholder });
export const WaterReplay = dynamic(() => import("@/components/md/WaterReplay"), { ssr: false, loading: Placeholder });
export const MDSim = dynamic(() => import("@/components/md/MDSim"), { ssr: false, loading: Placeholder });
export const HeroDisk = dynamic(() => import("@/components/HeroDisk"), { ssr: false });
