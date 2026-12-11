# Contributing to Rubiks-Mesh

Thank you for your interest in contributing to **Rubiks-Mesh**!

## Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended, v14 or higher)
- npm (included with Node.js)

## Local Setup

1. Fork the repository and clone your fork:

   ```bash
   git clone https://github.com/<your-username>/Rubiks-Mesh.git
   cd Rubiks-Mesh
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server (TypeScript watch + web dev server at `http://localhost:8000`):

   ```bash
   npm run start
   ```

4. Verify TypeScript compilation and the production Rollup bundle:

   ```bash
   npm run build
   ```

## Opening a Pull Request

1. Create a new branch from `main` for your change:

   ```bash
   git checkout -b feat/your-change
   ```

2. Make your changes and verify `npm run build` passes without errors.
3. Commit your changes with a clear message and push to your fork.
4. Open a pull request against `main` describing what changed and how it was verified.
