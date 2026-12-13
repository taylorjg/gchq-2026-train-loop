import type { Coord } from "./types";

const CELL = 48;

/** SVG user units: row 7 (puzzle top) at smaller y. */
export function puzzleToSvg(
  col: number,
  row: number
): { x: number; y: number } {
  return {
    x: (col - 0.5) * CELL,
    y: (7.5 - row) * CELL,
  };
}

export function svgCellRect(col: number, row: number) {
  const { x, y } = puzzleToSvg(col, row);
  return { x: x - CELL / 2, y: y - CELL / 2, w: CELL, h: CELL };
}

export const GRID_SIZE = CELL * 7;
export const SVG_VIEW_BOX = `0 0 ${GRID_SIZE} ${GRID_SIZE}`;

export function midpointFromOrder(order: Coord[], start: Coord): Coord {
  const n = order.length;
  const i = order.findIndex(([c, r]) => c === start[0] && r === start[1]);
  if (i < 0) throw new Error("start not on loop");
  return order[(i + n / 2) % n]!;
}
