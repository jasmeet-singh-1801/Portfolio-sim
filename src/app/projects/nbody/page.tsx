import type { Metadata } from "next";
import { type StaticImageData } from "next/image";
import Link from "next/link";

import barnesHut from "@/assets/nbody/report/dark/barnes_hut.png";
import bigGalaxy from "@/assets/nbody/report/dark/big_galaxy.png";
import eulerInstability from "@/assets/nbody/report/dark/euler_instability.png";
import falseChaos from "@/assets/nbody/report/dark/false_chaos.png";
import precession from "@/assets/nbody/report/dark/precession.png";
import Explainer from "@/components/Explainer";
import ReportFigure from "@/components/nbody/ReportFigure";
import ProjectHeader from "@/components/ProjectHeader";
import SimFrame from "@/components/SimFrame";
import { ReplayViewer, Sandbox } from "@/components/Sims";
import { N } from "@/lib/nbody/report";
import { loadThumbs } from "@/lib/nbody/thumbs";

export const metadata: Metadata = {
  title: "Gravitational N-body simulation",
  description: "Symplectic integrators, Barnes-Hut, Wisdom-Holman and a stability study of the solar system, with runs to explore in 3D.",
};

const built: [string, React.ReactNode][] = [
  ["Integrators", "Velocity Verlet, symplectic and explicit Euler, and Wisdom-Holman: each planet follows its exact Kepler orbit (universal variables) and only the small planet-planet pulls are added as kicks."],
  ["Forces", <>Direct summation compiled with Numba on all cores (<N k="directGain" /> times faster than the first version at 10 000 bodies), a Barnes-Hut octree, and particle-particle particle-mesh (P3M) with FFTs.</>],
  ["Data", "Initial conditions of the solar system from JPL Horizons, periodic three-body orbits, and disk galaxies with 200 and 5000 stars set up with a stable rotation curve."],
  ["Checks", "Comparison with exact two- and three-body solutions, convergence orders, conservation of energy, momentum and phase-space volume, and an automated test suite run on every push."],
];

const figures: { image: StaticImageData; name: string; title: string; text: React.ReactNode }[] = [
  {
    image: barnesHut,
    name: "barnes_hut",
    title: "Barnes-Hut against direct summation",
    text: <>The direct sum costs N² (fitted slope <N k="directSlope" />), the tree code grows with slope <N k="bhSlope" />. At opening angle 0.5 the median force error is <N k="bhMedHalf" />, <N k="bhSpeedup" /> times faster than the direct sum for 10 000 bodies.</>,
  },
  {
    image: bigGalaxy,
    name: "big_galaxy",
    title: "A disk of 5000 stars",
    text: <>Stars coloured by their starting angle: the inner disk turns faster, so the colours wind up into spirals and then mix. Barnes-Hut forces, relative energy error <N k="bigE" /> over the run.</>,
  },
  {
    image: precession,
    name: "precession",
    title: "Why the solar system needs a better integrator",
    text: <>Velocity Verlet with a 1-day step turns Mercury&apos;s perihelion by <N k="precVerletOne" /> arcseconds per century; the real value is about 532. Wisdom-Holman gives <N k="precWHFour" /> with a 4-day step. The false precession drives Mars&apos; eccentricity to <N k="marsEmaxVerlet" /> within 200 000 years.</>,
  },
  {
    image: falseChaos,
    name: "false_chaos",
    title: "False chaos from round-off",
    text: <>Comparing two nearby orbits finds exponential growth even for the Sun and Mercury alone, which cannot be chaotic: round-off in the orbit sizes is stretched by the orbital shear (accumulated growth <N k="falseLogSum" /> after 100 000 years). Following the linearised motion instead (tangent vector) shows the true, slow growth (<N k="tangentLogSum" />).</>,
  },
  {
    image: eulerInstability,
    name: "euler_instability",
    title: "An exact orbit that cannot last",
    text: <>Euler&apos;s collinear three-body solution is unstable: a deviation grows <N k="eulerMultiplier" /> times per period. Initial data stored to 8 digits broke the orbit after <N k="eulerBreakOld" /> periods; even exact data breaks after <N k="eulerBreakNew" /> because of round-off.</>,
  },
];

