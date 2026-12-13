import { describe, expect, it } from "vitest";
import { encodeHamiltonianCycle } from "./encode";

describe("encode", () => {
  it("produces clauses for Hamiltonian cycle", () => {
    const enc = encodeHamiltonianCycle();
    expect(enc.n).toBe(48);
    expect(enc.clauses.length).toBeGreaterThan(1000);
    expect(enc.varCount).toBeGreaterThan(48 * 48);
  });
});
