// light versions of the report figures (copied by scripts/export_web.py --report-to); keep in step with REPORT_FIGURES
import type { StaticImageData } from "next/image";

import animationBeforeAfter from "@/assets/nbody/report/light/animation_before_after.png";
import barnesHut from "@/assets/nbody/report/light/barnes_hut.png";
import bigGalaxy from "@/assets/nbody/report/light/big_galaxy.png";
import convergence from "@/assets/nbody/report/light/convergence.png";
import eulerInstability from "@/assets/nbody/report/light/euler_instability.png";
import falseChaos from "@/assets/nbody/report/light/false_chaos.png";
import fixedCentres from "@/assets/nbody/report/light/fixed_centres.png";
import galaxySnapshots from "@/assets/nbody/report/light/galaxy_snapshots.png";
import jacobian from "@/assets/nbody/report/light/jacobian.png";
import jplFrame from "@/assets/nbody/report/light/jpl_frame.png";
import kepler from "@/assets/nbody/report/light/kepler.png";
import parallel from "@/assets/nbody/report/light/parallel.png";
import precession from "@/assets/nbody/report/light/precession.png";
import softening from "@/assets/nbody/report/light/softening.png";
import validationBeforeAfter from "@/assets/nbody/report/light/validation_before_after.png";

/** The report's own figures, shown in the light theme; the dark versions are passed to ReportFigure. */
export const LIGHT_FIGURES: Record<string, StaticImageData> = {
  animation_before_after: animationBeforeAfter,
  barnes_hut: barnesHut,
  big_galaxy: bigGalaxy,
  convergence: convergence,
  euler_instability: eulerInstability,
  false_chaos: falseChaos,
  fixed_centres: fixedCentres,
  galaxy_snapshots: galaxySnapshots,
  jacobian: jacobian,
  jpl_frame: jplFrame,
  kepler: kepler,
  parallel: parallel,
  precession: precession,
  softening: softening,
  validation_before_after: validationBeforeAfter,
};
