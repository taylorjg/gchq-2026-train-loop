import { describe, expect, it } from "vitest";
import { midpointFromOrder } from "./coord";
import { segmentsFromOrder } from "./loopGeometry";
import { FIXED_CORNER_LOCAL } from "./trackArt";
import type { Coord } from "./types";

/** 2×2 block cycle (synthetic). */
const tiny: Coord[] = [
  [1, 1],
  [2, 1],
  [2, 2],
  [1, 2],
];

describe("loopGeometry", () => {
  it("builds segments for synthetic loop", () => {
    const segs = segmentsFromOrder(tiny);
    expect(segs).toHaveLength(4);
    expect(segs.every((s) => s.kind === "corner")).toBe(true);
  });

  it("midpoint on tiny loop", () => {
    const mid = midpointFromOrder(tiny, [1, 1]);
    expect(mid).toEqual([2, 2]);
  });

  it("defines transform for all four fixed corners", () => {
    for (const k of ["1,7", "7,7", "7,1", "1,1"]) {
      expect(k in FIXED_CORNER_LOCAL).toBe(true);
    }
  });
});
