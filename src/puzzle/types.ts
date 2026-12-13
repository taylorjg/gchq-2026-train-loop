/** Puzzle coordinates: (column, row), 1-based; origin bottom-left (row 1 bottom, row 7 top). */
export type Coord = readonly [col: number, row: number];

export type PuzzleInstance = {
  readonly width: number;
  readonly height: number;
  readonly blocked: Coord;
  readonly train: Coord;
  readonly rowCornerTotals: Readonly<Record<number, number>>;
  readonly colCornerTotals: Readonly<Record<number, number>>;
  readonly forcedCorner: ReadonlySet<string>;
};

export const coordKey = (c: Coord): string => `${c[0]},${c[1]}`;

export const parseKey = (k: string): Coord => {
  const [a, b] = k.split(",").map(Number);
  return [a, b];
};
