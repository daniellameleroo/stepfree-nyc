import { useQuery } from "@tanstack/react-query";
import { getLeastReliable, percent } from "../api";
import DataTable from "./DataTable";
import { useTooltip } from "./Tooltip";

const AXIS_MIN = 0.5; // the scale starts at 50% so the gaps between stations are readable
const TICKS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
const RELIABLE = 0.95;
const x = (v: number) => `${((Math.max(v, AXIS_MIN) - AXIS_MIN) / (1 - AXIS_MIN)) * 100}%`;
const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" });

// A dot plot (Cleveland & McGill): position on a shared axis is the most accurate way to compare values
export default function LeastReliable() {
  const tooltip = useTooltip();
  const { data, isPending, isError } = useQuery({ queryKey: ["least-reliable"], queryFn: () => getLeastReliable(10) });

  if (isPending) return <p role="status">Loading elevator rankings…</p>;
  if (isError || !data) return <p role="alert">Could not load the elevator rankings.</p>;

  const worst = data.stations[0];
  const daysOut = Math.round((1 - worst.elevator_uptime) * 30);
  const period = `${monthYear(data.period_start)} to ${monthYear(data.period_end)}`;

  return (
    <section className="story-section" aria-labelledby="reliable-heading">
      <h2 id="reliable-heading">
        {worst.name}'s elevators were out {Math.round((1 - worst.elevator_uptime) * 100)}% of the last year
      </h2>
      <p>
        That's about {daysOut} days a month without a working elevator. A station counts as reliable at 95% uptime or
        more{data.stations.every((s) => s.elevator_uptime < 0.95) ? `, and none of these ${data.stations.length} reach it` : ""}.
      </p>

      <figure className="dotplot has-tooltip" onMouseLeave={tooltip.hide}>
        <figcaption className="chart-title">
          The 10 station complexes whose elevators worked the least, {period}
        </figcaption>
        <div className="dotplot-body" aria-hidden="true">
          <div className="dotplot-row dotplot-head">
            <span />
            <span className="dotplot-track">
              <span className="reference-label" style={{ left: x(RELIABLE) }}>Reliable: 95% or more</span>
            </span>
            <span />
          </div>
          {data.stations.map((s) => (
            <div key={s.complex_id} className="dotplot-row">
              <span className="dotplot-name">{s.name}</span>
              <span className="dotplot-track">
                <span className="reference" style={{ left: x(RELIABLE) }} />
                <span className="dotplot-stem" style={{ left: x(s.elevator_uptime) }} />
                <span
                  className="dotplot-dot"
                  style={{ left: x(s.elevator_uptime) }}
                  onMouseMove={(e) =>
                    tooltip.show(e, (
                      <>
                        <strong>{s.name}</strong>
                        <br />
                        {percent(s.elevator_uptime)} uptime, {s.unscheduled_outages} unplanned outages,{" "}
                        {s.entrapments} entrapments
                      </>
                    ))
                  }
                />
              </span>
              <span className="dotplot-value">{percent(s.elevator_uptime)}</span>
            </div>
          ))}
          <div className="dotplot-row dotplot-axis">
            <span />
            <span className="dotplot-track">
              {TICKS.map((t) => (
                <span key={t} className={`tick${[0.6, 0.8, 1].includes(t) ? "" : " tick-minor"}`} style={{ left: x(t) }}>{Math.round(t * 100)}%</span>
              ))}
            </span>
            <span />
          </div>
        </div>
        {tooltip.element}
      </figure>

      <DataTable
        caption={`Station complexes with the least reliable elevators, ${period}`}
        columns={["Station complex", "Borough", "Elevator uptime", "Unplanned outages", "Entrapments", "Elevators"]}
        rows={data.stations.map((s) => [
          s.name, s.borough, percent(s.elevator_uptime), s.unscheduled_outages, s.entrapments, s.elevators,
        ])}
      />
    </section>
  );
}
