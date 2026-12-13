import { puzzleToSvg } from "./coord";

export const CELL_SIZE = 48;

/** Track glyph geometry for per-cell SVG rendering */
export const TRACK_STROKE = 2.6;

const STRAIGHT_INSET = 0;
/** Half of rail-to-rail spacing; corners use the same offsets so straights meet arcs. */
export const RAIL_OFF = 3;
/** Sleeper extension past outer rails (matches straight sections). */
export const TIE_OVERHANG = 3;
const cx = CELL_SIZE / 2;
const R_IN = cx - RAIL_OFF;
const R_OUT = cx + RAIL_OFF;

/** Canonical quarter: top edge → left edge; arc centre at cell origin. */
function quarterArc(r: number): string {
  return `M ${r} 0 A ${r} ${r} 0 0 1 0 ${r}`;
}

/** Two parallel rails (single path with two subpaths). */
export const CORNER_RAILS_D = `${quarterArc(R_OUT)} ${quarterArc(R_IN)}`;

function cornerTiesPath(rIn: number, rOut: number, tieCount = 3): string {
  const lines: string[] = [];
  for (let i = 1; i <= tieCount; i++) {
    // θ along canonical quarter (top edge → left edge); ties run radial ⟂ track tangent
    const theta = (i / (tieCount + 1)) * (Math.PI / 2);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const x1 = (rIn - TIE_OVERHANG) * c;
    const y1 = (rIn - TIE_OVERHANG) * s;
    const x2 = (rOut + TIE_OVERHANG) * c;
    const y2 = (rOut + TIE_OVERHANG) * s;
    lines.push(
      `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`
    );
  }
  return lines.join(" ");
}

export const CORNER_TIES_D = cornerTiesPath(R_IN, R_OUT);

export const STRAIGHT_V_RAILS_D = [
  `M ${cx - RAIL_OFF} ${STRAIGHT_INSET} L ${cx - RAIL_OFF} ${CELL_SIZE - STRAIGHT_INSET}`,
  `M ${cx + RAIL_OFF} ${STRAIGHT_INSET} L ${cx + RAIL_OFF} ${CELL_SIZE - STRAIGHT_INSET}`,
].join(" ");

export const STRAIGHT_V_TIES_D = [11, 24, 37]
  .map(
    (y) =>
      `M ${cx - RAIL_OFF - TIE_OVERHANG} ${y} L ${cx + RAIL_OFF + TIE_OVERHANG} ${y}`
  )
  .join(" ");

export const STRAIGHT_H_RAILS_D = [
  `M ${STRAIGHT_INSET} ${cx - RAIL_OFF} L ${CELL_SIZE - STRAIGHT_INSET} ${cx - RAIL_OFF}`,
  `M ${STRAIGHT_INSET} ${cx + RAIL_OFF} L ${CELL_SIZE - STRAIGHT_INSET} ${cx + RAIL_OFF}`,
].join(" ");

export const STRAIGHT_H_TIES_D = [11, 24, 37]
  .map(
    (x) =>
      `M ${x} ${cx - RAIL_OFF - TIE_OVERHANG} L ${x} ${cx + RAIL_OFF + TIE_OVERHANG}`
  )
  .join(" ");

const half = CELL_SIZE / 2;

const OPP: Record<string, string> = { N: "S", S: "N", E: "W", W: "E" };

/** Two cell edges the corner connects (canonical glyph is N edge ↔ W edge). */
export type CornerEdges = "EN" | "ES" | "NW" | "SW";

export function cornerEdgePair(din: string, dout: string): CornerEdges {
  const key = [OPP[din]!, dout].sort().join("");
  if (key === "NS" || key === "EW") {
    throw new Error(`straight segment mis-tagged as corner: ${din}+${dout}`);
  }
  return key as CornerEdges;
}

/** Rotate canonical NW arc to the other three corners (avoids scale flips). */
export const EDGE_PAIR_LOCAL: Readonly<Record<CornerEdges, string>> = {
  NW: "",
  EN: `rotate(90, ${half}, ${half})`,
  ES: `rotate(180, ${half}, ${half})`,
  SW: `rotate(270, ${half}, ${half})`,
};

export function cornerTransformFromFlow(din: string, dout: string): string {
  return EDGE_PAIR_LOCAL[cornerEdgePair(din, dout)];
}

/** Starting grid corners (board outer corners). */
export const FIXED_CORNER_LOCAL: Readonly<Record<string, string>> = {
  "1,7": `rotate(180, ${half}, ${half})`,
  "7,7": `rotate(270, ${half}, ${half})`,
  "7,1": "",
  "1,1": `rotate(90, ${half}, ${half})`,
};

export function cellGlyphTransform(
  col: number,
  row: number,
  local = ""
): string {
  const { x, y } = puzzleToSvg(col, row);
  return `translate(${x - half}, ${y - half})${local ? ` ${local}` : ""}`;
}

export function fixedCornerTransform(col: number, row: number): string {
  const local = FIXED_CORNER_LOCAL[`${col},${row}`] ?? "";
  return cellGlyphTransform(col, row, local);
}
