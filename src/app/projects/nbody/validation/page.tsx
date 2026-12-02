import type { Metadata } from "next";
import { type StaticImageData } from "next/image";
import Link from "next/link";

import animation from "@/assets/nbody/report/dark/animation_before_after.png";
import barnesHut from "@/assets/nbody/report/dark/barnes_hut.png";
import bigGalaxy from "@/assets/nbody/report/dark/big_galaxy.png";
import convergence from "@/assets/nbody/report/dark/convergence.png";
import eulerInstability from "@/assets/nbody/report/dark/euler_instability.png";
import falseChaos from "@/assets/nbody/report/dark/false_chaos.png";
import fixedCentres from "@/assets/nbody/report/dark/fixed_centres.png";
import galaxy from "@/assets/nbody/report/dark/galaxy_snapshots.png";
import jacobian from "@/assets/nbody/report/dark/jacobian.png";
import jplFrame from "@/assets/nbody/report/dark/jpl_frame.png";
import kepler from "@/assets/nbody/report/dark/kepler.png";
import parallel from "@/assets/nbody/report/dark/parallel.png";
import precession from "@/assets/nbody/report/dark/precession.png";
import softening from "@/assets/nbody/report/dark/softening.png";
import validation from "@/assets/nbody/report/dark/validation_before_after.png";
import ReportFigure from "@/components/nbody/ReportFigure";
import { N } from "@/lib/nbody/report";

export const metadata: Metadata = {
  title: "N-body: validation and corrections",
  description: "Every correction and validation of the N-body simulation, with the numbers before and after.",
};

type Kind = "Correctness fix" | "Validation fix" | "New capability" | "Speed-up" | "Presentation";

type Item = {
  title: string;
  kind: Kind;
  before: React.ReactNode;
  after: React.ReactNode;
  numbers?: [React.ReactNode, React.ReactNode, React.ReactNode][];
  figure?: StaticImageData;
  figureName?: string;
  /** the outcome: a one-line takeaway and the numbers behind it */
  verdict: { take: React.ReactNode; detail: React.ReactNode };
};

const KIND_EDGE: Record<Kind, string> = {
  "Correctness fix": "border-bad",
  "Validation fix": "border-warn",
  "New capability": "border-ok",
  "Speed-up": "border-accent",
  Presentation: "border-line-strong",
};

const KIND_STYLE: Record<Kind, string> = {
  "Correctness fix": "bg-bad/15 text-bad",
  "Validation fix": "bg-warn/15 text-warn",
  "New capability": "bg-ok/15 text-ok",
  "Speed-up": "bg-accent/15 text-accent",
  Presentation: "bg-panel text-fg-2",
};

