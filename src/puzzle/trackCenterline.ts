import { puzzleToSvg } from "./coord";
import { dirBetween, isCornerCell } from "./graph";
import { CELL_SIZE } from "./loopGeometry";
import { coordKey, type Coord } from "./types";

import type { PathPoint } from "./trainPath";

const half = CELL_SIZE / 2;
const OPP: Record<string, string> = { N: "S", S: "N", E: "W", W: "E" };

type Edge = "N" | "S" | "E" | "W";

const CORNER_ARC_STEPS = 12;

function edgeMid(edge: Edge): PathPoint {
  switch (edge) {
    case "N":
      return { x: half, y: 0 };
    case "S":
      return { x: half, y: CELL_SIZE };
    case "E":
      return { x: CELL_SIZE, y: half };
    case "W":
      return { x: 0, y: half };
  }
}

function vertexForEdges(e1: Edge, e2: Edge): PathPoint {
  const s = new Set([e1, e2]);
  if (s.has("N") && s.has("W")) return { x: 0, y: 0 };
  if (s.has("N") && s.has("E")) return { x: CELL_SIZE, y: 0 };
  if (s.has("S") && s.has("E")) return { x: CELL_SIZE, y: CELL_SIZE };
  if (s.has("S") && s.has("W")) return { x: 0, y: CELL_SIZE };
  throw new Error(`not a corner: ${e1} ${e2}`);
}

function localToGlobal(col: number, row: number, p: PathPoint): PathPoint {
  const { x, y } = puzzleToSvg(col, row);
  return { x: x - half + p.x, y: y - half + p.y };
}

function arcSamplesLocal(
  vertex: PathPoint,
  entry: PathPoint,
  exit: PathPoint,
  steps: number
): PathPoint[] {
  const r = half;
  const a0 = Math.atan2(entry.y - vertex.y, entry.x - vertex.x);
  const a1 = Math.atan2(exit.y - vertex.y, exit.x - vertex.x);
  let delta = a1 - a0;
  while (delta > Math.PI) delta -= 2 * Math.PI;
  while (delta < -Math.PI) delta += 2 * Math.PI;

  const out: PathPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = a0 + delta * t;
    out.push({
      x: vertex.x + r * Math.cos(a),
      y: vertex.y + r * Math.sin(a),
    });
  }
  return out;
}

function polylineLength(pts: PathPoint[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return len;
}

function appendDeduped(into: PathPoint[], next: PathPoint[]) {
  for (const p of next) {
    const last = into[into.length - 1];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 0.25) continue;
    into.push(p);
  }
}

const CELL_CENTER_LOCAL: PathPoint = { x: half, y: half };

/** Arc length along a cell-local polyline to the point closest to the cell centre. */
function distanceAlongLocalToCenter(localPts: PathPoint[]): number {
  if (localPts.length < 2) return 0;
  let cum = 0;
  let bestAlong = 0;
  let bestDist = Infinity;
  for (let i = 1; i < localPts.length; i++) {
    const a = localPts[i - 1]!;
    const b = localPts[i]!;
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(4, Math.ceil(segLen / 3));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      const d = Math.hypot(px - CELL_CENTER_LOCAL.x, py - CELL_CENTER_LOCAL.y);
      if (d < bestDist) {
        bestDist = d;
        bestAlong = cum + segLen * t;
      }
    }
    cum += segLen;
  }
  return bestAlong;
}

export type TrackPath = {
  points: PathPoint[];
  /** Cumulative distance along the loop when the train reaches each cell’s centre. */
  distanceAtCellCenter: number[];
};

/** Rail centreline following straight spans and quarter arcs in corner cells. */
export function buildTrackPath(orderFromTrain: Coord[]): TrackPath {
  const keys = orderFromTrain.map(coordKey);
  const n = keys.length;
  const points: PathPoint[] = [];
  const distanceAtCellCenter: number[] = new Array(n).fill(0);
  let pathLength = 0;

  for (let t = 0; t < n; t++) {
    const pred = keys[(t - 1 + n) % n]!;
    const cell = keys[t]!;
    const succ = keys[(t + 1) % n]!;
    const [col, row] = cell.split(",").map(Number);
    const din = dirBetween(pred, cell);
    const dout = dirBetween(cell, succ);
    if (!din || !dout) continue;

    const entryEdge = OPP[din]! as Edge;
    const exitEdge = dout as Edge;
    const entry = edgeMid(entryEdge);
    const exit = edgeMid(exitEdge);

    const localPts = isCornerCell(pred, cell, succ)
      ? arcSamplesLocal(
          vertexForEdges(entryEdge, exitEdge),
          entry,
          exit,
          CORNER_ARC_STEPS
        )
      : [entry, { x: half, y: half }, exit];

    const startIdx = points.length;
    const globalPts = localPts.map((p) => localToGlobal(col, row, p));
    appendDeduped(points, globalPts);
    const cellLen = polylineLength(points.slice(startIdx));
    distanceAtCellCenter[t] = pathLength + distanceAlongLocalToCenter(localPts);
    pathLength += cellLen;
  }

  return { points, distanceAtCellCenter };
}

/** Closed-loop polyline samples for animation. */
export function trackCenterlinePoints(orderFromTrain: Coord[]): PathPoint[] {
  return buildTrackPath(orderFromTrain).points;
}
