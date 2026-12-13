import { describe, expect, it } from "vitest";

import { buildTrackPath } from "./trackCenterline";
import { rotateOrderToStart } from "./trainPath";
import type { Coord } from "./types";

const tiny: Coord[] = [
  [1, 1],
  [2, 1],
  [2, 2],
  [1, 2],
];

describe("trackCenterline", () => {
  it("produces a longer path than cell-centre chords", () => {
    const rotated = rotateOrderToStart(tiny, [1, 1]);
    const { points } = buildTrackPath(rotated);
    expect(points.length).toBeGreaterThan(rotated.length);
  });
});