const ITEMS: Item[] = [
  {
    title: "Disk galaxy",
    kind: "Correctness fix",
    before: <>No softening, a time step of two steps per inner orbit, the central mass at rest (total momentum <N k="galOldP" />, so the disk drifted) and almost no random velocities. The inner stars were thrown out and the animation scaled its box to the furthest one (<N k="galOldFar" /> length units), so the disk looked like a small ball.</>,
    after: <>An exponential disk with the exact thin-disk rotation curve (Freeman 1970), random velocities from the Toomre parameter Q = 1.5, centre-of-mass frame, softening 0.05 and a step of 0.002. Close to equilibrium: kinetic energy <N k="galT" />, potential energy <N k="galU" />, so 2T ≈ −U.</>,
    numbers: [
      ["largest relative energy error", <N key="a" k="galOldE" />, <N key="b" k="galNewE" />],
      ["stars beyond R = 10 at t = 10 (of 200)", <N key="a" k="galOldEsc" />, <N key="b" k="galNewEsc" />],
      ["disk thickness at t = 10", <N key="a" k="galOldZ" />, <N key="b" k="galNewZ" />],
    ],
    figure: galaxy,
    figureName: "galaxy_snapshots",
    verdict: {
      take: "The old galaxy was a numerical artefact, not physics.",
      detail: <>The energy error fell from <N k="galOldE" /> to <N k="galNewE" /> and no star escapes. The small remaining thickening is real: with 200 stars, close passes between single stars heat the disk.</>,
    },
  },
  {
    title: "Softening",
    kind: "New capability",
    before: "Distances below a tolerance were clamped, which prevents division by zero but not the huge forces of a close encounter.",
    after: "Optional Plummer softening r → √(r² + ε²) in the forces and in the potential energy, so the reported energy belongs to the same Hamiltonian that is integrated. With ε = 0 the results are unchanged.",
    numbers: [["head-on collision of two masses: final energy error", <N key="a" k="softOld" />, <N key="b" k="softNew" />]],
    figure: softening,
    figureName: "softening",
    verdict: {
      take: "It makes the galaxy possible.",
      detail: "The time step must resolve the softened passage time √(ε³/GM): a tenth of it works, the full value fails. With ε = 0 every result is unchanged.",
    },
  },
  {
    title: "Phase-space volume (Jacobian determinant)",
    kind: "Validation fix",
    before: "For a symplectic integrator the one-step Jacobian has determinant exactly 1. It was estimated with forward differences and step 10⁻⁸, where round-off dominates, so the volume seemed to drift.",
    after: "Central differences with step 10⁻⁵, checked against the exact Jacobian of explicit Euler.",
    numbers: [["phase-space volume error, velocity Verlet", <N key="a" k="jacOld" />, <N key="b" k="jacNew" />]],
    figure: jacobian,
    figureName: "jacobian",
    verdict: {
      take: "The check now measures the integrator instead of round-off.",
      detail: <>The volume error fell from <N k="jacOld" /> to <N k="jacNew" />, almost 2000 times smaller, at twice the computing cost.</>,
    },
  },
  {
    title: "Kepler validation",
    kind: "Validation fix",
    before: "The period was taken from the second autocorrelation peak, which is two periods, so T² was off by a factor 4. \"Kepler's laws verified\" was printed whenever the eccentricity was near 0.5, without checking any law.",
    after: "The period is the time between pericentre passages, interpolated between steps; each law gets a measured deviation and a pass/fail against a stated tolerance.",
    numbers: [
      [<>period (exact <N key="e" k="kepExact" />)</>, <N key="a" k="kepOld" />, <N key="b" k="kepNew" />],
      ["error of Kepler's third law (%)", <N key="a" k="kepOldErr" />, <N key="b" k="kepNewErr" />],
    ],
    figure: kepler,
    figureName: "kepler",
    verdict: {
      take: "A check that can fail.",
      detail: <>The old one printed a period twice too long and a success whatever happened. On this very eccentric orbit (e = 0.82) the first law now honestly fails, deviation <N k="kepLawOne" />: Verlet&apos;s ellipse slowly turns.</>,
    },
  },
  {
    title: "Convergence study",
    kind: "Validation fix",
    before: <>Step sizes up to 0.1, where the orbit is destroyed (position error <N k="convWorst" /> on an orbit of size 1), and two different total times mixed.</>,
    after: "Only step sizes that resolve the orbit, with one total time.",
    numbers: [["fitted order of velocity Verlet (expected 2)", <N key="a" k="convOld" />, <N key="b" k="convNew" />]],
    figure: convergence,
    figureName: "convergence",
    verdict: {
      take: <>Velocity Verlet&apos;s measured order is <N k="convNew" />, as theory says.</>,
      detail: <>The old fit (<N k="convOld" />) mixed converged runs with runs where the orbit was destroyed, position error <N k="convWorst" /> on an orbit of size 1.</>,
    },
  },
  {
    title: "Validation script",
    kind: "Validation fix",
    before: <>The script crashed on its first test (exit code <N k="valOldExit" />): the analytic two-body solver wrote one time step too many, and a 2D cross product fails in NumPy 2. The three-body comparison used a slightly wrong time grid for the exact solution.</>,
    after: "The script runs and writes all six plots; the exact solutions use the same time grid as the simulation.",
    numbers: [
      ["plots written (of 6)", <N key="a" k="valOldCount" />, <N key="b" k="valNewCount" />],
      ["largest Euler position error, same simulation", <N key="a" k="valOldEuler" />, <N key="b" k="valNewEuler" />],
      ["largest Lagrange position error, same simulation", <N key="a" k="valOldLagrange" />, <N key="b" k="valNewLagrange" />],
    ],
    figure: validation,
    figureName: "validation_before_after",
    verdict: {
      take: "The integrator was fine; the old check was not.",
      detail: "Same simulation, but the old validation made it look 94 (Euler) and 23 (Lagrange) times worse than it is, and crashed before writing a single plot.",
    },
  },
  {
    title: "Two fixed centres",
    kind: "Correctness fix",
    before: "The scenario lists two bodies that should stay fixed, but this was never read, so the \"fixed\" centres moved. The initial orbit also passed so close to a centre that it did not converge as the step was reduced.",
    after: "Fixed bodies keep their state and still attract the others. Euler's integral, a second conserved quantity that was implemented but never used, is now the check; a new initial orbit converges.",
    numbers: [
      ["largest displacement of a fixed centre", <N key="a" k="fcOldMove" />, "0"],
      ["new run: energy error, error of Euler's integral", "", <><N k="fcNewE" />, <N k="fcNewI" /></>],
    ],
    figure: fixedCentres,
    figureName: "fixed_centres",
    verdict: {
      take: "The scenario now simulates the problem it is named after.",
      detail: <>The centres moved by <N k="fcOldMove" /> before. Euler&apos;s integral, a second conserved quantity, now checks every run (error <N k="fcNewI" />); the initial orbit was changed on purpose so that it converges.</>,
    },
  },
  {
    title: "Solar system frame",
    kind: "Correctness fix",
    before: "The JPL data are relative to the Sun, so the Sun started at rest and the whole system drifted.",
    after: "Centre-of-mass frame of the simulated bodies.",
    numbers: [[<>centre of mass after <N key="y" k="jplYears" /> years (AU)</>, <N key="a" k="jplOld" />, <N key="b" k="jplNew" />]],
    figure: jplFrame,
    figureName: "jpl_frame",
    verdict: {
      take: "The whole system no longer drifts.",
      detail: <>The centre of mass moved <N k="jplOld" /> AU in <N k="jplYears" /> years, now <N k="jplNew" />. Small for short runs, but it matters for the 50-million-year stability study.</>,
    },
  },
  {
    title: "Periodic three-body orbits",
    kind: "Correctness fix",
    before: "The orbits ran for a fixed length unrelated to their period, so they never closed. Two had sign typos in the initial momenta: non-zero total momentum, a drifting system and a different, non-periodic orbit. Every tiny step was stored: dragonfly used 8 million steps and about 1.2 GB.",
    after: "Sign typos fixed, each orbit runs exactly one measured period (figure-8: 6.3259, as in the literature), and a new option stores only every n-th state, bit for bit the same as a full run.",
    verdict: {
      take: "Two orbits were wrong; now every orbit closes after one period.",
      detail: "Broucke R1 and dragonfly had sign typos and ran different, non-periodic orbits. Storing every n-th state cut the memory from about 1.2 GB to 0.14 MB, bit for bit the same.",
    },
  },
  {
    title: "Verlet force reuse",
    kind: "Speed-up",
    before: "Velocity Verlet computed the force at the new positions, and the next step computed the same force again.",
    after: "The force is reused; results are bit for bit identical.",
    numbers: [["1000 galaxy steps (s)", <N key="a" k="speedOld" />, <N key="b" k="speedNew" />]],
    verdict: {
      take: "Twice as fast, identical results.",
      detail: <>One force evaluation per step instead of two: 1000 galaxy steps take <N k="speedNew" /> s instead of <N k="speedOld" /> s.</>,
    },
  },
  {
    title: "Barnes-Hut tree code",
    kind: "New capability",
    before: "Only direct summation (cost N²) and a P3M solver with large errors.",
    after: "An octree in Numba with opening angle θ, bodies sorted in tree order, and the spurious net force of the tree removed.",
    numbers: [
      ["slope of cost against N (direct sum: N²)", <N key="a" k="directSlope" />, <N key="b" k="bhSlope" />],
      ["one force evaluation at N = 10 000 (ms)", <N key="a" k="directTenK" />, <N key="b" k="bhTenK" />],
    ],
    figure: barnesHut,
    figureName: "barnes_hut",
    verdict: {
      take: "Large numbers of bodies become affordable.",
      detail: <>The cost grows like N<sup><N k="bhSlope" /></sup> instead of N<sup><N k="directSlope" /></sup>; at opening angle 0.5 the median force error is <N k="bhMedHalf" />, checked against direct summation.</>,
    },
  },
  {
    title: "A larger galaxy",
    kind: "New capability",
    before: "200 stars, the most the direct sum allowed in reasonable time.",
    after: "5000 stars with Barnes-Hut, generated on loading.",
    numbers: [["relative energy error over the run", "", <N key="b" k="bigE" />]],
    figure: bigGalaxy,
    figureName: "big_galaxy",
    verdict: {
      take: "25 times more stars, with the errors stated.",
      detail: <>The tree&apos;s approximation shows in the conserved quantities (energy error <N k="bigE" /> over the run); it is reported rather than hidden.</>,
    },
  },
  {
    title: "Parallel and compiled code",
    kind: "Speed-up",
    before: "Direct sum and tree walk on one core; for few bodies the Python loop around the force took most of the time.",
    after: "Allocation-free direct sum on all cores, tree walk in tree order on all cores, and the whole time loop compiled for few bodies.",
    numbers: [
      ["direct sum, 10 000 bodies", "1×", <><N key="b" k="directGain" />×</>],
      ["Barnes-Hut, 10 000 to 100 000 bodies", "1×", <><N key="b" k="bhGainSmall" />–<N key="c" k="bhGainLarge" />×</>],
      ["few bodies: compiled time loop", "1×", <><N key="b" k="loopGain" />×</>],
    ],
    figure: parallel,
    figureName: "parallel",
    verdict: {
      take: <><N k="directGain" /> times faster direct summation, same results.</>,
      detail: <>Barnes-Hut is <N k="bhGainSmall" />–<N k="bhGainLarge" /> times faster, few-body runs <N k="loopGain" /> times with the compiled time loop; every result is bit for bit unchanged.</>,
    },
  },
  {
    title: "P3M forces",
    kind: "Correctness fix",
    before: "The particle-mesh force lacked the short-range term and the right Green's function, and the grid was fixed.",
    after: "Correct split into long and short range, deconvolution of the cloud-in-cell assignment, compiled, and a grid size chosen from N.",
    numbers: [
      ["median force error, N = 1000", <N key="a" k="pmOldMed" />, <N key="b" k="pmNewMed" />],
      ["time, N = 1000 (ms)", <N key="a" k="pmOldTime" />, <N key="b" k="pmNewTime" />],
    ],
    verdict: {
      take: "The mesh method now gives the right forces.",
      detail: <>Median force error from <N k="pmOldMed" /> to <N k="pmNewMed" />, and the time at N = 1000 from <N k="pmOldTime" /> to <N k="pmNewTime" /> ms. For the concentrated systems simulated here Barnes-Hut stays the better method.</>,
    },
  },
  {
    title: "Barnes-Hut momentum",
    kind: "Correctness fix",
    before: "The tree breaks Newton's third law, so the total momentum of a galaxy drifted.",
    after: "The spurious net force is removed each step.",
    numbers: [["total momentum at the end", <N key="a" k="momRawP" />, <N key="b" k="momFixP" />]],
    verdict: {
      take: "Total momentum is conserved to round-off.",
      detail: <>From <N k="momRawP" /> to <N k="momFixP" />. This fixes a global quantity; it does not, and cannot, make single orbits exact.</>,
    },
  },
  {
    title: "Integrator for the solar system",
    kind: "New capability",
    before: "Velocity Verlet with a 1-day step gives Mercury a false perihelion precession and, through it, drives Mars' eccentricity up.",
    after: "Wisdom-Holman: exact Kepler orbits around the Sun plus planet-planet kicks.",
    numbers: [
      [<>Mercury&apos;s precession, arcsec per century (about 532 expected)</>, <N key="a" k="precVerletOne" />, <N key="b" k="precWHFour" />],
      ["Mars' largest eccentricity in 200 000 years", <N key="a" k="marsEmaxVerlet" />, <N key="b" k="marsEmaxWH" />],
    ],
    figure: precession,
    figureName: "precession",
    verdict: {
      take: "Wisdom-Holman gets Mercury right where Verlet fails.",
      detail: <>Verlet with a 1-day step gives <N k="precVerletOne" />″ per century, Wisdom-Holman <N k="precWHFour" />″ with a 4-day step (about 532 expected), and Mars&apos; eccentricity stays below <N k="marsEmaxWH" /> instead of climbing to <N k="marsEmaxVerlet" />.</>,
    },
  },
  {
    title: "Measuring chaos",
    kind: "Validation fix",
    before: "Two nearby orbits: their round-off differences in the orbit sizes grow like a random walk and the orbital shear stretches them, which looks like chaos even for a single planet.",
    after: "The tangent vector of the integrator's own linearised map, with derivatives written out by hand and checked against complex-step differentiation.",
    numbers: [["Sun and Mercury: accumulated growth after 100 000 years", <N key="a" k="falseLogSum" />, <N key="b" k="tangentLogSum" />]],
    figure: falseChaos,
    figureName: "false_chaos",
    verdict: {
      take: "A Lyapunov exponent that is not fooled by round-off.",
      detail: <>For the Sun and Mercury alone, which cannot be chaotic, two nearby orbits show a growth of <N k="falseLogSum" /> after 100 000 years; the tangent vector gives <N k="tangentLogSum" />, the true, slow growth.</>,
    },
  },
  {
    title: "Euler and Lagrange initial data",
    kind: "Correctness fix",
    before: <>The exact three-body solutions were stored to 8 digits, <N k="eulerOldError" /> away from the exact orbit. Euler&apos;s orbit amplifies deviations <N k="eulerMultiplier" /> times per period.</>,
    after: "Initial data at full double precision, with a test that they match the exact solution.",
    numbers: [["Euler orbit breaks up after (periods)", <N key="a" k="eulerBreakOld" />, <N key="b" k="eulerBreakNew" />]],
    figure: eulerInstability,
    figureName: "euler_instability",
    verdict: {
      take: "The break-up is now real physics, not a rounding error in the data.",
      detail: <>With 8-digit initial data the orbit broke after <N k="eulerBreakOld" /> periods, now after <N k="eulerBreakNew" />. Deviations grow <N k="eulerMultiplier" /> times per period, so round-off alone breaks it soon after.</>,
    },
  },
  {
    title: "Animations",
    kind: "Presentation",
    before: "A tilted 3D view for every scenario, colours that vanish on black, all bodies the same size, the box set by the largest coordinate.",
    after: "Planar systems drawn flat and centred, fading trails, size growing with mass, planet names, and the energy error shown below the orbit.",
    figure: animation,
    figureName: "animation_before_after",
    verdict: {
      take: "No result changes, but the quality of each run becomes visible.",
      detail: "Sizes grow with mass, planets carry their names, and the energy error runs below the orbit.",
    },
  },
];

