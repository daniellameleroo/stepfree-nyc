import { useQuery } from "@tanstack/react-query";
import { getBoroughSummary, percent } from "../api";
import DataTable from "./DataTable";

// Stacked bars: how many stops in each borough are fully, partially, or not accessible
export default function BoroughChart() {
  const { data, isPending, isError } = useQuery({ queryKey: ["boroughs"], queryFn: getBoroughSummary });
  if (isPending) return <p role="status">Loading boroughs…</p>;
  if (isError) return <p role="alert">Could not load borough data.</p>;

  const sorted = [...data].sort((a, b) => a.percent_fully_accessible - b.percent_fully_accessible);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  return (
    <figure className="chart">
      <h2>Accessible stops by borough</h2>
      <figcaption className="chart-summary">
        {highest.borough} has the highest share of fully accessible stops ({percent(highest.percent_fully_accessible)});{" "}
        {lowest.borough} has the lowest ({percent(lowest.percent_fully_accessible)}).
      </figcaption>
      <ul className="stack-chart">
        {sorted.map((b) => (
          <li key={b.borough}>
            <span className="stack-label">{b.borough}</span>
            <span className="stack-bar" aria-hidden="true">
              <span className="seg seg-full" style={{ width: `${(b.fully_accessible / b.total) * 100}%` }} />
              <span className="seg seg-partial" style={{ width: `${(b.partially_accessible / b.total) * 100}%` }} />
            </span>
            <span className="stack-value">
              {percent(b.percent_fully_accessible)} <span className="muted">of {b.total}</span>
            </span>
          </li>
        ))}
      </ul>
      <DataTable
        caption="Stops by borough and accessibility"
        columns={["Borough", "Fully accessible", "Partially", "Not accessible", "Total", "% fully accessible"]}
        rows={data.map((b) => [b.borough, b.fully_accessible, b.partially_accessible, b.not_accessible, b.total,
          percent(b.percent_fully_accessible)])}
      />
    </figure>
  );
}