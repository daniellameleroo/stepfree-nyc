import { useEffect, useState } from "react";
import { GeoJSON } from "react-leaflet";
import type { FeatureCollection } from "geojson";
import { lineColor } from "../lines";

// Subway lines from the MTA's open data (frontend/public/subway-lines.geojson).
// If the file isn't there, the map simply shows stations without lines.
export default function SubwayLines() {
  const [lines, setLines] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    let ignore = false;
    fetch("/subway-lines.geojson")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!ignore && data?.features) setLines(data); })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  if (!lines) return null;
  return (
    <GeoJSON
      data={lines}
      interactive={false}
      style={(feature) => ({ color: lineColor(routeOf(feature?.properties)), weight: 3, opacity: 0.85 })}
    />
  );
}

// Finds the route letter or number in a feature's properties, whatever the column is called
function routeOf(props: Record<string, unknown> | null | undefined): string {
  if (!props) return "";
  for (const key of ["service", "route_id", "rt_symbol", "name", "line", "route"]) {
    const value = props[key];
    if (typeof value === "string" && value.trim()) return value.trim().split(/[\s-]/)[0];
  }
  return "";
}
