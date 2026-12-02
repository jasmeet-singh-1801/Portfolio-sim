import type { Metadata } from "next";

import Explainer from "@/components/Explainer";
import ProjectHeader from "@/components/ProjectHeader";
import SimFrame from "@/components/SimFrame";
import { TuringSim } from "@/components/Sims";

export const metadata: Metadata = {
  title: "Turing patterns",
  description: "Gray-Scott reaction-diffusion running live in the browser: spots, coral, stripes and mazes.",
};

export default function TuringPage() {
  return (
    <div className="flex flex-col gap-12 pt-6">
      <ProjectHeader slug="turing"
        lead="Two substances react and spread out at different speeds. Alan Turing showed in 1952 that this alone can turn a nearly uniform mixture into stable spots and stripes, a candidate mechanism for animal coat patterns." />
      <SimFrame title="Turing patterns">
        <TuringSim />
      </SimFrame>
      <Explainer blocks={[
        {
          title: "How it works",
          body: (
            <>
              <p>Gray-Scott model: ∂u/∂t = D<sub>u</sub>∇²u − uv² + F(1 − u) and ∂v/∂t = D<sub>v</sub>∇²v + uv² − (F + k)v.
                v turns u into more v; u is fed in at rate F, v removed at rate F + k.</p>
              <p>Because v spreads half as fast as u, a small bump of v can grow while the surrounding u holds it in
                check: the diffusion-driven (Turing) instability. F and k decide which pattern wins.</p>
            </>
          ),
        },
        {
          title: "Numerics and limits of this demo",
          body: (
            <>
              <p>200 × 200 periodic grid, 9-point Laplacian, explicit Euler with time step 1, which is stable for these
                diffusion constants (D<sub>u</sub> = 1, D<sub>v</sub> = 0.5).</p>
              <p>The explicit step limits the speed: halving the grid spacing would need a four times smaller step.</p>
            </>
          ),
        },
        {
          title: "The full project",
          body: (
            <p>The full project compares the explicit scheme with Crank-Nicolson, which is implicit and stable for
              large steps, and reproduces patterns like a leopard&apos;s spots and a giraffe&apos;s patches. Being reworked.</p>
          ),
        },
      ]} />
    </div>
  );
}
