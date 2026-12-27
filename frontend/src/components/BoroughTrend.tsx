import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBoroughTrend, percent, type BoroughMonth } from "../api";
import DataTable from "./DataTable";
import { useWidth } from "../useWidth";

const CITY = "Systemwide"; // the MTA's name for the citywide average

type Averages = Record<string, Record<number, number>>;

// Monthly numbers are noisy, so we show one average per borough per year.
// Returns { "Bronx": { 2018: 0.93, 2019: 0.94, ... }, ... }
function yearlyAverages(rows: BoroughMonth[]): Averages {
  const sums: Record<string, Record<number, { total: number; count: number }>> = {};
  for (const r of rows) {
    const year = Number(r.month.slice(0, 4));
    const byYear = (sums[r.borough] ??= {});
    const cell = (byYear[year] ??= { total: 0, count: 0 });
    cell.total += r.availability;
    cell.count += 1;
  }
  const result: Averages = {};
  for (const [borough, byYear] of Object.entries(sums)) {
    result[borough] = {};
    for (const [year, { total, count }] of Object.entries(byYear)) result[borough][Number(year)] = total / count;
  }
  return result;
}

const displayName = (b: string) => (b === CITY ? "Citywide average" : b);

// One line chart, the way newsrooms draw comparisons (emphasis): the borough the story is about in blue,
// the citywide average as a dashed reference line, the other boroughs in gray for context.
export default function BoroughTrend() {
  const trend = useQuery({ queryKey: ["borough-trend"], queryFn: getBoroughTrend });
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const [chartRef, width] = useWidth<HTMLElement>(720);

  if (trend.isPending) return <p role="status">Loading borough trend…</p>;
  if (trend.isError) return <p role="alert">Could not load the borough trend. {trend.error.message}</p>;

  const averages = yearlyAverages(trend.data);
  const all = Object.keys(averages).sort();
  const boroughs = all.filter((b) => b !== CITY);
  const years = [...new Set(trend.data.map((r) => Number(r.month.slice(0, 4))))].sort();
  const values = all.flatMap((b) => Object.values(averages[b]));
  const low = Math.floor(Math.min(...values) * 50) / 50; // round down to the nearest 2%
  const ticks = Array.from({ length: Math.round((1 - low) / 0.02) + 1 }, (_, i) => low + i * 0.02);

  const first = years[0], latest = years[years.length - 1];
  const ranked = [...boroughs].sort((a, b) => averages[a][latest] - averages[b][latest]);
  const gains = [...boroughs].sort(
    (a, b) => (averages[a][latest] - averages[a][first]) - (averages[b][latest] - averages[b][first]),
  );
  const allUp = boroughs.every((b) => averages[b][latest] > averages[b][first]);
  const focus = gains[0]; // the borough the heading is about
  const name = (b: string) => (b === "Bronx" ? "the Bronx" : b);

  // The chart is drawn at its real width, so text stays the same size on a phone
  const W = width, narrow = W < 560;
  const H = narrow ? 300 : 340;
  const PAD = { top: 16, right: narrow ? 126 : 150, bottom: 30, left: 40 };
  const shortName = (b: string) => (narrow && b === CITY ? "Citywide" : displayName(b));
  const yearLabels = narrow ? years.filter((yr, i) => i % 2 === 0 || yr === latest) : years;
  const x = (yr: number) => PAD.left + ((yr - first) / Math.max(latest - first, 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((1 - v) / (1 - low)) * (H - PAD.top - PAD.bottom);
  const path = (b: string) =>
    years.filter((yr) => averages[b][yr] !== undefined)
      .map((yr, i) => `${i === 0 ? "M" : "L"}${x(yr).toFixed(1)},${y(averages[b][yr]).toFixed(1)}`).join(" ");

  // End labels: sorted by height and spaced at least 16px apart; a short leader line connects any label we moved
  const labelY: Record<string, number> = {};
  let previous = -Infinity;
  for (const b of [...all].sort((a, c) => y(averages[a][latest]) - y(averages[c][latest]))) {
    labelY[b] = Math.max(y(averages[b][latest]), previous + 16);
    previous = labelY[b];
  }
  const drawOrder = [...boroughs.filter((b) => b !== focus), CITY, focus].filter((b) => averages[b]);

  function onMove(event: React.MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * (W - PAD.left - PAD.right) + PAD.left;
    const nearest = years.reduce((a, yr) => (Math.abs(x(yr) - px) < Math.abs(x(a) - px) ? yr : a), first);
    setHoverYear(nearest);
  }

  return (
    <section className="story-section trend-chart" aria-labelledby="trend-heading">
      <h2 id="trend-heading">
        {allUp
          ? `Every borough is more reliable than in ${first}. ${focus === "Bronx" ? "The Bronx" : focus} improved the least.`
          : `How often step-free routes worked in each borough since ${first}`}
      </h2>
      <p>
        Of the platforms that have a step-free route, this is how often that route was working, averaged per year.
        In {latest}, {name(ranked[0])} was lowest at {percent(averages[ranked[0]][latest])} and{" "}
        {name(ranked[ranked.length - 1])} was highest at {percent(averages[ranked[ranked.length - 1]][latest])}.
      </p>

      <figure className="linechart" ref={chartRef}>
        <figcaption className="chart-title">Step-free platform availability by borough, yearly average</figcaption>
        <svg viewBox={`0 0 ${W} ${H}`} className="line-chart" aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className={t === low ? "baseline" : "grid"} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="axis">{Math.round(t * 100)}%</text>
            </g>
          ))}
          {yearLabels.map((yr) => (
            <text key={yr} x={x(yr)} y={H - 8} textAnchor="middle" className="axis">{yr}</text>
          ))}

          {hoverYear !== null && (
            <line x1={x(hoverYear)} x2={x(hoverYear)} y1={PAD.top} y2={H - PAD.bottom} className="crosshair" />
          )}

          {drawOrder.map((b) => (
            <path key={b} d={path(b)} className={b === focus ? "series-focus" : b === CITY ? "series-city" : "series-context"} />
          ))}
          <circle cx={x(latest)} cy={y(averages[focus][latest])} r={4.5} className="end-dot" />
          {hoverYear !== null && drawOrder.map((b) => averages[b][hoverYear] !== undefined && (
            <circle key={b} cx={x(hoverYear)} cy={y(averages[b][hoverYear])} r={3.5}
              className={b === focus ? "hover-dot-focus" : "hover-dot"} />
          ))}

          {all.map((b) => {
            const lineY = y(averages[b][latest]);
            const moved = Math.abs(labelY[b] - lineY) > 2;
            return (
              <g key={b} className={b === focus ? "label-focus" : "label-context"}>
                {moved && <line x1={x(latest) + 3} x2={x(latest) + 10} y1={lineY} y2={labelY[b] - 4} className="leader" />}
                <text x={x(latest) + 12} y={labelY[b]} dy="0.35em" className="end-label">
                  {shortName(b)} <tspan className="end-value">{percent(averages[b][latest])}</tspan>
                </text>
              </g>
            );
          })}

          <rect x={PAD.left} y={PAD.top} width={W - PAD.left - PAD.right} height={H - PAD.top - PAD.bottom}
            fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHoverYear(null)} />
        </svg>
        {hoverYear !== null && (
          <div className="linechart-readout" aria-hidden="true">
            <strong>{hoverYear}</strong>
            {[focus, CITY, ...boroughs.filter((b) => b !== focus)].filter((b) => averages[b]?.[hoverYear] !== undefined).map((b) => (
              <span key={b}>{displayName(b)}: {percent(averages[b][hoverYear])}</span>
            ))}
          </div>
        )}
      </figure>

      <p className="note">
        Platforms with no step-free route are not counted. Staten Island is not in this MTA dataset. {latest} covers
        January to September only. The scale starts at {Math.round(low * 100)}% so the differences are visible.
      </p>

      <DataTable
        caption="Yearly average step-free platform availability by borough"
        columns={["Year", ...all.map(displayName)]}
        rows={years.map((yr) => [
          String(yr),
          ...all.map((b) => (averages[b][yr] === undefined ? "—" : percent(averages[b][yr]))),
        ])}
      />
    </section>
  );
}
