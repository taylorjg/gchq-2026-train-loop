import { allTrackCoords, PUZZLE } from "./instance";
import { coordKey, type Coord } from "./types";

const DIRS: Record<string, Coord> = {
  N: [0, 1],
  E: [1, 0],
  S: [0, -1],
  W: [-1, 0],
};

export type NeighborMap = Map<string, Record<string, string>>;

export function buildNeighborMap(): NeighborMap {
  const cells = new Set(allTrackCoords(PUZZLE).map(coordKey));
  const map: NeighborMap = new Map();
  for (const key of cells) {
    const [col, row] = key.split(",").map(Number);
    const nbrs: Record<string, string> = {};
    for (const [d, [dc, dr]] of Object.entries(DIRS)) {
      const nc = col + dc;
      const nr = row + dr;
      const nk = `${nc},${nr}`;
      if (cells.has(nk)) nbrs[d] = nk;
    }
    map.set(key, nbrs);
  }
  return map;
}

export function dirBetween(a: string, b: string): string | null {
  const [ac, ar] = a.split(",").map(Number);
  const [bc, br] = b.split(",").map(Number);
  const dc = bc - ac;
  const dr = br - ar;
  if (dc === 1 && dr === 0) return "E";
  if (dc === -1 && dr === 0) return "W";
  if (dc === 0 && dr === 1) return "N";
  if (dc === 0 && dr === -1) return "S";
  return null;
}

export const STRAIGHT = new Set(["NS", "SN", "EW", "WE"]);
export const PERP = new Set(["NE", "EN", "NW", "WN", "SE", "ES", "SW", "WS"]);

export function isCornerCell(
  pred: string,
  cell: string,
  succ: string
): boolean {
  const din = dirBetween(pred, cell);
  const dout = dirBetween(cell, succ);
  if (!din || !dout) return false;
  return PERP.has(din + dout);
}
