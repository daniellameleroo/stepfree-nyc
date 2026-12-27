// MTA line colors, used for the train bullets and the lines on the map.
// Light colors (N Q R W, L, G) get dark text so every bullet meets text contrast rules.
export const LINE_COLORS: Record<string, { bg: string; fg: string }> = {};
const add = (lines: string, bg: string, fg = "#ffffff") => lines.split(" ").forEach((l) => (LINE_COLORS[l] = { bg, fg }));
add("A C E", "#0039a6");
add("B D F M", "#ff6319", "#111111");
add("G", "#6cbe45", "#111111");
add("J Z", "#996633");
add("L", "#a7a9ac", "#111111");
add("N Q R W", "#fccc0a", "#111111");
add("1 2 3", "#ee352e");
add("4 5 6", "#00933c");
add("7", "#b933ad");
add("S", "#808183");
add("SIR", "#0039a6");

// The line's color, for drawing it on the map
export function lineColor(line: string): string {
  const key = line.replace(/X$/, "").toUpperCase();
  if (/^S[FRT]$/.test(key)) return LINE_COLORS.S.bg; // the three shuttles (Franklin Av, Rockaway Park, 42 St)
  return LINE_COLORS[key]?.bg ?? "#8a939d";
}

