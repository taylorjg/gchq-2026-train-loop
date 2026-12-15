# GCHQ 2026 train loop

Train-loop puzzle: **Solve** encodes a Hamiltonian cycle and corner clues as CNF, then runs [cadical-wasm](https://www.npmjs.com/package/cadical-wasm) on the main thread.

### Hamiltonian cycle (what we are looking for)

On the 7×7 grid, Colin’s cell is blocked. Every other cell must hold track that forms **one simple closed loop**: you can walk the loop and return to the start without crossing or reusing cells. In graph terms, the loop is a **Hamiltonian cycle** on the grid graph (vertices = track cells, edges = orthogonally adjacent pairs).

Each cell is either a straight or a 90° corner. Selected rows and columns show **how many corner cells** lie on that line. The train sits on the loop at (6,7); halfway around the loop from there is the answer cell.

### How **Solve** works

A [**SAT**](https://en.wikipedia.org/wiki/Boolean_satisfiability_problem) solver answers: “can these true/false rules all be satisfied at once?” The rules are written in [**CNF**](https://en.wikipedia.org/wiki/Conjunctive_normal_form) (AND of OR-clauses). Encoding lives in `src/sat/encode.ts`; **Solve** calls [`cadical-wasm`](https://www.npmjs.com/package/cadical-wasm) ([CaDiCaL](https://github.com/arminbiere/cadical)) once in the browser.

**Cell vs step** — A **cell** is a board square (48 of them). A **step** is a position on the tour (0…47 around the loop). For each pair we have a variable `x[cell][step]` meaning “this cell is visited at this step,” plus helper variables for which cells are **corner** pieces on the loop.

**What goes into the formula** (one shot, not solved in stages):

- **Hamiltonian cycle** — exactly one cell per step; each cell used once; each step hops only to an **adjacent** cell.
- **Corner clues** — the four grid corners must bend; each labelled row/column must contain the shown count of corner cells (same geometry as counting bends on the drawn loop).

**What happens when you click Solve** (`src/sat/solve.ts`):

1. Build the CNF for this puzzle instance.
2. Run CaDiCaL **once** (`solve()`).
3. If satisfiable, **decode** the model into a visit order and draw the loop; if not, report UNSAT.
4. Halfway highlight and **Ride** use grid geometry (`rotateOrderToStart` at the train); SAT does not fix “step 0 = train.”

Tests recount corners on the decoded tour to check the encoder; the app does not re-solve or filter tours at runtime.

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