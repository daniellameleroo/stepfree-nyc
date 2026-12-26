import { useQuery } from "@tanstack/react-query";
import { getStationHistory, percent, type MonthPoint, type Station } from "../api";
import DataTable from "./DataTable";

const W = 640, H = 220, PAD = { top: 12, right: 12, bottom: 28, left: 44 };
const shortMonth = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" });

// A simple hand-built SVG line chart of monthly elevator uptime
function UptimeLine({ points }: { points: MonthPoint[] }) {
  const x = (i: number) => PAD.left + (i / Math.max(points.length - 1, 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v) * (H - PAD.top - PAD.bottom);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.elevator_uptime)}`).join(" ");
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="line-chart" aria-hidden="true">
      {[0, 0.5, 1].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="grid" />
          <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="axis">{v * 100}%</text>
        </g>
      ))}
      <path d={path} className="line" />
      {points.map((p, i) => <circle key={p.month} cx={x(i)} cy={y(p.elevator_uptime)} r={3} className="dot" />)}
      {points.map((p, i) => i % labelEvery === 0 && (
        <text key={p.month} x={x(i)} y={H - 8} textAnchor="middle" className="axis">{shortMonth(p.month)}</text>
      ))}
    </svg>
  );
}

export default function StationDetail({ station }: { station: Station }) {
  const history = useQuery({
    queryKey: ["history", station.complex_id],
    queryFn: () => getStationHistory(station.complex_id),
    enabled: station.ada !== 0, // stations with no elevators have no history
  });
  const recent = history.data?.slice(-24) ?? []; // last 2 years
  const worst = recent.length ? recent.reduce((a, b) => (b.elevator_uptime < a.elevator_uptime ? b : a)) : null;

  return (
    <section className="detail" aria-labelledby="detail-heading" tabIndex={-1} id="station-detail">
      <h2 id="detail-heading">{station.name}</h2>
      <p>
        <span className={`badge badge-${station.ada}`}>{station.ada_label}</span>{" "}
        {station.borough}, lines {station.routes}
      </p>
      {station.ada_notes && <p className="note">{station.ada_notes}</p>}

      {station.ada === 0 && <p>This station has no step-free route, so there is no elevator data.</p>}
      {history.isPending && station.ada !== 0 && <p role="status">Loading elevator history…</p>}
      {history.isError && <p role="alert">No elevator history for this station.</p>}

      {recent.length > 0 && worst && (
        <figure className="chart">
          <h3>Elevator uptime, last {recent.length} months</h3>
          <figcaption className="chart-summary">
            {station.elevator_uptime !== null && <>Over the last 12 months, elevators worked {percent(station.elevator_uptime)} of the time. </>}
            The worst month was {shortMonth(worst.month)} at {percent(worst.elevator_uptime)}.
          </figcaption>
          <UptimeLine points={recent} />
          <DataTable
            caption={`Monthly elevator uptime at ${station.name}`}
            columns={["Month", "Uptime", "Unplanned outages", "Entrapments"]}
            rows={recent.map((p) => [shortMonth(p.month), percent(p.elevator_uptime), p.unscheduled_outages, p.entrapments])}
          />
        </figure>
      )}
    </section>
  );
}