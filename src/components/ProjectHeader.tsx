import { PROJECTS } from "@/lib/projects";

export default function ProjectHeader({ slug, lead }: { slug: string; lead: string }) {
  const index = PROJECTS.findIndex((p) => p.slug === slug);
  const project = PROJECTS[index];
  return (
    <section className="max-w-3xl">
      <p className="eyebrow">Project {index + 1} of {PROJECTS.length}</p>
      <h1 className="mt-3 text-5xl leading-tight sm:text-6xl">{project.title}</h1>
      <p className="mt-4 text-lg text-fg-2">{lead}</p>
      {project.status === "demo" && (
        <p className="mt-4 rounded-lg border border-warn/30 bg-warn/5 px-4 py-3 text-sm text-warn/90">
          Interactive demo of the method, written for this site. The full Python project is being reworked;
          its results will appear here once they are checked.
        </p>
      )}
    </section>
  );
}
