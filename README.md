# GCHQ 2026 train loop

Train-loop puzzle: **Solve** encodes a Hamiltonian cycle as CNF, runs [cadical-wasm](https://www.npmjs.com/package/cadical-wasm), then filters tours by corner-count clues (iterative blocking).

## Develop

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

Reference grid: [docs/puzzle-5-grid.png](docs/puzzle-5-grid.png).