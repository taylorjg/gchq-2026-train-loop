# GCHQ 2026 train loop

Train-loop puzzle: **Solve** encodes a Hamiltonian cycle as CNF, runs [cadical-wasm](https://www.npmjs.com/package/cadical-wasm) on the main thread, then filters tours by corner-count clues (iterative blocking).

### Hamiltonian cycle (what we are looking for)

On the 7×7 grid, Colin’s cell is blocked. Every other cell must hold track that forms **one simple closed loop**: you can walk the loop and return to the start without crossing or reusing cells. In graph terms, the loop is a **Hamiltonian cycle** on the grid graph (vertices = track cells, edges = orthogonally adjacent pairs).

Each cell is either a straight or a 90° corner. Selected rows and columns show **how many corner cells** lie on that line. The train sits on the loop at (6,7); halfway around the loop from there is the answer cell.

### SAT solver (how **Solve** works)

A **SAT solver** decides whether a list of constraints over true/false variables can all be satisfied at once.

Those constraints are written in **CNF** (conjunctive normal form): a big **AND** of **clauses**, where each clause is an **OR** of literals (a variable or its negation). Example shape: “(A or not B) **and** (B or C) **and** …” — every clause must be true; a clause is true if at least one of its literals is true. SAT solvers are built to consume problems in this form.

We introduce boolean variables for “which cell is visited at which step along the cycle,” plus variables marking which cells are corners. Clauses enforce: exactly one cell per step, each cell used once, consecutive steps are only between **adjacent** cells, and the corner counts for the labelled rows/columns match the clues (for a valid tour).

**[CaDiCaL](https://github.com/arminbiere/cadical)** (via [cadical-wasm](https://www.npmjs.com/package/cadical-wasm)) searches for a satisfying assignment. If the decoded loop fails the corner clues, we add a clause that forbids that exact tour and ask again (a small number of iterations suffices for this puzzle).

### Tech choices

| Area | Choice | Why |
| ---- | ------ | --- |
| **App** | [React](https://react.dev/) 19 + [TypeScript](https://www.typescriptlang.org/) | Matches other curated Vite apps; type-safe puzzle/SAT code. |
| **UI** | [MUI](https://mui.com/) (dark theme), [Emotion](https://emotion.sh/) | Same look-and-feel as other curated projects. |
| **Board** | Inline **SVG** (React components) | Crisp track geometry and clues; no canvas/WebGL needed. |
| **Solver** | [cadical-wasm](https://www.npmjs.com/package/cadical-wasm) ([CaDiCaL](https://github.com/arminbiere/cadical)) | Real CDCL SAT in the browser via WASM; encoder lives in `src/sat/`. |
| **Build** | [Vite](https://vite.dev/) 7, `@app` → `src/` | Fast dev/build; WASM loaded without breaking Vite prebundle. |
| **Quality** | [Vitest](https://vitest.dev/), [ESLint](https://eslint.org/) + [Prettier](https://prettier.io/) | Encoder/geometry tests in Node; flat ESLint config like sibling repos. |
| **Hosting** | Static SPA on [GitHub Pages](https://pages.github.com/) | `base` path `/gchq-2026-train-loop/`; no server. |
| **CI / deploy** | GitHub Actions | Lint, test, build on push/PR; [peaceiris/actions-gh-pages](https://github.com/peaceiris/actions-gh-pages) on `v*` tags. |
| **Runtime** | Node **24** (`.nvmrc`) | Aligns with current curated stack. |

## Develop

Requires Node.js 24 (see `.nvmrc`).

```bash
npm ci
npm run dev
```

## Test / build

```bash
npm run lint
npm test
npm run build
```

## Deploy (GitHub Pages)

Tag `v*.*.*` after CI passes; or `npm run deploy` locally.

## Screenshots

**Before solve** — loop not drawn yet; **Solve** finds a Hamiltonian cycle satisfying the corner clues.

![Train loop board before solve](screenshots/train-loop-before.png)

**After solve** — full loop, halfway cell highlighted, **Ride** runs one lap with a pulse at the midpoint.

![Train loop board after solve](screenshots/train-loop-after.png)

## Links

### This project

- [Live app](https://taylorjg.github.io/gchq-2026-train-loop/) (GitHub Pages)
- [Source on GitHub](https://github.com/taylorjg/gchq-2026-train-loop)

### Puzzle & challenge

- [GCHQ Christmas Challenge 2026](https://www.gchq.gov.uk/xmas2026) (official site; Puzzle 5 is the train loop)
- [Hamiltonian cycle](https://en.wikipedia.org/wiki/Hamiltonian_path) (Wikipedia) — simple cycle visiting each vertex once

### SAT / solver

- [Boolean satisfiability problem](https://en.wikipedia.org/wiki/Boolean_satisfiability_problem) (Wikipedia)
- [Conjunctive normal form](https://en.wikipedia.org/wiki/Conjunctive_normal_form) (Wikipedia)
- [CaDiCaL](https://github.com/arminbiere/cadical) — CDCL SAT solver (C++, used via WASM)
- [cadical-wasm](https://www.npmjs.com/package/cadical-wasm) — browser build used by **Solve**