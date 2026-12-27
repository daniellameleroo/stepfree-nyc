import type { Station } from "../api";
import DataTable from "./DataTable";
import { useTooltip } from "./Tooltip";

const TICKS = [0, 0.25, 0.5, 0.75, 1];

// A 100% stacked bar per borough, ranked by the share that is fully step-free.
// Every bar starts at the same baseline, so the dark segments compare by length.
export default function BoroughChart({ stations }: { stations: Station[] }) {
  const tooltip = useTooltip();
  const boroughs = [...new Set(stations.map((s) => s.borough))].map((borough) => {
    const stops = stations.filter((s) => s.borough === borough);
    const full = stops.filter((s) => s.ada === 1).length;
    const partial = stops.filter((s) => s.ada === 2).length;
    return { borough, total: stops.length, full, partial, none: stops.length - full - partial, share: full / stops.length };
  });
  boroughs.sort((a, b) => b.share - a.share);
  const top = boroughs[0], bottom = boroughs[boroughs.length - 1];
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <section className="story-section" aria-labelledby="borough-heading">
      <h2 id="borough-heading">
        {top.borough} has the most step-free stops. {bottom.borough} has the fewest.
      </h2>
      <p>
        {pct(top.share)} of {top.borough} stops are step-free to every platform. In {bottom.borough} it's{" "}
        {pct(bottom.share)}: {bottom.total - bottom.full} of its {bottom.total} stops have no full step-free route.
      </p>

      <figure className="stackbars has-tooltip" onMouseLeave={tooltip.hide}>
        <figcaption className="chart-title">Share of subway stops by accessibility, by borough</figcaption>
        <p className="legend" aria-hidden="true">
          <span><span className="swatch access-1" /> Fully accessible</span>
          <span><span className="swatch access-2" /> Partially accessible</span>
          <span><span className="swatch access-0" /> Not accessible</span>
        </p>
        <div className="stackbars-body" aria-hidden="true">
          {boroughs.map((b) => (
            <div key={b.borough} className="stackbars-row">
              <span className="stackbars-name">
                {b.borough}
                <span className="stackbars-count">{b.total} stops</span>
              </span>
              <span className="stackbars-track">
                {TICKS.slice(1, -1).map((t) => <span key={t} className="gridline" style={{ left: `${t * 100}%` }} />)}
                <span className="stackbars-bar">
                  {[
                    { n: b.full, cls: "access-1", label: "fully accessible" },
                    { n: b.partial, cls: "access-2", label: "partially accessible" },
                    { n: b.none, cls: "access-0", label: "not accessible" },
                  ].filter((seg) => seg.n > 0).map((seg) => (
                    <span
                      key={seg.cls}
                      className={`segment ${seg.cls}`}
                      style={{ flexGrow: seg.n }}
                      onMouseMove={(e) =>
                        tooltip.show(e, <><strong>{b.borough}</strong><br />{seg.n} {seg.label} ({pct(seg.n / b.total)})</>)
                      }
                    />
                  ))}
                </span>
              </span>
              <span className="stackbars-value">{pct(b.share)}</span>
            </div>
          ))}
          <div className="stackbars-row stackbars-axis">
            <span />
            <span className="stackbars-track">
              {TICKS.map((t) => <span key={t} className="tick" style={{ left: `${t * 100}%` }}>{pct(t)}</span>)}
            </span>
            <span />
          </div>
        </div>
        {tooltip.element}
      </figure>

      <DataTable
        caption="Subway stops by borough and accessibility"
        columns={["Borough", "Fully accessible", "Partially accessible", "Not accessible", "Share fully accessible"]}
        rows={boroughs.map((b) => [b.borough, b.full, b.partial, b.none, pct(b.share)])}
      />
    </section>
  );
}
