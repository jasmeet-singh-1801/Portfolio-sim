import Image, { type StaticImageData } from "next/image";

import { LIGHT_FIGURES } from "@/lib/nbody/figures";

/**
 * A figure of the N-body report: the dark version (make_figures.py with MAKE_FIGURES_DARK=1) in the dark
 * theme, the report's own white figure in the light theme. CSS picks one, so the page needs no script.
 */
export default function ReportFigure({ image, name, alt }: { image: StaticImageData; name: string; alt: string }) {
  const sizes = "(min-width: 1152px) 1104px, 100vw";
  return (
    <div className="rounded-xl border border-line bg-space p-2 light:bg-white">
      <Image src={image} alt={alt} className="w-full rounded-lg light:hidden" sizes={sizes} />
      <Image src={LIGHT_FIGURES[name]} alt={alt} className="hidden w-full rounded-lg light:block" sizes={sizes} />
    </div>
  );
}
