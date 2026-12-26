import { describe, expect, it } from "vitest";
import { reliability } from "./reliability";

describe("reliability", () => {
  it("uses the exact thresholds, including the edges", () => {
    expect(reliability(0.99).label).toBe("Reliable");
    expect(reliability(0.95).label).toBe("Reliable"); // 95% counts as reliable
    expect(reliability(0.9499).label).toBe("Often out");
    expect(reliability(0.85).label).toBe("Often out");
    expect(reliability(0.8499).label).toBe("Unreliable");
    expect(reliability(0).label).toBe("Unreliable");
  });
});
