export type Project = {
  slug: string;
  title: string;
  short: string;
  tags: string[];
  /** "project": renewed code with checked results; "demo": browser demo of the method, project being reworked */
  status: "project" | "demo";
};

export const PROJECTS: Project[] = [
  {
    slug: "nbody",
    title: "Gravitational N-body simulation",
    short: "Symplectic integrators, Barnes-Hut and P3M for large N, real solar-system data, and a study of whether the solar system is stable.",
    tags: ["Python", "Numba", "Barnes-Hut", "Wisdom-Holman", "three.js"],
    status: "project",
  },
  {
    slug: "turing",
    title: "Turing patterns",
    short: "Two chemicals that react and diffuse at different speeds organise themselves into spots, stripes and mazes.",
    tags: ["reaction-diffusion", "Gray-Scott", "finite differences"],
    status: "demo",
  },
  {
    slug: "fluid",
    title: "Incompressible Navier-Stokes",
    short: "A 2D fluid with semi-Lagrangian advection and a pressure projection; stir it, or heat it from below to get convection cells.",
    tags: ["CFD", "projection method", "Rayleigh-Bénard"],
    status: "demo",
  },
  {
    slug: "md",
    title: "Molecular dynamics",
    short: "Particles with Lennard-Jones forces in a periodic box: change the temperature and watch a crystal melt and evaporate.",
    tags: ["Lennard-Jones", "velocity Verlet", "periodic boundaries"],
    status: "demo",
  },
];
