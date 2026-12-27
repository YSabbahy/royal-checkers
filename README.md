# Royal Checkers 3D (React + TypeScript + Vite)

Web port of the Python / Panda3D game: same themes, procedural pieces, marble board, gold frame, side panel and Minimax / Alpha-Beta AI.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

## Structure
- `src/engine.ts`      rules + AI (negamax, alpha-beta, iterative deepening)
- `src/ai.worker.ts`   runs the AI in a Web Worker so the UI never freezes
- `src/themes.ts`      the three palettes + AI levels (port of theme.py)
- `src/renderer3d.ts`  procedural pieces / board / frame (port of renderer3d.py)
- `src/game.ts`        Three.js scene, input, animation, game flow
- `src/App.tsx`, `src/Panel.tsx`  React UI (side panel, banner)

`three` is pinned to 0.128.0 on purpose: the look (colors and lighting) was tuned for it.
