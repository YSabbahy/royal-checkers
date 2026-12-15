# Royal Checkers 3D (React + Vite)

Web port of the Python / Panda3D game: same themes, procedural pieces, marble board, gold frame, side panel and Minimax / Alpha-Beta AI.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

## Structure
- `src/engine.js`      rules + AI (negamax, alpha-beta, iterative deepening)
- `src/ai.worker.js`   runs the AI in a Web Worker so the UI never freezes
- `src/themes.js`      the three palettes + AI levels (port of theme.py)
- `src/renderer3d.js`  procedural pieces / board / frame (port of renderer3d.py)
- `src/game.js`        Three.js scene, input, animation, game flow
- `src/App.jsx`, `src/Panel.jsx`  React UI (side panel, banner)

`three` is pinned to 0.128.0 on purpose: the look (colors and lighting) was tuned for it.
