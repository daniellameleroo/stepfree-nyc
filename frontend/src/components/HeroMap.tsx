import type { Station } from "../api";

const W = 420, H = 520, PAD = 8;

// Every subway stop drawn at its real location, with no basemap: the subway lines appear on their own.
// Blue stops have a step-free route, gray ones only have stairs.
export default function HeroMap({ stations }: { stations: Station[] }) {
  const lats = stations.map((s) => s.latitude), lons = stations.map((s) => s.longitude);
  const [minLat, maxLat] = [Math.min(...lats), Math.max(...lats)];
  const [minLon, maxLon] = [Math.min(...lons), Math.max(...lons)];
  // One degree of longitude is shorter than one of latitude at NYC's latitude, so scale it down
  const kx = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const scale = Math.min((W - 2 * PAD) / ((maxLon - minLon) * kx), (H - 2 * PAD) / (maxLat - minLat));
  const x = (lon: number) => PAD + (lon - minLon) * kx * scale;
  const y = (lat: number) => PAD + (maxLat - lat) * scale;
  const full = stations.filter((s) => s.ada === 1).length;

  // Borough names, placed at the middle of each borough's stops
  const boroughs = [...new Set(stations.map((s) => s.borough))].map((b) => {
    const stops = stations.filter((s) => s.borough === b);
    const avg = (vals: number[]) => vals.reduce((a, v) => a + v, 0) / vals.length;
    return { name: b, cx: x(avg(stops.map((s) => s.longitude))), cy: y(avg(stops.map((s) => s.latitude))) };
  });
  // Nudge labels off the densest lines so they stay readable
  const OFFSET: Record<string, [number, number]> = {
    Manhattan: [-52, 2], Bronx: [34, -36], Queens: [44, -38], Brooklyn: [-78, 22], "Staten Island": [14, 30],
  };

  // Draw stairs-only stops first so the step-free ones sit on top
  const ordered = [...stations].sort((a, b) => (a.ada === 0 ? 0 : 1) - (b.ada === 0 ? 0 : 1));

  return (
    <figure className="hero-map">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Map of all ${stations.length} subway stops. The ${full} fully step-free stops are blue.`}
      >
        {ordered.map((s) => (
          <circle key={s.stop_id} cx={x(s.longitude)} cy={y(s.latitude)} r={s.ada === 0 ? 2.6 : 3.6}
            className={`hero-dot hero-dot-${s.ada}`} />
        ))}
        {boroughs.map((b) => {
          const [dx, dy] = OFFSET[b.name] ?? [0, 0];
          return (
            <text key={b.name} x={b.cx + dx} y={b.cy + dy} className="hero-label" aria-hidden="true">{b.name}</text>
          );
        })}
      </svg>
      <figcaption>
        <span><span className="unit unit-1" /> Step-free to every platform</span>
        <span><span className="unit unit-2" /> To some platforms</span>
        <span><span className="unit unit-0" /> Stairs only</span>
      </figcaption>
    </figure>
  );
}
