import type { Metadata } from "next";

import Explainer from "@/components/Explainer";
import ProjectHeader from "@/components/ProjectHeader";
import SimFrame from "@/components/SimFrame";
import { MDSim } from "@/components/Sims";

export const metadata: Metadata = {
  title: "Molecular dynamics",
  description: "Lennard-Jones particles running live in the browser: melt a crystal and evaporate the liquid.",
};

export default function MDPage() {
  return (
    <div className="flex flex-col gap-12 pt-6">
      <ProjectHeader slug="md"
        lead="Molecular dynamics follows every atom with Newton's equations. Melting, boiling and diffusion are not put in: they come out of the forces between the particles and the temperature." />
      <SimFrame title="Molecular dynamics">
        <MDSim />
      </SimFrame>
      <Explainer blocks={[
        {
          title: "How it works",
          body: (
            <>
              <p>Lennard-Jones potential U(r) = 4ε[(σ/r)¹² − (σ/r)⁶]: strong repulsion at short range, weak attraction
                further out, cut off at 2.5σ. Positions and velocities advance with velocity Verlet.</p>
              <p>A thermostat rescales the velocities slightly each step so the temperature relaxes to the target
                (Berendsen). At low temperature the attraction holds a hexagonal crystal together.</p>
            </>
          ),
        },
        {
          title: "Numerics and limits of this demo",
          body: (
            <>
              <p>400 particles in a periodic box with the minimum-image convention; a cell list only checks
                neighbouring cells, so the cost grows like N, not N².</p>
              <p>2D and a simple potential: no charges, no molecules. The Berendsen thermostat gives the right average
                temperature but not exactly the right fluctuations.</p>
            </>
          ),
        },
        {
          title: "The full project",
          body: (
            <p>The full project simulates water: flexible SPC molecules with Lennard-Jones and Coulomb forces,
              constraints (SHAKE/RATTLE), periodic boundaries and Ewald or particle-mesh Ewald summation for the
              long-range Coulomb part. Being reworked.</p>
          ),
        },
      ]} />
    </div>
  );
}
