import * as THREE from "three";
import type { Theme, Palette } from "./themes";
type Vec = number[];
type Pt = [r: number, z: number, col: Vec];
const hx = (h: string): Vec => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
const mx = (a: Vec, b: Vec, t: number): Vec => {
  t = Math.max(0, Math.min(1, t));
  return a.map((v, i) => v + (b[i] - v) * t);
};
const clr = (h: string) => {
  const c = hx(h);
  return new THREE.Color(c[0], c[1], c[2]);
};
/* ---------------- mesh builder + lathe (renderer3d.py; python z-up -> three y-up) ---------------- */
class MB {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private i: number[] = [];
  v(p: Vec, n: Vec, c: Vec) {
    this.p.push(p[0], p[2], -p[1]);
    this.n.push(n[0], n[2], -n[1]);
    this.c.push(c[0], c[1], c[2]);
    return this.p.length / 3 - 1;
  }
  q(a: number, b: number, c: number, d: number) {
    this.i.push(a, b, c, a, c, d);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}
function lathe(m: MB, strips: Pt[][], segs: number, off: Vec = [0, 0, 0]) {
  for (const pts of strips) {
    const n = pts.length,
      sn = [];
    for (let i = 0; i < n - 1; i++) {
      const dr = pts[i + 1][0] - pts[i][0],
        dz = pts[i + 1][1] - pts[i][1],
        ln = Math.hypot(dr, dz) || 1;
      sn.push([dz / ln, -dr / ln]);
    }
    const pn = [];
    for (let i = 0; i < n; i++) {
      const a = i > 0 ? sn[i - 1] : null,
        b = i < n - 1 ? sn[i] : null;
      let nr, nz;
      if (a && b) {
        nr = a[0] + b[0];
        nz = a[1] + b[1];
      } else {
        [nr, nz] = (a || b)!;
      }
      const ln = Math.hypot(nr, nz) || 1;
      pn.push([nr / ln, nz / ln]);
    }
    const rings: number[][] = [];
    for (let i = 0; i < n; i++) {
      const [r, z, col] = pts[i],
        ring = [];
      for (let k = 0; k <= segs; k++) {
        const a = (2 * Math.PI * k) / segs,
          ct = Math.cos(a),
          st = Math.sin(a);
        ring.push(m.v([off[0] + r * ct, off[1] + r * st, off[2] + z], [pn[i][0] * ct, pn[i][0] * st, pn[i][1]], col));
      }
      rings.push(ring);
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < segs; k++) m.q(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]);
  }
}
const sphereStrip = (r: number, col: Vec, st: number): Pt[] => {
  const o: Pt[] = [];
  for (let i = 0; i <= st; i++) {
    const f = -Math.PI / 2 + (Math.PI * i) / st;
    o.push([r * Math.cos(f), r * Math.sin(f), col]);
  }
  return o;
};
const PR = 0.4,
  PH = 0.2;
