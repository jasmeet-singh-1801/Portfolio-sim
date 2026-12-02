# Portfolio-sim

My portfolio site: simulations of physical systems, each one running in the browser. Built with Next.js,
TypeScript, Tailwind and three.js, with a dark and a light theme.

| Page | What it shows |
| --- | --- |
| `/projects/nbody` | Gravitational N-body simulation: runs computed in Python and replayed in 3D, a live sandbox that compares integrators, the report's figures and the solar system stability study |
| `/projects/nbody/validation` | How the N-body results are checked against exact solutions and known physics |
| `/projects/turing` | Turing patterns (reaction-diffusion), computed in the browser |
| `/projects/fluid` | Incompressible Navier-Stokes, computed in the browser |
| `/projects/md` | Molecular dynamics, computed in the browser |

## Development

Needs Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run build && npm start
```

## Data from the simulation repositories

The N-body page uses results from
[N-Body_Gravitational_Body_Simulation](https://github.com/jasmeet-singh-1801/N-Body_Gravitational_Body_Simulation).
These files are generated there and are not edited by hand:

```bash
cd ../nbody-simulation
python scripts/export_web.py --out ../portfolio-site/public/data/nbody   # runs
python scripts/export_web.py --report-to ../portfolio-site --only none   # report numbers and figures
```

| Path | Content |
| --- | --- |
| `public/data/nbody/manifest.json` | runs: names, masses, time per frame, energy error |
| `public/data/nbody/<run>.bin` | positions as little-endian int16, frame by frame, scaled by the run's `extent` / 32767 |
| `src/data/nbody-report.json` | numbers from the report (`<N k="..." />` shows one), the same values as its `numbers.tex` |
| `src/assets/nbody/report/{light,dark}/` | report figures, one version per theme |

When the data changes, name the simulation commit in the site commit, e.g.
`Update nbody data from nbody-simulation 3f2a1c0`.

## Themes

The theme is the `data-theme` attribute on `<html>`, set before the first paint from `localStorage` or the
system setting. Colours are CSS variables in `src/app/globals.css`; `light:` is a Tailwind variant for the
light theme. Canvas simulations read the theme every frame (`isLight()` in `src/lib/theme.ts`), and report
figures are stored twice and switched with CSS, so nothing is redrawn when the theme changes.

## Structure

```
src/app/                    pages
src/components/site/        header, footer, theme switch
src/components/nbody/       replay viewer (three.js), sandbox, report figures
src/components/{turing,fluid,md}/
src/lib/                    simulation code that runs in the browser, project list, theme
public/thumbs/              project card images (light/ for the light theme)
```

A new project needs an entry in `src/lib/projects.ts`, a page in `src/app/projects/<slug>/` and two
thumbnails in `public/thumbs/`.
