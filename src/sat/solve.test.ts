import { describe, expect, it } from "vitest";
import { segmentsFromOrder } from "../puzzle/loopGeometry";
import { midpointFromOrder } from "../puzzle/coord";
import { EXPECTED_MIDPOINT, PUZZLE } from "../puzzle/instance";
import { solvePuzzleLoop } from "./solve";

describe("solvePuzzleLoop", () => {
  it("finds loop with midpoint (4,3)", async () => {
    const result = await solvePuzzleLoop();
    expect(result.status).toBe("sat");
    if (result.status !== "sat") return;
    expect(result.order).toHaveLength(48);
    const mid = midpointFromOrder(result.order, PUZZLE.train);
    expect(mid).toEqual(EXPECTED_MIDPOINT);
    const segs = segmentsFromOrder(result.order);
    expect(segs).toHaveLength(48);
    for (const s of segs) {
      if (s.kind === "corner") {
        expect(["NW", "EN", "ES", "SW"]).toContain(s.edges);
      }
    }
  }, 120_000);
});