function discStrips(pal: Palette, bottom: boolean): Pt[][] {
  const R = PR,
    H = PH,
    fl = hx(pal.face_light),
    fd = hx(pal.face_dark),
    rl = hx(pal.rim_light),
    rd = hx(pal.rim_dark),
    ring = hx(pal.ring);
  const rlo = mx(rd, rl, 0.2),
    rmid = mx(rd, rl, 0.55),
    rhi = mx(rd, rl, 0.95),
    bhi = mx(mx(fd, fl, 0.2), rl, 0.35),
    blo = mx(mx(fd, fl, 0.2), rl, 0.12),
    Hf = H - 0.03;
  const face = (r: number) => mx(fl, fd, Math.pow(Math.min(1, r / 0.32), 1.15)),
    s: Pt[][] = [];
  if (bottom)
    s.push([
      [0, 0, rd],
      [R - 0.03, 0, rd],
    ]);
  s.push([
    [R - 0.03, 0, rlo],
    [R - 0.005, 0.012, rlo],
    [R, 0.04, rmid],
    [R, H - 0.05, rmid],
    [R - 0.006, H - 0.022, rhi],
    [R - 0.03, H, rhi],
  ]);
  s.push([
    [R - 0.03, H, rhi],
    [R - 0.07, H, rhi],
  ]);
  s.push([
    [R - 0.07, H, bhi],
    [0.31, Hf, blo],
  ]);
  s.push([
    [0.31, Hf, face(0.31)],
    [0.25, Hf, face(0.25)],
    [0.225, Hf, face(0.225)],
    [0.215, Hf - 0.016, mx(face(0.215), [0, 0, 0], 0.4)],
    [0.195, Hf - 0.016, ring],
    [0.185, Hf, face(0.185)],
    [0.1, Hf, face(0.1)],
    [0, Hf, face(0)],
  ]);
  return s;
}
function buildPiece(pal: Palette, king: number) {
  const m = new MB();
  lathe(m, discStrips(pal, true), 56);
  if (king) {
    lathe(m, discStrips(pal, false), 56, [0, 0, PH]);
    const cr = hx(pal.crown),
      ed = hx(pal.crown_edge),
      ch = mx(cr, [1, 1, 1], 0.35),
      z0 = 2 * PH - 0.03,
      s = 1.2;
    lathe(
      m,
      [
        [
          [0.17 * s, 0, ed],
          [0.17 * s, 0.02 * s, ed],
        ],
        [
          [0.17 * s, 0.02 * s, cr],
          [0.17 * s, 0.055 * s, cr],
          [0.15 * s, 0.068 * s, ch],
        ],
        [
          [0.15 * s, 0.068 * s, ch],
          [0, 0.068 * s, ch],
        ],
      ],
      28,
      [0, 0, z0],
    );
    for (let k = 0; k < 5; k++) {
      const a = (2 * Math.PI * k) / 5,
        ox = 0.115 * s * Math.cos(a),
        oy = 0.115 * s * Math.sin(a);
      lathe(
        m,
        [
          [
            [0.05 * s, 0.065 * s, cr],
            [0, 0.2 * s, ch],
          ],
        ],
        6,
        [ox, oy, z0],
      );
      lathe(m, [sphereStrip(0.03 * s, mx(ed, [1, 1, 1], 0.25), 5)], 8, [ox, oy, z0 + 0.205 * s]);
    }
  }
  return m.geo();
}
function buildFrame(T: Theme) {
  const dk = hx(T.frame_dark),
    md = hx(T.frame_mid),
    lt = hx(T.frame_light),
    mdd = mx(md, dk, 0.3);
  const pf: Pt[] = [
      [0, -0.05, dk],
      [0, 0.1, dk],
      [0.06, 0.2, lt],
      [0.16, 0.2, md],
      [0.17, 0.17, dk],
      [0.21, 0.17, dk],
      [0.22, 0.2, md],
      [0.5, 0.2, mdd],
      [0.58, 0.14, lt],
      [0.58, -0.4, mdd],
      [0.68, -0.46, dk],
      [0.68, -0.6, dk],
    ],
    m = new MB();
  for (const [[ax, ay], [bx, by], [ox, oy]] of [
    [
      [-1, -1],
      [1, -1],
      [0, -1],
    ],
    [
      [1, -1],
      [1, 1],
      [1, 0],
    ],
    [
      [1, 1],
      [-1, 1],
      [0, 1],
    ],
    [
      [-1, 1],
      [-1, -1],
      [-1, 0],
    ],
  ])
    for (let i = 0; i < pf.length - 1; i++) {
      const [d0, z0, c0] = pf[i],
        [d1, z1, c1] = pf[i + 1],
        dd = d1 - d0,
        dz = z1 - z0,
        ln = Math.hypot(dd, dz) || 1,
        nd = -dz / ln,
        nz = dd / ln,
        n = [ox * nd, oy * nd, nz],
        h0 = 4 + d0,
        h1 = 4 + d1;
      m.q(
        m.v([ax * h0, ay * h0, z0], n, c0),
        m.v([bx * h0, by * h0, z0], n, c0),
        m.v([bx * h1, by * h1, z1], n, c1),
        m.v([ax * h1, ay * h1, z1], n, c1),
      );
    }
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    lathe(
      m,
      [
        [
          [0, 0, md],
          [0.2, 0, md],
          [0.2, 0.03, md],
          [0.17, 0.09, lt],
          [0.1, 0.14, lt],
          [0, 0.16, lt],
        ],
      ],
      20,
      [sx * 4.36, sy * 4.36, 0.2],
    );
  return m.geo();
}
function buildTable(T: Theme) {
  const bt = hx(T.bg_top),
    bb = hx(T.bg_bottom),
    ac = hx(T.accent_dim),
    glow = mx(mx(bt, ac, 0.18), [1, 1, 1], 0.04),
    c0 = mx(glow, [1, 1, 1], 0.02),
    c1 = mx(bt, ac, 0.1),
    c2 = mx(bt, bb, 0.55),
    m = new MB();
  lathe(
    m,
    [
      [
        [60, 0, bb],
        [30, 0, bb],
        [16, 0, c2],
        [8, 0, c1],
        [0, 0, c0],
      ],
    ],
    48,
    [0, 0, -0.6],
  );
  return m.geo();
}
function tileCanvas(T: Theme, kind: "d" | "l", variant: number, size: number) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const x = cv.getContext("2d")!,
    id = x.createImageData(size, size),
    d = id.data,
    c = (size - 1) / 2,
    k = 72 / size,
    rgb = (h: string) => hx(h).map((v) => v * 255),
    W = [255, 255, 255],
    B = [0, 0, 0];
  let base: Vec = [],
    hi: Vec = [],
    vein: Vec = [];
  if (kind == "d") {
    base = rgb(T.sq_dark);
    hi = rgb(T.sq_dark_hi);
  } else {
    base = rgb(T.sq_light);
    vein = rgb(T.sq_light_vein);
  }
  const ox = variant * 37,
    oy = variant * 53,
    L = (a: Vec, b: Vec, t: number): Vec =>
      a.map((v: number, i: number) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
  for (let y = 0; y < size; y++)
    for (let X = 0; X < size; X++) {
      const dx = (X - c) / c,
        dy = (y - c) / c,
        rr = Math.min(1, Math.hypot(dx, dy));
      let col;
      if (kind == "d") {
        col = L(hi, base, Math.pow(rr, 0.8));
        const sh = Math.max(0, 1 - Math.abs(X + y - size * 0.75) / (size * 0.22));
        col = L(col, W, 0.035 * sh);
      } else {
        const XX = X * k + ox,
          YY = y * k + oy,
          nz = Math.sin(XX * 0.21 + 1.3) * Math.sin(YY * 0.17 + 0.7) + 0.5 * Math.sin((XX + YY) * 0.33),
          v = Math.abs(Math.sin((XX * 0.7 + YY * 0.4) * 0.09 + 2.2 * nz));
        col = L(base, vein, Math.pow(1 - v, 5) * 0.9);
        col = L(col, B, 0.28 * rr * rr);
      }
      if (X == 0 || y == 0 || X == size - 1 || y == size - 1) col = L(col, B, 0.45);
      const o = (y * size + X) * 4;
      d[o] = col[0];
      d[o + 1] = col[1];
      d[o + 2] = col[2];
      d[o + 3] = 255;
    }
  x.putImageData(id, 0, 0);
  return cv;
}
function boardTexture(T: Theme) {
  const t = 64,
    cv = document.createElement("canvas");
  cv.width = cv.height = t * 8;
  const x = cv.getContext("2d")!,
    dk = tileCanvas(T, "d", 0, t),
    lt = [0, 1, 2, 3].map((v) => tileCanvas(T, "l", v, t));
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) x.drawImage((r + c) % 2 == 1 ? dk : lt[(r * 3 + c) % 4], c * t, r * t);
  const tx = new THREE.CanvasTexture(cv);
  tx.anisotropy = 8;
  tx.minFilter = THREE.LinearMipmapLinearFilter;
  return tx;
}
function labelTex(ch: string, col: string) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const x = cv.getContext("2d")!;
  x.font = "bold 46px Georgia,serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = col;
  x.fillText(ch, 32, 36);
  return new THREE.CanvasTexture(cv);
}

export { hx, mx, clr, buildPiece, buildFrame, buildTable, boardTexture, labelTex };
