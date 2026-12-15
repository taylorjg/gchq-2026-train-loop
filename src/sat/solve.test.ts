import { describe, expect, it } from "vitest";
import { midpointFromOrder, puzzleToSvg } from "@app/puzzle/coord";
import { EXPECTED_MIDPOINT, PUZZLE } from "@app/puzzle/instance";
import { segmentsFromOrder } from "@app/puzzle/loopGeometry";
import { coordKey } from "@app/puzzle/types";
import {
  buildLoopSampler,
  halfwayDistanceFromTrain,
  rotateOrderToStart,
  trainDepartureTrackDistance,
} from "@app/puzzle/trainPath";
import { checkCornerConstraints } from "./encode";
import { solvePuzzleLoop } from "./solve";

describe("solvePuzzleLoop", () => {
  it("finds loop with midpoint (4,3)", async () => {
    const result = await solvePuzzleLoop();
    expect(result.status).toBe("sat");
    if (result.status !== "sat") return;
    expect(result.order).toHaveLength(48);
    const orderKeys = result.order.map((c) => coordKey(c));
    expect(checkCornerConstraints(orderKeys)).toEqual({ ok: true });
    const mid = midpointFromOrder(result.order, PUZZLE.train);
    expect(mid).toEqual(EXPECTED_MIDPOINT);
    const rotated = rotateOrderToStart(result.order, PUZZLE.train);
    const midIdx = rotated.findIndex((c) => coordKey(c) === coordKey(mid));
    expect(midIdx).toBe(24);
    const target = puzzleToSvg(mid[0], mid[1]);
    const halfDist = halfwayDistanceFromTrain(result.order, PUZZLE.train);
    const pose = buildLoopSampler(rotated).sample(halfDist);
    expect(Math.hypot(pose.x - target.x, pose.y - target.y)).toBeLessThan(6);
    const depart = trainDepartureTrackDistance(rotated);
    const trainIcon = puzzleToSvg(PUZZLE.train[0], PUZZLE.train[1]);
    const departPose = buildLoopSampler(rotated).sample(depart);
    expect(
      Math.hypot(departPose.x - trainIcon.x, departPose.y - trainIcon.y)
    ).toBeLessThan(8);
    const segs = segmentsFromOrder(result.order);
    expect(segs).toHaveLength(48);
    for (const s of segs) {
      if (s.kind === "corner") {
        expect(["NW", "EN", "ES", "SW"]).toContain(s.edges);
      }
    }
  }, 120_000);
});
