import { useMemo, useState } from "react";
import type { Station } from "../api";
import ReliabilityBadge from "./ReliabilityBadge";

interface Props {
  stations: Station[];
  selectedComplexId: number | null;
  onSelect: (station: Station) => void;
}

type SortKey = "name" | "uptime" | "escalator";
const BOROUGHS = ["All boroughs", "Bronx", "Brooklyn", "Manhattan", "Queens", "Staten Island"];
const ACCESS = [
  { value: "all", label: "Any accessibility" },
  { value: "1", label: "Fully accessible" },
  { value: "2", label: "Partially accessible" },
  { value: "0", label: "Not accessible" },
];

export default function StationList({ stations, selectedComplexId, onSelect }: Props) {
  const [query, setQuery] = useState("");
  const [borough, setBorough] = useState("All boroughs");
  const [access, setAccess] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("name");

  // Recalculate only when the stations or the filters change
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = stations.filter((s) => {
      return (
        (!q || s.name.toLowerCase().includes(q)) &&
        (borough === "All boroughs" || s.borough === borough) &&
        (access === "all" || String(s.ada) === access)
      );
      
    });
    return filtered.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "escalator") return (a.escalator_uptime ?? 2) - (b.escalator_uptime ?? 2);
      return (a.elevator_uptime ?? 2) - (b.elevator_uptime ?? 2); // stations without elevators go last
    });
  }, [stations, query, borough, access, sortBy]);

  return (
    <section className="station-list" aria-labelledby="list-heading">
      <h2 id="list-heading">Find a station</h2>

      <div className="filters">
        <div className="field">
          <label htmlFor="station-search">Station name</label>
          <input id="station-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. 161 St" />
        </div>
        <div className="field">
          <label htmlFor="borough-filter">Borough</label>
          <select id="borough-filter" value={borough} onChange={(e) => setBorough(e.target.value)}>
            {BOROUGHS.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="access-filter">Accessibility</label>
          <select id="access-filter" value={access} onChange={(e) => setAccess(e.target.value)}>
            {ACCESS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>
      </div>

      {/* Screen readers hear the result count whenever the filters change */}
      <p className="result-count" role="status" aria-live="polite">
        {visible.length} {visible.length === 1 ? "station" : "stations"}
      </p>
      <p className="legend-reliability">
        Uptime over the last 12 months: Reliable is 95% or more, Often out is 85–95%, Unreliable is under 85%.
      </p>
      <div className="table-scroll">
        <table>
          <caption className="visually-hidden">
            Subway stations with accessibility, elevator uptime and escalator uptime over the last 12 months
          </caption>
          <thead>
            <tr>
              <th scope="col" aria-sort={sortBy === "name" ? "ascending" : "none"}>
                <button type="button" className="sort-button" onClick={() => setSortBy("name")}>Station</button>
              </th>
              <th scope="col">Borough</th>
              <th scope="col">Lines</th>
              <th scope="col">Accessibility</th>
              <th scope="col" aria-sort={sortBy === "uptime" ? "ascending" : "none"}>
                <button type="button" className="sort-button" onClick={() => setSortBy("uptime")}>
                  Elevator uptime
                </button>
              </th>
              <th scope="col" aria-sort={sortBy === "escalator" ? "ascending" : "none"}>
                <button type="button" className="sort-button" onClick={() => setSortBy("escalator")}>
                  Escalator uptime
                </button>
              </th>
              <th scope="col"><span className="visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.stop_id} className={s.complex_id === selectedComplexId ? "is-selected" : undefined}>
                <th scope="row">{s.name}</th>
                <td>{s.borough}</td>
                <td>{s.routes}</td>
                <td>
                  <span className={`badge badge-${s.ada}`}>{s.ada_label}</span>
                  {s.ada_notes && <span className="note">{s.ada_notes}</span>}
                </td>
                <td><ReliabilityBadge uptime={s.elevator_uptime} /></td>
                <td><ReliabilityBadge uptime={s.escalator_uptime} empty="No escalators" /></td>
                <td>
                  <button type="button" className="small-button" onClick={() => onSelect(s)}
                    aria-label={`Show details for ${s.name}`}>
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}