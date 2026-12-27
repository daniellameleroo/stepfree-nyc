import { LINE_COLORS } from "../lines";

// Subway line bullets in the MTA's line colors (see lines.ts)
export default function LineBullets({ routes }: { routes: string }) {
  const lines = routes.split(/\s+/).filter(Boolean);
  if (lines.length === 0) return null;
  return (
    <span className="bullets">
      {lines.map((line) => {
        const base = line.replace(/X$/, ""); // express variants like 6X use the local color
        const color = LINE_COLORS[base] ?? { bg: "#5a6270", fg: "#ffffff" };
        return (
          <span
            key={line}
            className={`bullet${line.length > 1 ? " bullet-wide" : ""}`}
            style={{ background: color.bg, color: color.fg }}
          >
            {line}
          </span>
        );
      })}
    </span>
  );
}
