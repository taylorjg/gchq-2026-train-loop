import { describe, expect, it } from "vitest";

import { midpointFromOrder } from "./coord";
import { buildTrackPath } from "./trackCenterline";
import {
  buildLoopSampler,
  halfwayDistanceFromTrain,
  rotateOrderToStart,
} from "./trainPath";
import { coordKey, type Coord } from "./types";

const tiny: Coord[] = [
  [1, 1],
  [2, 1],
  [2, 2],
  [1, 2],
];

describe("trainPath", () => {
  it("rotates cycle to start at train cell", () => {
    const r = rotateOrderToStart(tiny, [2, 1]);
    expect(r[0]).toEqual([2, 1]);
    expect(r).toHaveLength(4);
  });

  it("samples closed track loop with positive length", () => {
    const rotated = rotateOrderToStart(tiny, [1, 1]);
    const sampler = buildLoopSampler(rotated);
    expect(sampler.totalLength).toBeGreaterThan(0);
    const at0 = sampler.sample(0);
    const again = sampler.sample(sampler.totalLength);
    expect(again.x).toBeCloseTo(at0.x);
    expect(again.y).toBeCloseTo(at0.y);
  });

  it("halfway distance targets midpoint cell on track", () => {
    const mid = midpointFromOrder(tiny, [1, 1]);
    const halfDist = halfwayDistanceFromTrain(tiny, [1, 1]);
    expect(halfDist).toBeGreaterThan(0);
    expect(coordKey(mid)).toBe("2,2");
    expect(halfDist).toBeGreaterThan(0);
  });

  it("eases heading at a corner on the track path", () => {
    const rotated = rotateOrderToStart(tiny, [1, 1]);
    const track = buildTrackPath(rotated);
    const sampler = buildLoopSampler(rotated);
    const atCorner = sampler.sample(track.distanceAtCellCenter[1]!);
    expect(Math.abs(atCorner.angleDeg)).toBeGreaterThan(15);
    expect(Math.abs(atCorner.angleDeg)).toBeLessThan(75);
  });
});
