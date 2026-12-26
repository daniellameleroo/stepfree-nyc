// Turns an uptime number into plain language, so people don't have to guess if 88% is good.
export type Level = "reliable" | "often-out" | "unreliable";

export interface Reliability {
  level: Level;
  label: string;
}

export function reliability(uptime: number): Reliability {
    if (uptime >= 0.95) return { level: "reliable", label: "Reliable" };
    if (uptime >= 0.85) return { level: "often-out", label: "Often out"};
  return { level: "unreliable", label: "Unreliable" };
}