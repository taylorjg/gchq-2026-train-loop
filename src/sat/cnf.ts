export type Clause = number[];

export class CnfBuilder {
  nextVar = 1;
  readonly clauses: Clause[] = [];

  newVar(): number {
    return this.nextVar++;
  }

  addClause(...lits: number[]): void {
    this.clauses.push(lits);
  }

  addOr(lits: number[]): void {
    this.addClause(...lits);
  }

  addAtMostOne(lits: number[]): void {
    for (let i = 0; i < lits.length; i++) {
      for (let j = i + 1; j < lits.length; j++) {
        this.addClause(-lits[i]!, -lits[j]!);
      }
    }
  }

  exactlyOne(lits: number[]): void {
    this.addOr(lits);
    this.addAtMostOne(lits);
  }

  /** out ↔ (a ∧ b) */
  tseitinAnd(a: number, b: number, out: number): void {
    this.addClause(-out, a);
    this.addClause(-out, b);
    this.addClause(-a, -b, out);
  }

  /** out ↔ (a ∨ b) */
  tseitinOr(a: number, b: number, out: number): void {
    this.addClause(out, -a);
    this.addClause(out, -b);
    this.addClause(a, b, -out);
  }

  /** c ↔ (a₁ ∧ … ∧ aₙ), n ≥ 1 */
  tseitinAndAll(lits: number[]): number {
    if (lits.length === 1) return lits[0]!;
    let acc = lits[0]!;
    for (let i = 1; i < lits.length; i++) {
      const next = this.newVar();
      this.tseitinAnd(acc, lits[i]!, next);
      acc = next;
    }
    return acc;
  }

  /** c ↔ (a₁ ∨ … ∨ aₙ), n ≥ 1 */
  tseitinOrAll(lits: number[]): number {
    if (lits.length === 1) return lits[0]!;
    let acc = lits[0]!;
    for (let i = 1; i < lits.length; i++) {
      const next = this.newVar();
      this.tseitinOr(acc, lits[i]!, next);
      acc = next;
    }
    return acc;
  }

  /** Exactly k of vars are true (vars.length ≤ 15). */
  exactlyK(vars: number[], k: number): void {
    const n = vars.length;
    const maxMask = 1 << n;
    for (let mask = 0; mask < maxMask; mask++) {
      if (popcount(mask) === k) continue;
      const clause: number[] = [];
      for (let i = 0; i < n; i++) {
        clause.push(mask & (1 << i) ? -vars[i]! : vars[i]!);
      }
      this.addClause(...clause);
    }
  }
}

function popcount(mask: number): number {
  let c = 0;
  for (; mask; mask &= mask - 1) c++;
  return c;
}
