import { useQuery } from "@tanstack/react-query";
import { getLeastReliable, percent } from "../api";
import ReliabilityBadge from "./ReliabilityBadge";

const monthName = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "numeric" });

// Horizontal bars: the 10 station complexes whose elevators worked the least
export default function LeastReliable() {
  const { data, isPending, isError } = useQuery({ queryKey: ["least-reliable"], queryFn: () => getLeastReliable(10) });
  if (isPending) return <p role="status">Loading rankings…</p>;
  if (isError) return <p role="alert">Could not load rankings.</p>;

  const worst = data.stations[0];
  return (
    <figure className="chart">
      <h2>Least reliable elevators</h2>
      <figcaption className="chart-summary">
        From {monthName(data.period_start)} to {monthName(data.period_end)}, elevators at {worst.name} worked only{" "}
        {percent(worst.elevator_uptime)} of the time.
      </figcaption>
      {/* An ordered list: the order IS the ranking, and every value is written out as text */}
      <ol className="bar-chart">
        {data.stations.map((s) => (
          <li key={s.complex_id}>
            <span className="bar-label">{s.name} <span className="muted">({s.borough})</span></span>
            <span className="bar-track" aria-hidden="true">
              <span className="bar-fill" style={{ width: `${s.elevator_uptime * 100}%` }} />
            </span>
            <span className="bar-value">
              <ReliabilityBadge uptime={s.elevator_uptime} />
              <span className="muted">{s.unscheduled_outages} unplanned outages</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}