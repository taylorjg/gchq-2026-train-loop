import { midpointFromOrder, puzzleToSvg } from "./coord";
import { dirBetween } from "./graph";
import { CELL_SIZE } from "./loopGeometry";
import { buildTrackPath, trackCenterlinePoints } from "./trackCenterline";
import { coordKey, type Coord } from "./types";

/** Half-window for tangent from position samples (smooth rotation at corners). */
export const TRAIN_TANGENT_HALF_WINDOW = CELL_SIZE * 0.42;

export type PathPoint = { x: number; y: number };

/** Cycle order rotated so `start` is index 0 and traversal matches the loop. */
export function rotateOrderToStart(order: Coord[], start: Coord): Coord[] {
  const i = order.findIndex((c) => coordKey(c) === coordKey(start));
  if (i < 0) throw new Error("start not on loop");
  return [...order.slice(i), ...order.slice(0, i)];
}

export function loopPathPoints(order: Coord[]): PathPoint[] {
  return order.map(([c, r]) => puzzleToSvg(c, r));
}

export type TrainPose = { x: number; y: number; angleDeg: number };

export type LoopSampler = {
  totalLength: number;
  sample: (distanceAlong: number) => TrainPose;
};

function wrapDistance(d: number, totalLength: number): number {
  if (totalLength <= 0) return 0;
  let x = d % totalLength;
  if (x < 0) x += totalLength;
  return x;
}

function buildLoopSamplerFromPoints(
  pts: PathPoint[],
  tangentHalfWindow: number
): LoopSampler {
  const n = pts.length;
  if (n === 0) {
    return { totalLength: 0, sample: () => ({ x: 0, y: 0, angleDeg: 0 }) };
  }

  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segmentLengths.push(len);
    totalLength += len;
  }

  const samplePosition = (distanceAlong: number): PathPoint => {
    if (totalLength === 0) {
      return { x: pts[0]?.x ?? 0, y: pts[0]?.y ?? 0 };
    }
    let d = wrapDistance(distanceAlong, totalLength);

    for (let i = 0; i < n; i++) {
      const segLen = segmentLengths[i]!;
      if (d <= segLen) {
        const a = pts[i]!;
        const b = pts[(i + 1) % n]!;
        const t = segLen === 0 ? 0 : d / segLen;
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        };
      }
      d -= segLen;
    }

    const p = pts[0]!;
    return { x: p.x, y: p.y };
  };

  const tangentAngleDeg = (distanceAlong: number): number => {
    const back = samplePosition(distanceAlong - tangentHalfWindow);
    const fwd = samplePosition(distanceAlong + tangentHalfWindow);
    return (Math.atan2(fwd.y - back.y, fwd.x - back.x) * 180) / Math.PI;
  };

  const sample = (distanceAlong: number): TrainPose => {
    const { x, y } = samplePosition(distanceAlong);
    const angleDeg = tangentAngleDeg(distanceAlong);
    return { x, y, angleDeg };
  };

  return { totalLength, sample };
}

export function buildLoopSampler(
  orderFromTrain: Coord[],
  tangentHalfWindow = TRAIN_TANGENT_HALF_WINDOW
): LoopSampler {
  const pts = trackCenterlinePoints(orderFromTrain);
  return buildLoopSamplerFromPoints(pts, tangentHalfWindow);
}

/** Arc length along the loop to the train cell centre (matches idle cell-centre icon). */
export function trainDepartureTrackDistance(orderFromTrain: Coord[]): number {
  const centers = buildTrackPath(orderFromTrain).distanceAtCellCenter;
  return centers[0] ?? 0;
}

/** Forward distance along a closed loop from `fromDist` to `toDist`. */
export function trackDistanceAheadOf(
  fromDist: number,
  toDist: number,
  totalLength: number
): number {
  if (totalLength <= 0) return 0;
  let delta = toDist - fromDist;
  if (delta < 0) delta += totalLength;
  return delta;
}

/** Arc length along cell-centre polyline (tests / legacy). */
export function distanceToCellIndex(
  orderFromTrain: Coord[],
  cellIndex: number
): number {
  const pts = loopPathPoints(orderFromTrain);
  const n = pts.length;
  let d = 0;
  const steps = Math.min(cellIndex, n);
  for (let i = 0; i < steps; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    d += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return d;
}

/** Distance from the train to halfway around the loop (midpoint cell on track). */
export function halfwayDistanceFromTrain(order: Coord[], start: Coord): number {
  const rotated = rotateOrderToStart(order, start);
  const mid = midpointFromOrder(order, start);
  const idx = rotated.findIndex((c) => coordKey(c) === coordKey(mid));
  if (idx < 0) return 0;

  const chordArrival = distanceToCellIndex(rotated, idx);
  const chordTotal = distanceToCellIndex(rotated, rotated.length);
  const trackTotal = buildLoopSampler(rotated).totalLength;
  if (chordTotal <= 0) return 0;
  return (chordArrival / chordTotal) * trackTotal;
}

/** Pose on the rail at the train cell centre (idle icon alignment). */
export function idleTrainPose(order: Coord[], start: Coord): TrainPose {
  const rotated = rotateOrderToStart(order, start);
  const sampler = buildLoopSampler(rotated);
  return sampler.sample(trainDepartureTrackDistance(rotated));
}

/** Heading (degrees) for the first step leaving `start` on `order`. */
export function headingFromLoop(order: Coord[], start: Coord): number {
  const rotated = rotateOrderToStart(order, start);
  if (rotated.length < 2) return 0;
  const dir = dirBetween(coordKey(rotated[0]!), coordKey(rotated[1]!));
  if (!dir) return 0;
  const map: Record<string, number> = { E: 0, S: 90, W: 180, N: 270 };
  return map[dir] ?? 0;
}