const SMALLER: [string, string, string][] = [
  ["Two-body tests", "compared the analytic solution with itself, could never fail", "compare the integrator with the analytic orbit"],
  ["Three-body analytic time grid", "t slightly off; hid an error of 1.26·10⁻³", "t = k dt, tolerance per integrator order"],
  ["Plot options", "--no-animate and \"show\" ignored, two crashes", "work as documented"],
  ["Force calculator choice", "the setting at start-up was always used", "the chosen one is used"],
  ["Running other scenarios", "edit config.py", "command-line options"],
  ["Verdict texts", "emoji, \"validated\" without a check", "measured value and limit"],
  ["Dependencies", "pytest as a runtime dependency, no Python version", "test extras, Python ≥ 3.11"],
  ["Continuous integration", "GitLab file that never ran", "GitHub Actions, Python 3.11–3.13"],
  ["Unused code", "a wrong unit conversion, debug prints, star imports", "removed, results bit for bit unchanged"],
  ["Plots for 5000 bodies", "initial plot 32 s, one arrow and two labels per body", "1 s, no per-body labels above 50 bodies"],
  ["Planetary scenario", "a planet's momentum changed without the star's, the system drifted", "every scenario tested for zero total momentum"],
];

export default function ValidationPage() {
  return (
    <div className="flex flex-col gap-12 pt-6">
      <section className="max-w-3xl">
        <Link href="/projects/nbody" className="text-sm text-accent hover:text-accent">← Gravitational N-body simulation</Link>
        <h1 className="mt-3 text-5xl leading-tight sm:text-6xl">Validation and corrections</h1>
        <p className="mt-4 text-lg text-fg-2">
          Everything that was corrected or added since the first version: what was wrong and what the same runs give
          now. The old results were recomputed with the inputs and methods of the first version, which is kept in git,
          and the numbers in the before/after tables are generated by the report script, not typed in.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2 text-xs">
          {(Object.keys(KIND_STYLE) as Kind[]).map((k) => (
            <li key={k} className={`rounded-full px-2.5 py-0.5 ${KIND_STYLE[k]}`}>
              {k}: {ITEMS.filter((i) => i.kind === k).length}
            </li>
          ))}
        </ul>
      </section>

      {ITEMS.map((item) => (
        <article key={item.title} className="flex flex-col gap-4 border-t border-line pt-8">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl">{item.title}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${KIND_STYLE[item.kind]}`}>{item.kind}</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-bad/20 bg-bad/5 p-4 text-sm text-fg-2">
              <p className="mb-1 font-medium text-bad">Before</p>
              {item.before}
            </div>
            <div className="rounded-xl border border-ok/20 bg-ok/5 p-4 text-sm text-fg-2">
              <p className="mb-1 font-medium text-ok">After</p>
              {item.after}
            </div>
          </div>
          {item.numbers && (
            <table className="w-full max-w-3xl text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 font-normal" />
                  <th className="py-1 font-normal">before</th>
                  <th className="py-1 font-normal">after</th>
                </tr>
              </thead>
              <tbody>
                {item.numbers.map(([label, before, after], i) => (
                  <tr key={i} className="border-t border-line/60">
                    <td className="py-1.5 pr-4 text-muted">{label}</td>
                    <td className="py-1.5 pr-4 font-mono text-bad/90">{before || "—"}</td>
                    <td className="py-1.5 font-mono text-ok/90">{after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {item.figure && item.figureName && <ReportFigure image={item.figure} name={item.figureName} alt={item.title} />}
          <div className={`max-w-3xl rounded-r-xl border-l-2 bg-surface px-5 py-4 ${KIND_EDGE[item.kind]}`}>
            <p className="eyebrow">Outcome</p>
            <p className="mt-1.5 font-serif text-xl leading-snug text-fg">{item.verdict.take}</p>
            <p className="mt-1.5 text-sm text-fg-2">{item.verdict.detail}</p>
          </div>
        </article>
      ))}

      <section className="flex flex-col gap-4 border-t border-line pt-8">
        <h2 className="text-3xl">Smaller fixes</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-1 pr-4 font-normal">item</th>
                <th className="py-1 pr-4 font-normal">before</th>
                <th className="py-1 font-normal">after</th>
              </tr>
            </thead>
            <tbody>
              {SMALLER.map(([item, before, after]) => (
                <tr key={item} className="border-t border-line/60 align-top">
                  <td className="py-1.5 pr-4 text-fg">{item}</td>
                  <td className="py-1.5 pr-4 text-muted">{before}</td>
                  <td className="py-1.5 text-fg-2">{after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
