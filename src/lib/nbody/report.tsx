import report from "@/data/nbody-report.json";

/**
 * Numbers from the N-body report (outputs/report_numbers.json in the simulation repository, copied by
 * scripts/export_web.py --report-to). They are the values of the report's numbers.tex, never typed by hand.
 */
const NUMBERS: Record<string, string> = report;

/** One report number, e.g. <N k="galNewE" />; "$4.1\times10^{-5}$" is shown as 4.1·10⁻⁵. */
export function N({ k }: { k: string }) {
  const raw = NUMBERS[k];
  if (raw === undefined) throw new Error(`report number ${k} is missing; rerun export_web.py --report-to`);
  const sci = raw.match(/^\$(.*?)\\times10\^\{(-?\d+)\}\$$/);
  if (sci) {
    return <span className="whitespace-nowrap">{sci[1]}·10<sup>{sci[2].replace("-", "−")}</sup></span>;
  }
  return <>{raw.replace(/^-/, "−")}</>;
}
