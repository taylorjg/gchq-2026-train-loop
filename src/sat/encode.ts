import { buildNeighborMap, isCornerCell } from "@app/puzzle/graph";
import { allTrackCoords, PUZZLE } from "@app/puzzle/instance";
import { coordKey, parseKey } from "@app/puzzle/types";
import { CnfBuilder, type Clause } from "./cnf";

function indicesOfNeighbors(
  cellKey: string,
  cells: string[],
  neighbors: ReturnType<typeof buildNeighborMap>
): number[] {
  const nbrs = neighbors.get(cellKey);
  if (!nbrs) return [];
  return Object.values(nbrs)
    .map((k) => cells.indexOf(k))
    .filter((i) => i >= 0);
}

export type EncodedPuzzle = {
  cells: string[];
  n: number;
  x: number[][];
  cor: number[];
  clauses: Clause[];
  varCount: number;
};

function cellOrder(): string[] {
  const keys = allTrackCoords(PUZZLE).map(coordKey);
  keys.sort((a, b) => {
    const [ac, ar] = a.split(",").map(Number);
    const [bc, br] = b.split(",").map(Number);
    if (br !== ar) return br - ar;
    return ac - bc;
  });
  return keys;
}

function areAdjacent(
  a: string,
  b: string,
  neighbors: ReturnType<typeof buildNeighborMap>
): boolean {
  const nbrs = neighbors.get(a);
  if (!nbrs) return false;
  return Object.values(nbrs).includes(b);
}

export function encodeHamiltonianCycle(
  extraClauses: Clause[] = []
): EncodedPuzzle {
  const builder = new CnfBuilder();
  const cells = cellOrder();
  const n = cells.length;
  const neighbors = buildNeighborMap();

  const x: number[][] = cells.map(() => []);
  for (let i = 0; i < n; i++) {
    for (let t = 0; t < n; t++) {
      x[i]![t] = builder.newVar();
    }
  }

  for (let t = 0; t < n; t++) {
    builder.exactlyOne(cells.map((_, i) => x[i]![t]!));
  }
  for (let i = 0; i < n; i++) {
    builder.exactlyOne(x[i]!);
  }

  for (let t = 0; t < n; t++) {
    const tNext = (t + 1) % n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        if (!areAdjacent(cells[i]!, cells[j]!, neighbors)) {
          builder.addClause(-x[i]![t]!, -x[j]![tNext]!);
        }
      }
    }
  }

  for (const c of extraClauses) builder.clauses.push(c);

  const cor = encodeCornerCounts(builder, { cells, n, x, neighbors });

  return {
    cells,
    n,
    x,
    cor,
    clauses: builder.clauses,
    varCount: builder.nextVar,
  };
}

/** Corner booleans + row/col totals (same semantics as CP-SAT encoder). */
function encodeCornerCounts(
  builder: CnfBuilder,
  ctx: {
    cells: string[];
    n: number;
    x: number[][];
    neighbors: ReturnType<typeof buildNeighborMap>;
  }
): number[] {
  const { cells, n, x, neighbors } = ctx;
  const cor: number[] = cells.map(() => builder.newVar());

  for (let i = 0; i < n; i++) {
    const cellKey = cells[i]!;
    const nbrIdx = indicesOfNeighbors(cellKey, cells, neighbors);
    const witnesses: number[] = [];

    for (let t = 0; t < n; t++) {
      const tPrev = (t - 1 + n) % n;
      const tNext = (t + 1) % n;
      for (const j of nbrIdx) {
        for (const k of nbrIdx) {
          if (j === k) continue;
          if (!isCornerCell(cells[j]!, cellKey, cells[k]!)) continue;
          const w = builder.tseitinAndAll([
            x[j]![tPrev]!,
            x[i]![t]!,
            x[k]![tNext]!,
          ]);
          witnesses.push(w);
        }
      }
    }

    if (witnesses.length === 0) {
      builder.addClause(-cor[i]!);
      continue;
    }

    const anyTurn = builder.tseitinOrAll(witnesses);
    builder.addClause(-cor[i]!, anyTurn);
    builder.addClause(cor[i]!, -anyTurn);
    for (const w of witnesses) {
      builder.addClause(-w, cor[i]!);
    }
  }

  for (const fc of PUZZLE.forcedCorner) {
    const ci = cells.indexOf(fc);
    if (ci >= 0) builder.addClause(cor[ci]!);
  }

  for (const [rowStr, total] of Object.entries(PUZZLE.rowCornerTotals)) {
    const row = Number(rowStr);
    const vars = cells
      .map((k, i) => (parseKey(k)[1] === row ? cor[i]! : null))
      .filter((v): v is number => v !== null);
    builder.exactlyK(vars, total);
  }
  for (const [colStr, total] of Object.entries(PUZZLE.colCornerTotals)) {
    const col = Number(colStr);
    const vars = cells
      .map((k, i) => (parseKey(k)[0] === col ? cor[i]! : null))
      .filter((v): v is number => v !== null);
    builder.exactlyK(vars, total);
  }

  return cor;
}

/** Clause forbidding exactly this order (array of cell keys per time step). */
export function forbidOrderClause(
  encoded: EncodedPuzzle,
  orderKeys: string[]
): Clause {
  const lits: number[] = [];
  for (let t = 0; t < encoded.n; t++) {
    const ci = encoded.cells.indexOf(orderKeys[t]!);
    lits.push(-encoded.x[ci]![t]!);
  }
  return lits;
}

export function decodeOrder(
  encoded: EncodedPuzzle,
  assignment: Map<number, boolean>
): string[] {
  const order: string[] = [];
  for (let t = 0; t < encoded.n; t++) {
    let found = "";
    for (let i = 0; i < encoded.n; i++) {
      const v = encoded.x[i]![t]!;
      if (assignment.get(v)) {
        found = encoded.cells[i]!;
        break;
      }
    }
    if (!found) throw new Error(`no cell at time ${t}`);
    order.push(found);
  }
  return order;
}

export function orderToCoords(order: string[]) {
  return order.map((k) => parseKey(k));
}

export function countCornersOnOrder(order: string[]): Set<string> {
  const n = order.length;
  const cornerCells = new Set<string>();
  for (let t = 0; t < n; t++) {
    const pred = order[(t - 1 + n) % n]!;
    const cell = order[t]!;
    const succ = order[(t + 1) % n]!;
    if (isCornerCell(pred, cell, succ)) cornerCells.add(cell);
  }
  return cornerCells;
}

export type CornerCheck = { ok: true } | { ok: false; reason: string };

export function checkCornerConstraints(order: string[]): CornerCheck {
  const corners = countCornersOnOrder(order);
  for (const fc of PUZZLE.forcedCorner) {
    if (!corners.has(fc)) {
      return { ok: false, reason: `forced corner missing at ${fc}` };
    }
  }
  for (const [rowStr, total] of Object.entries(PUZZLE.rowCornerTotals)) {
    const row = Number(rowStr);
    let c = 0;
    for (const k of corners) {
      if (parseKey(k)[1] === row) c++;
    }
    if (c !== total)
      return {
        ok: false,
        reason: `row ${row} has ${c} corners, need ${total}`,
      };
  }
  for (const [colStr, total] of Object.entries(PUZZLE.colCornerTotals)) {
    const col = Number(colStr);
    let c = 0;
    for (const k of corners) {
      if (parseKey(k)[0] === col) c++;
    }
    if (c !== total)
      return {
        ok: false,
        reason: `col ${col} has ${c} corners, need ${total}`,
      };
  }
  return { ok: true };
}
