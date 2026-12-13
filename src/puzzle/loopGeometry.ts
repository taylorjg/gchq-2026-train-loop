import { puzzleToSvg } from "./coord";
import { dirBetween } from "./graph";
import { coordKey, type Coord } from "./types";

export type Segment =
  | { kind: "straight"; col: number; row: number; axis: "h" | "v" }
  | {
      kind: "corner";
      col: number;
      row: number;
      turn: "NE" | "NW" | "SE" | "SW";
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
    const pair = din + dout;
    if (pair === "NS" || pair === "SN") {
      segs.push({ kind: "straight", col, row, axis: "v" });
    } else if (pair === "EW" || pair === "WE") {
      segs.push({ kind: "straight", col, row, axis: "h" });
    } else {
      const turn = (din + dout) as "NE" | "NW" | "SE" | "SW";
      segs.push({ kind: "corner", col, row, turn });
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

/** One canonical corner path in cell local 0..CELL coords (top edge to left edge). */
export const CORNER_D = `M 24 0 A 24 24 0 0 1 0 24`;

export const CELL_SIZE = 48;

/** Local transform after translating to cell origin (matches puzzle-5-grid.png). */
export const FIXED_CORNER_LOCAL: Readonly<Record<string, string>> = {
  "1,7": `rotate(180, ${CELL_SIZE / 2}, ${CELL_SIZE / 2})`, // board top-left
  "7,7": `translate(0, ${CELL_SIZE}) scale(1, -1)`, // board top-right
  "7,1": "", // board bottom-right (canonical CORNER_D)
  "1,1": `translate(${CELL_SIZE}, 0) scale(-1, 1)`, // board bottom-left
};

export function fixedCornerSvgTransform(col: number, row: number): string {
  const { x, y } = puzzleToSvg(col, row);
  const half = CELL_SIZE / 2;
  const local = FIXED_CORNER_LOCAL[`${col},${row}`] ?? "";
  return `translate(${x - half}, ${y - half})${local ? ` ${local}` : ""}`;
}
