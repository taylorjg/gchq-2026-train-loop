import type { Cadical } from "cadical-wasm";
import { createCadicalSolver } from "./cadicalModule";
import {
  decodeOrder,
  encodeHamiltonianCycle,
  orderToCoords,
  type EncodedPuzzle,
} from "./encode";
import type { Coord } from "@app/puzzle/types";

export type SolveResult =
  | { status: "sat"; order: Coord[] }
  | { status: "unsat" }
  | { status: "error"; message: string };

function loadClauses(
  solver: Awaited<ReturnType<typeof Cadical.create>>,
  encoded: EncodedPuzzle
): void {
  for (const clause of encoded.clauses) {
    solver.addClause(clause);
  }
}

function readAssignment(
  solver: Awaited<ReturnType<typeof Cadical.create>>,
  encoded: EncodedPuzzle
): Map<number, boolean> {
  solver.ensureVars(encoded.varCount - 1);
  const model = solver.model();
  const map = new Map<number, boolean>();
  for (let v = 1; v < encoded.varCount; v++) {
    if (model[v]) map.set(v, true);
  }
  return map;
}

export async function solvePuzzleLoop(): Promise<SolveResult> {
  const encoded = encodeHamiltonianCycle();
  const solver = await createCadicalSolver();
  try {
    loadClauses(solver, encoded);
    if (solver.solve() !== "satisfiable") {
      return { status: "unsat" };
    }
    const assignment = readAssignment(solver, encoded);
    try {
      const orderKeys = decodeOrder(encoded, assignment);
      return { status: "sat", order: orderToCoords(orderKeys) };
    } catch (e) {
      return { status: "error", message: String(e) };
    }
  } finally {
    solver.dispose();
  }
}
