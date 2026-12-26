import type { Station } from "../api";

// The big numbers at the top: the story of the data in three facts
export default function Headline({ stations }: { stations: Station[] }) {
  const total = stations.length;
  const full = stations.filter((s) => s.ada === 1).length;
  const accessibleWithUptime = stations.filter((s) => s.ada !== 0 && s.elevator_uptime !== null);
  const below90 = accessibleWithUptime.filter((s) => (s.elevator_uptime ?? 1) < 0.9).length;

  return (
    <section className="headline" aria-label="Key numbers">
      <ul>
        <li>
          <span className="big">{total}</span>
          <span>subway stops</span>
        </li>
        <li>
          <span className="big">{Math.round((full / total) * 100)}%</span>
          <span>are fully step-free</span>
        </li>
        <li>
          <span className="big">{below90}</span>
          <span>accessible stops had elevators working less than 90% of the last year</span>
        </li>
      </ul>
    </section>
  );
}