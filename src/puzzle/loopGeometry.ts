import { puzzleToSvg } from "./coord";
import { dirBetween, isCornerCell } from "./graph";
import { CELL_SIZE, cornerEdgePair, type CornerEdges } from "./trackArt";
import { coordKey, type Coord } from "./types";

export type Segment =
  | { kind: "straight"; col: number; row: number; axis: "h" | "v" }
  | {
      kind: "corner";
      col: number;
      row: number;
      edges: CornerEdges;
      din: string;
      dout: string;
    };

export function segmentsFromOrder(order: Coord[]): Segment[] {
  const keys = order.map(coordKey);
  const n = keys.length;
  const segs: Segment[] = [];
  for (let t = 0; t < n; t++) {
    const pred = keys[(t - 1 + n) % n]!;
    const cell = keys[t]!;
    const succ = keys[(t + 1) % n]!;
    const [col, row] = cell.split(",").map(Number);
    const din = dirBetween(pred, cell);
    const dout = dirBetween(cell, succ);
    if (!din || !dout) continue;
    if (!isCornerCell(pred, cell, succ)) {
      const axis = din === "E" || din === "W" ? "h" : "v";
      segs.push({ kind: "straight", col, row, axis });
    } else {
      segs.push({
        kind: "corner",
        col,
        row,
        edges: cornerEdgePair(din, dout),
        din,
        dout,
      });
    }
  }
  return segs;
}

export function centrelinePath(order: Coord[]): string {
  const pts = order.map(([c, r]) => puzzleToSvg(c, r));
  if (pts.length === 0) return "";
  let d = `M ${pts[0]!.x} ${pts[0]!.y}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i]!.x} ${pts[i]!.y}`;
  }
  d += " Z";
  return d;
}

export { CELL_SIZE };
