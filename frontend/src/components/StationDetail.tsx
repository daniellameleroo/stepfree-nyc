import { useQuery } from "@tanstack/react-query";
import { getStationHistory, percent, type MonthPoint, type Station } from "../api";
import DataTable from "./DataTable";
import { useWidth } from "../useWidth";
import { useEffect, useRef, useState } from "react";
import ReliabilityBadge from "./ReliabilityBadge";
import LineBullets from "./LineBullets";

const PAD = { top: 12, right: 12, bottom: 28, left: 44 };
const shortMonth = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "2-digit" });

// A simple hand-built SVG line chart of monthly elevator uptime
function UptimeLine({ points }: { points: MonthPoint[] }) {
  // Drawn at its real width, so the labels stay readable on a phone
  const [ref, W] = useWidth<HTMLDivElement>(640);
  const narrow = W < 520;
  const H = narrow ? 200 : 220;
  const x = (i: number) => PAD.left + (i / Math.max(points.length - 1, 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - v) * (H - PAD.top - PAD.bottom);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.elevator_uptime)}`).join(" ");
  const labelEvery = Math.ceil(points.length / (narrow ? 4 : 6));

  return (
    <div ref={ref}>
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
    </div>
  );
}

interface Props {
  station: Station;
  complexStops: Station[];
  onClose: () => void;
}

export default function StationDetail({ station, complexStops, onClose }: Props) {
  const stepFreeStops = complexStops.filter((s) => s.ada !== 0);
  const history = useQuery({
    queryKey: ["history", station.complex_id],
    queryFn: () => getStationHistory(station.complex_id),
    retry: false, // stations with no elevators have no history
  });
// Move keyboard and screen-reader focus to this panel when a station is chosen,
  // so users land on the details instead of staying lost in the list
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.focus();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, []);

  const [copied, setCopied] = useState(false);
  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  }

  const recent = history.data?.slice(-24) ?? []; // last 2 years
  const worst = recent.length ? recent.reduce((a, b) => (b.elevator_uptime < a.elevator_uptime ? b : a)) : null;

  return (
    <section
      ref={panel}
      className="detail"
      aria-labelledby="detail-heading"
      tabIndex={-1}
      id="station-detail"
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }} // Escape closes the panel
    >
      <div className="detail-top">
        <h2 id="detail-heading">{station.name}</h2>
<span className="detail-actions">
          <button type="button" className="small-button" onClick={copyLink}>
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button type="button" className="small-button close-button" onClick={onClose} aria-label={`Close ${station.name}`}>
            <span aria-hidden="true">×</span> Close
          </button>
        </span>
      </div>
      <p className="visually-hidden" role="status">{copied ? "Link to this station copied" : ""}</p>
      <p>
        <span className="visually-hidden">Lines </span><LineBullets routes={station.routes} /> {station.borough}.{" "}
        <span className={`badge badge-${station.ada}`}>{station.ada_label}</span>
      </p>
      {station.ada_notes && <p className="note">{station.ada_notes}</p>}
        {station.ada === 0 && station.elevator_uptime !== null && (
        <p className="callout">
          {stepFreeStops.length > 0
            ? `These platforms are not step-free. The elevators counted here serve other parts of the same station complex: ${stepFreeStops.map((s) => `${s.name} (${s.routes})`).join(", ")}.`
            : "This station has elevators, but the MTA does not list it as accessible. The elevators may not reach every platform."}
        </p>
      )}
            {station.elevator_uptime !== null && (
        <p className="detail-reliability">
          {complexStops.length > 0 ? "Elevators in this station complex, last 12 months:" : "Elevators, last 12 months:"}{" "}
          <ReliabilityBadge uptime={station.elevator_uptime} />
        </p>
      )}
            {station.escalator_uptime !== null && (
        <>
          <p className="detail-reliability">
            Escalators in this station complex, last 12 months:{" "}
            <ReliabilityBadge uptime={station.escalator_uptime} />
          </p>
          <p className="note">Escalators help with strollers, canes and long stairs, but they are not a step-free route.</p>
        </>
      )}
      {station.ada !== 0 && station.elevator_uptime !== null && station.elevator_uptime < 0.95 && (
        <p className="callout">
          The MTA lists this station as accessible, but its elevators were out{" "}
          {percent(1 - station.elevator_uptime)} of the time, about{" "}
          {Math.round((1 - station.elevator_uptime) * 30)} days a month. Check before you go.
        </p>
      )}
      {history.isPending && <p role="status">Loading elevator history…</p>}
      {history.isError && <p>This station has no elevator data.</p>}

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