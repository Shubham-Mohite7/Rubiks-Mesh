# Contributing to Rubiks-Mesh

Thank you for helping improve **Rubiks-Mesh**!

## Local Setup

```bash
git clone https://github.com/Shubham-Mohite7/Rubiks-Mesh.git
cd Rubiks-Mesh
npm install
```

## Development & Verification

```bash
npm start      # Run TypeScript watch + web-dev-server
npm test       # Run Vitest unit tests
npm run build  # Clean dist, compile TypeScript, and bundle with Rollup
```

## Project Structure

- `src/rubiks/components/` — Three.js camera, renderer, and scene setup
- `src/rubiks/core/` — Cube state, scramble, timer, keyboard controls, and status bar
- `src/rubiks/core/*.test.ts` — Unit tests for core logic

## Pull Request Guidelines

1. Branch from `main` with a clear name (e.g., `feat/move-counter`, `ci/add-workflow`).
2. Run `npm test` and `npm run build` locally before opening a PR.
3. Keep changes focused and include a short screenshot/GIF for visual changes.
4. Link the related issue (`Closes #<number>`).

If you enjoy Rubiks-Mesh, consider starring the repository!
