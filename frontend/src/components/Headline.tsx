import type { Station } from "../api";

// The opening paragraph under the headline: the main numbers, stated plainly
export default function Headline({ stations }: { stations: Station[] }) {
  const total = stations.length;
  const full = stations.filter((s) => s.ada === 1).length;
  const partial = stations.filter((s) => s.ada === 2).length;
  const none = total - full - partial;
  const accessibleWithUptime = stations.filter((s) => s.ada !== 0 && s.elevator_uptime !== null);
  const below90 = accessibleWithUptime.filter((s) => (s.elevator_uptime ?? 1) < 0.9).length;

  return (
    <p className="dek">
      Only <strong>{full}</strong> of New York City's <strong>{total}</strong> subway stops have a step-free route
      to every platform. {partial} more reach some platforms. The other {none} have stairs only. This site maps every
      stop and tracks how often its elevators ran.
      {below90 > 0 && <> At {below90} accessible stops, they ran less than 90% of the time last year.</>}
    </p>
  );
}