export default async function NBodyPage() {
  const thumbs = await loadThumbs();
  return (
    <div className="flex flex-col gap-16 pt-6">
      <ProjectHeader slug="nbody"
        lead="Bodies that attract each other by gravity, from three stars on a figure-eight to the solar system and galaxies of thousands of stars. The work is in getting the numerics right: integrators that keep the physics intact over long times, force methods that scale, and checks against exact solutions." />

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl">Explore the runs</h2>
        <p className="max-w-3xl text-muted">
          Computed in Python and stored with their energy error; the browser only draws them. Pick a run below the
          viewer. The 5000-star galaxy uses the Barnes-Hut tree code, the giant planets the Wisdom-Holman integrator.
        </p>
        <SimFrame title="N-body runs">
          <ReplayViewer thumbs={thumbs} />
        </SimFrame>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl">Try it yourself</h2>
        <p className="max-w-3xl text-muted">
          A small simulation running live in your browser, with the same three textbook integrators as the Python code.
          Start with an experiment, or build your own system and race two integrators from the same start.
        </p>
        <SimFrame title="N-body sandbox">
          <Sandbox />
        </SimFrame>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-3xl">How the methods work</h2>
        <Explainer blocks={[
          {
            title: "Velocity Verlet",
            body: (
              <>
                <p>Half a kick (velocity from the force), a full drift (position from the velocity), the second half kick
                  with the new force. Second order, and symplectic: it preserves phase-space volume.</p>
                <p>So its energy error oscillates instead of drifting away, which is why it works for long runs while
                  explicit Euler spirals outwards (try both in the sandbox).</p>
              </>
            ),
          },
          {
            title: "Wisdom-Holman",
            body: (
              <>
                <p>Around a star, almost all of the motion is a Kepler orbit, which can be solved exactly. Wisdom-Holman
                  moves every planet along its exact orbit and adds only the small pulls between planets as kicks.</p>
                <p>The error is about the planet/star mass ratio (10⁻³) times that of Verlet: Mercury&apos;s perihelion
                  precession comes out right with a 4-day step, where Verlet would need minutes.</p>
              </>
            ),
          },
          {
            title: "Barnes-Hut",
            body: (
              <>
                <p>A direct sum needs every pair: N² forces. Barnes-Hut sorts the bodies into an octree and replaces
                  a distant group by one point at its centre of mass, if the group looks small enough from where the
                  force is wanted (opening angle θ).</p>
                <p>Cost grows like N log N; the error is controlled by θ and checked against the direct sum.</p>
              </>
            ),
          },
        ]} />
      </section>

      <section>
        <h2 className="text-3xl">What is inside</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          {built.map(([title, text]) => (
            <div key={title} className="lift rounded-xl border border-line bg-surface/40 p-5 hover:border-accent/40">
              <dt className="font-medium">{title}</dt>
              <dd className="mt-2 text-sm text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl">Results</h2>
          <Link href="/projects/nbody/validation" className="rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent hover:bg-accent/10">
            Every validation and correction, before and after →
          </Link>
        </div>
        {figures.map((f) => (
          <figure key={f.title} className="flex flex-col gap-3">
            <ReportFigure image={f.image} name={f.name} alt={f.title} />
            <figcaption className="max-w-3xl">
              <span className="font-medium">{f.title}. </span>
              <span className="text-muted">{f.text}</span>
            </figcaption>
          </figure>
        ))}
      </section>

      <section className="max-w-3xl">
        <h2 className="text-3xl">Is the solar system stable?</h2>
        <p className="mt-3 text-muted">
          Published long integrations find that the planets&apos; positions become unpredictable after a few million
          years (Laskar 1989; Sussman &amp; Wisdom 1992). I am measuring this with four perturbed copies of the solar
          system over 50 million years.
        </p>
        <p className="mt-3 text-muted">
          So far the orbits stay bounded for <N k="stabYears" /> million years: the semi-major axes barely move,
          Mercury&apos;s eccentricity reaches <N k="stabMercuryEmax" /> and the energy error stays below{" "}
          <N k="stabEnergy" />. The Lyapunov time is not settled yet. With a 4-day step the separation of nearby
          orbits still grows like a regular orbit&apos;s, with no chaos in 50 million years, unlike the published
          results. With an 8-day step it grows exponentially, at <N k="stabLamEight" /> e-folds per million years, but
          the bursts start when Mercury&apos;s orbit gets eccentric, which points to a step too large for Mercury
          rather than real chaos.
        </p>
        <p className="mt-3 text-muted">
          Two checks are next: the general-relativistic advance of Mercury&apos;s perihelion (43&Prime; per century,
          now added to the integrator), which is known to matter for Mercury&apos;s long-term chaos, and a smaller
          step to show the 4-day result has converged.
        </p>
      </section>

    </div>
  );
}
