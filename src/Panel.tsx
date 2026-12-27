import { THEMES, LEVELS, type ThemeName } from "./themes";

interface Props {
  status: { text: string; color: string };
  cnt: number[];
  ev: { share: number; label: string };
  stats: string;
  level: number;
  theme: ThemeName;
  onLevel(i: number): void;
  onTheme(n: ThemeName): void;
  onNew(): void;
  onUndo(): void;
  onHint(): void;
}

export default function Panel({
  status,
  cnt,
  ev,
  stats,
  level,
  theme,
  onLevel,
  onTheme,
  onNew,
  onUndo,
  onHint,
}: Props) {
  return (
    <div id="panel">
      <div className="orn">
        <i />
        <b />
        <i />
      </div>
      <div id="t1">ROYAL</div>
      <div id="t2">C H E C K E R S</div>
      <div id="t3">{"3D  -  MINIMAX  -  ALPHA-BETA"}</div>
      <hr />
      <div id="st" style={{ color: status.color }}>
        {status.text}
      </div>
      <div className="cards">
        <div className="card">
          <small>YOU</small>
          <big style={{ color: "var(--n1)" }}>{cnt[0]}</big>
          <small>kings {cnt[1]}</small>
        </div>
        <div className="card">
          <small>THE HOUSE</small>
          <big style={{ color: "var(--n2)" }}>{cnt[2]}</big>
          <small>kings {cnt[3]}</small>
        </div>
      </div>
      <div id="evb">
        <div id="ev1" style={{ flex: `${1 - ev.share} 0 0` }} />
        <div id="ev2" style={{ flex: `${ev.share} 0 0` }} />
      </div>
      <div id="evl">{ev.label}</div>
      <hr />
      <div className="lab">{"AI  LEVEL"}</div>
      <div className="row">
        {LEVELS.map((l, i) => (
          <button key={l[0]} className={i === level ? "on" : ""} onClick={() => onLevel(i)}>
            {l[0]}
          </button>
        ))}
      </div>
      <div className="lab">THEME</div>
      <div className="row">
        {(Object.keys(THEMES) as ThemeName[]).map((n) => (
          <button key={n} className={n === theme ? "on" : ""} onClick={() => onTheme(n)}>
            {THEMES[n].label}
          </button>
        ))}
      </div>
      <div className="row act">
        <button onClick={onNew}>NEW</button>
        <button onClick={onUndo}>UNDO</button>
        <button onClick={onHint}>HINT</button>
      </div>
      <div id="stats">{stats}</div>
      <div id="help">Drag: orbit Wheel: zoom V: reset view</div>
    </div>
  );
}
