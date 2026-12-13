import { coordKey, type Coord, type PuzzleInstance } from "./types";

export const PUZZLE: PuzzleInstance = {
  width: 7,
  height: 7,
  blocked: [4, 2],
  train: [6, 7],
  rowCornerTotals: { 7: 2, 4: 4, 3: 2, 1: 6 },
  colCornerTotals: { 2: 6, 4: 0, 6: 6, 7: 2 },
  forcedCorner: new Set(
    (
      [
        [1, 7],
        [7, 7],
        [1, 1],
        [7, 1],
      ] as const
    ).map((c) => coordKey(c))
  ),
};

export const EXPECTED_MIDPOINT: Coord = [4, 3];
export const EXPECTED_ANSWER = 43;

export function allTrackCoords(p: PuzzleInstance): Coord[] {
  const blocked = coordKey(p.blocked);
  const out: Coord[] = [];
  for (let row = 1; row <= p.height; row++) {
    for (let col = 1; col <= p.width; col++) {
      const c: Coord = [col, row];
      if (coordKey(c) !== blocked) out.push(c);
    }
  }
  return out;
}
