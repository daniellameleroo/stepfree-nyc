import { percent } from "../api";
import { reliability } from "../reliability";

// An icon AND a word AND the number: meaning never depends on color alone
const ICONS = { reliable: "✓", "often-out": "!", unreliable: "✕" };

export default function ReliabilityBadge({ uptime, empty = "No elevators" }: { uptime: number | null; empty?: string }) {
  if (uptime === null) return <span className="muted">{empty}</span>;
  const r = reliability(uptime);
  return (
    <span className={`reliability reliability-${r.level}`}>
      <span className="reliability-icon" aria-hidden="true">{ICONS[r.level]}</span>
      <span className="reliability-label">{r.label}</span>
      <span className="reliability-value">{percent(uptime)}</span>
    </span>
  );
}