import { useEffect, useRef, useState } from "react";
import type { Game } from "./types";
import { type Theme, type ThemeName, type Palette } from "./themes";
import Panel from "./Panel";

const lum = (p: Palette) => {
  const c = [1, 3, 5].map((i) => parseInt(p.face_light.substr(i, 2), 16));
  return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] > 100 ? p.face_light : p.rim_light;
};
function applyCss(T: Theme) {
  const s = document.documentElement.style;
  Object.entries({
    "--panel": T.panel,
    "--card": T.card,
    "--acc": T.accent,
    "--accl": T.accent_light,
    "--accd": T.accent_dim,
    "--txt": T.text,
    "--mut": T.text_muted,
    "--sel": T.player.face_dark,
    "--n1": lum(T.player),
    "--n2": lum(T.ai),
  }).forEach(([k, v]) => s.setProperty(k, v));
}
const BANNER = {
  1: ["VICTORY", "accent_light"],
  [-1]: ["DEFEAT", "danger"],
  0: ["DRAW", "text"],
} as const;

export default function App() {
  const cv = useRef<HTMLCanvasElement>(null),
    game = useRef<Game | null>(null);
  const [theme, setTheme] = useState<ThemeName>("Dark Luxury"),
    [level, setLevel] = useState(1);
  const [status, setStatus] = useState({ text: "", color: "#f4ecd8" }),
    [cnt, setCnt] = useState([12, 0, 12, 0]);
  const [ev, setEv] = useState({ share: 0.5, label: "" }),
    [stats, setStats] = useState(""),
    [banner, setBanner] = useState<{ r: keyof typeof BANNER; T: Theme } | null>(null);

  // Three.js loads after the UI has painted.
  useEffect(() => {
    let disposed = false;
    import("./game").then(({ createGame }) => {
      if (disposed) return;
      game.current = createGame(cv.current!, {
        theme: applyCss,
        status: (text, color) => setStatus({ text, color }),
        counts: setCnt,
        evalBar: (share, label) => setEv({ share, label }),
        stats: setStats,
        banner: (r, T) => setBanner(r == null ? null : { r: r as keyof typeof BANNER, T: T! }),
      });
    });
    return () => {
      disposed = true;
      game.current?.dispose();
    };
  }, []);

  const b = banner && BANNER[banner.r];
  return (
    <div id="app">
      <div id="stage">
        <canvas id="cv" ref={cv} />
        {b && (
          <div id="banner">
            <div>
              <h2 style={{ color: banner.T[b[1]] }}>{b[0]}</h2>
              <p>click the board for a new game</p>
            </div>
          </div>
        )}
      </div>
      <Panel
        status={status}
        cnt={cnt}
        ev={ev}
        stats={stats}
        level={level}
        theme={theme}
        onLevel={(i) => {
          setLevel(i);
          game.current?.setLevel(i);
        }}
        onTheme={(n) => {
          setTheme(n);
          game.current?.applyTheme(n);
        }}
        onNew={() => game.current?.newGame()}
        onUndo={() => game.current?.undo()}
        onHint={() => game.current?.reqHint()}
      />
    </div>
  );
}
