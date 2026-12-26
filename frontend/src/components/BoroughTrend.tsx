import { useQuery } from "@tanstack/react-query";
import { getBoroughTrend, percent, type BoroughMonth } from "../api";
import DataTable from "./DataTable";

const CITY = "Systemwide"; // the MTA's name for the citywide average
const W = 320, H = 170, PAD = { top: 10, right: 12, bottom: 24, left: 36 };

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

interface PanelProps {
  borough: string;
  averages: Averages;
  years: number[];
  low: number;
}

// One small chart per borough: the borough in black, the citywide average in gray behind it.
// Every panel uses the same scale, so you can compare them side by side.
function BoroughPanel({ borough, averages, years, low }: PanelProps) {
  const x = (yr: number) => PAD.left + ((yr - years[0]) / Math.max(years.length - 1, 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + ((1 - v) / (1 - low)) * (H - PAD.top - PAD.bottom);
  const line = (b: string) =>
    years.filter((yr) => averages[b]?.[yr] !== undefined)
      .map((yr, i) => `${i === 0 ? "M" : "L"}${x(yr)},${y(averages[b][yr])}`).join(" ");

  const first = years[0], latest = years[years.length - 1];
  const now = averages[borough][latest];
  const city = averages[CITY]?.[latest];
  const change = (now - averages[borough][first]) * 100;

  return (
    <li className="trend-panel">
      <h3 className="trend-name">{borough}</h3>
      <p className="trend-now">
        <span className="trend-big">{percent(now)}</span>
        <span className="muted">
          in {latest}
          {city !== undefined && (now >= city ? ", above the city average" : ", below the city average")}
          {" · "}
          {change >= 0 ? "up" : "down"} {Math.abs(change).toFixed(1)} points since {first}
        </span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="line-chart" aria-hidden="true">
        {[low, 1].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" className="axis">{Math.round(v * 100)}%</text>
          </g>
        ))}
        {[first, latest].map((yr) => (
          <text key={yr} x={x(yr)} y={H - 6} textAnchor={yr === first ? "start" : "end"} className="axis">{yr}</text>
        ))}
        {averages[CITY] && <path d={line(CITY)} className="trend-city" />}
        <path d={line(borough)} className="trend-line" />
        <circle cx={x(latest)} cy={y(now)} r={5} className="dot" />
      </svg>
    </li>
  );
}

export default function BoroughTrend() {
  const trend = useQuery({ queryKey: ["borough-trend"], queryFn: getBoroughTrend });

  if (trend.isPending) return <p role="status">Loading borough trend…</p>;
  if (trend.isError) return <p role="alert">Could not load the borough trend. {trend.error.message}</p>;

  const averages = yearlyAverages(trend.data);
  const all = Object.keys(averages).sort();
  const boroughs = all.filter((b) => b !== CITY);
  const years = [...new Set(trend.data.map((r) => Number(r.month.slice(0, 4))))].sort();
  const values = all.flatMap((b) => Object.values(averages[b]));
  const low = Math.floor(Math.min(...values) * 20) / 20; // round down to the nearest 5%

  const latest = years[years.length - 1];
  const ranked = [...boroughs].sort((a, b) => averages[a][latest] - averages[b][latest]);

  return (
    <figure className="chart trend-chart">
      <h2>How often step-free routes worked, by borough</h2>
      <figcaption className="chart-summary">
        Of the platforms that have a step-free route, how often that route was working, averaged per year. In{" "}
        {latest}, {ranked[0]} was lowest at {percent(averages[ranked[0]][latest])} and {ranked[ranked.length - 1]} was
        highest at {percent(averages[ranked[ranked.length - 1]][latest])}.
      </figcaption>
      <p className="trend-key" aria-hidden="true">
        <span className="key-borough" /> Borough <span className="key-city" /> Citywide average
      </p>

      <ul className="trend-grid">
        {boroughs.map((b) => (
          <BoroughPanel key={b} borough={b} averages={averages} years={years} low={low} />
        ))}
      </ul>

      <p className="note">
        Platforms with no step-free route are not counted. Staten Island is not in this MTA dataset. {latest} covers
        January to September only. Charts start at {Math.round(low * 100)}% so the differences are visible.
      </p>

      <DataTable
        caption="Yearly average step-free platform availability by borough"
        columns={["Year", ...all.map(displayName)]}
        rows={years.map((yr) => [
          String(yr),
          ...all.map((b) => (averages[b][yr] === undefined ? "—" : percent(averages[b][yr]))),
        ])}
      />
    </figure>
  );
}