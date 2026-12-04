/** Titled blocks of text for the "how it works / limits / full project" part of a project page. */
export default function Explainer({ blocks }: { blocks: { title: string; body: React.ReactNode }[] }) {
  return (
    <section className="grid gap-5 md:grid-cols-3">
      {blocks.map((b) => (
        <div key={b.title} className="lift rounded-xl border border-line bg-surface/40 p-5 hover:border-accent/40">
          <h2 className="text-xl">{b.title}</h2>
          <div className="mt-2 space-y-2 text-sm text-muted">{b.body}</div>
        </div>
      ))}
    </section>
  );
}
