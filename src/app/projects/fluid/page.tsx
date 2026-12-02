import type { Metadata } from "next";

import Explainer from "@/components/Explainer";
import ProjectHeader from "@/components/ProjectHeader";
import SimFrame from "@/components/SimFrame";
import { FluidSim } from "@/components/Sims";

export const metadata: Metadata = {
  title: "Incompressible Navier-Stokes",
  description: "A 2D fluid running live in the browser: stir dye, or heat it from below to get Rayleigh-Bénard convection.",
};

export default function FluidPage() {
  return (
    <div className="flex flex-col gap-12 pt-6">
      <ProjectHeader slug="fluid"
        lead="Water and air at everyday speeds are incompressible: whatever flows into a region must flow out. Keeping that constraint while the flow carries itself along is the core of every incompressible flow solver." />
      <SimFrame title="Incompressible Navier-Stokes">
        <FluidSim />
      </SimFrame>
      <Explainer blocks={[
        {
          title: "How it works",
          body: (
            <>
              <p>Each step splits the Navier-Stokes equations into parts: add forces (stirring, buoyancy), carry the
                velocity along with itself (advection), then project it onto a divergence-free field.</p>
              <p>The projection solves a Poisson equation ∇²p = ∇·u for the pressure and subtracts ∇p: the pressure
                is exactly what keeps the fluid incompressible (Chorin&apos;s projection method).</p>
            </>
          ),
        },
        {
          title: "Numerics and limits of this demo",
          body: (
            <>
              <p>96 × 96 grid, semi-Lagrangian advection (trace back along the flow and interpolate: stable for any
                step, Stam 1999), Poisson equation by over-relaxed Gauss-Seidel starting from the last pressure.</p>
              <p>The interpolation acts like extra viscosity, so the flow is more viscous than water and dye slowly
                fades. Convection uses the Boussinesq approximation: density changes only enter through buoyancy.</p>
            </>
          ),
        },
        {
          title: "The full project",
          body: (
            <p>The full project uses operator splitting with upwind and semi-Lagrangian advection, Chorin&apos;s
              projection and its own Poisson solver, and studies Rayleigh-Bénard convection. Being reworked.</p>
          ),
        },
      ]} />
    </div>
  );
}
