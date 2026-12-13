import type { Cadical } from "cadical-wasm";
import { createCadicalSolver } from "./cadicalModule";
import {
  checkCornerConstraints,
  decodeOrder,
  encodeHamiltonianCycle,
  forbidOrderClause,
  orderToCoords,
  type EncodedPuzzle,
} from "./encode";
import type { Clause } from "./cnf";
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

export async function solvePuzzleLoop(maxTries = 50): Promise<SolveResult> {
  const blocked: Clause[] = [];
  const encoded = encodeHamiltonianCycle(blocked);
  const solver = await createCadicalSolver();
  try {
    loadClauses(solver, encoded);
    for (let attempt = 0; attempt < maxTries; attempt++) {
      const res = solver.solve();
      if (res !== "satisfiable") {
        return attempt === 0
          ? { status: "unsat" }
          : { status: "error", message: "blocked all models" };
      }
      const assignment = readAssignment(solver, encoded);
      let orderKeys: string[];
      try {
        orderKeys = decodeOrder(encoded, assignment);
      } catch (e) {
        return { status: "error", message: String(e) };
      }
      const check = checkCornerConstraints(orderKeys);
      if (check.ok) {
        return { status: "sat", order: orderToCoords(orderKeys) };
      }
      const block = forbidOrderClause(encoded, orderKeys);
      solver.addClause(block);
      blocked.push(block);
    }
    return { status: "error", message: "max corner iterations exceeded" };
  } finally {
    solver.dispose();
  }
}
