/** Board: 64 cells. 1/2 = player man/king, -1/-2 = AI man/king, 0 = empty. */
export type Board = number[];
export type Side = 1 | -1;
export interface Move {
  p: number[];
  c: number[];
}

export const P: Side = 1,
  A: Side = -1;
const WIN = 100000;

export const initB = (): Board =>
  Array.from({ length: 64 }, (_, i) => {
    const r = i >> 3;
    return (r + (i & 7)) & 1 ? (r < 3 ? -1 : r > 4 ? 1 : 0) : 0;
  });

// Precomputed neighbours: [step, landing] per square and piece type (index piece + 2).
type Ray = readonly [number, number];
const RAYS: Ray[][][] = [-2, -1, 0, 1, 2].map((p) =>
  Array.from({ length: 64 }, (_, i) => {
    const dr = p === 1 ? [-1] : p === -1 ? [1] : [-1, 1];
    const r = i >> 3,
      c = i & 7,
      out: Ray[] = [];
    for (const y of dr)
      for (const x of [-1, 1]) {
        if (r + y < 0 || r + y > 7 || c + x < 0 || c + x > 7) continue;
        const jump = r + 2 * y >= 0 && r + 2 * y <= 7 && c + 2 * x >= 0 && c + 2 * x <= 7;
        out.push([(r + y) * 8 + c + x, jump ? (r + 2 * y) * 8 + c + 2 * x : -1]);
      }
    return out;
  }),
);
const crowns = (p: number, sq: number) => (p === 1 && sq < 8) || (p === -1 && sq > 55);

type Cells = Board | Int8Array;
function jumps(b: Cells, p: number, from: number, path: number[], caps: number[], out: Move[]) {
  let found = false;
  for (const [m, l] of RAYS[p + 2][from]) {
    if (l < 0 || b[m] * p >= 0 || caps.includes(m) || (b[l] !== 0 && l !== path[0])) continue;
    found = true;
    path.push(l);
    caps.push(m);
    if (crowns(p, l)) out.push({ p: path.slice(), c: caps.slice() });
    else jumps(b, p, l, path, caps, out);
    path.pop();
    caps.pop();
  }
  if (!found && caps.length) out.push({ p: path.slice(), c: caps.slice() });
}

export function gen(b: Cells, s: Side): Move[] {
  const out: Move[] = [];
  for (let i = 0; i < 64; i++) if (b[i] * s > 0) jumps(b, b[i], i, [i], [], out);
  if (out.length) return out; // captures are mandatory
  for (let i = 0; i < 64; i++)
    if (b[i] * s > 0) for (const [to] of RAYS[b[i] + 2][i]) if (!b[to]) out.push({ p: [i, to], c: [] });
  return out;
}

export function app(b: Board, m: Move): Board {
  const n = b.slice(),
    from = m.p[0],
    to = m.p[m.p.length - 1],
    p = n[from];
  n[from] = 0;
  for (const x of m.c) n[x] = 0;
  n[to] = crowns(p, to) ? p * 2 : p;
  return n;
}

// Piece-square values, same evaluation as the original.
const VAL = [-2, -1, 0, 1, 2].map((p) =>
  Int16Array.from({ length: 64 }, (_, i) => {
    if (!p) return 0;
    const r = i >> 3,
      c = i & 7;
    let v = Math.abs(p) === 2 ? 180 : 100;
    if (Math.abs(p) === 1) v += (p > 0 ? 7 - r : r) * 4;
    v += (3.5 - Math.abs(c - 3.5)) * 2 + (3.5 - Math.abs(r - 3.5));
    return Math.sign(p) * v;
  }),
);
export const ev = (b: Cells): number => {
  let v = 0;
  for (let i = 0; i < 64; i++) v += VAL[b[i] + 2][i];
  return v;
};

// Zobrist hashing (two 32-bit halves) + transposition table.
let seed = 2463534242;
const rnd = () => {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return seed | 0;
};
const Z1 = Int32Array.from({ length: 320 }, rnd),
  Z2 = Int32Array.from({ length: 320 }, rnd);
const SIDE1 = rnd(),
  SIDE2 = rnd();
const SIZE = 1 << 18;
interface Entry {
  k1: number;
  k2: number;
  d: number;
  v: number;
  f: 0 | 1 | 2;
  best: number;
}

export function think(start: Board, side: Side, maxDepth: number, ms: number): { move: Move; depth: number } {
  const b = Int8Array.from(start),
    tt: (Entry | undefined)[] = new Array(SIZE);
  const deadline = Date.now() + ms;
  let h1 = 0,
    h2 = 0,
    nodes = 0;
  const flip = (sq: number, p: number) => {
    if (p) {
      const k = (p + 2) * 64 + sq;
      h1 ^= Z1[k];
      h2 ^= Z2[k];
    }
  };
  const set = (sq: number, p: number) => {
    flip(sq, b[sq]);
    b[sq] = p;
    flip(sq, p);
  };
  b.forEach((p, i) => flip(i, p));
  if (side < 0) {
    h1 ^= SIDE1;
    h2 ^= SIDE2;
  }

  function search(m: Move, s: Side, depth: number, alpha: number, beta: number, ply: number): number {
    const from = m.p[0],
      to = m.p[m.p.length - 1],
      piece = b[from],
      o1 = h1,
      o2 = h2;
    const taken = m.c.map((x) => b[x]);
    set(from, 0);
    for (const x of m.c) set(x, 0);
    set(to, crowns(piece, to) ? piece * 2 : piece);
    h1 ^= SIDE1;
    h2 ^= SIDE2;
    const v = -negamax(-s as Side, depth, -beta, -alpha, ply);
    b[to] = 0;
    b[from] = piece;
    m.c.forEach((x, i) => {
      b[x] = taken[i];
    });
    h1 = o1;
    h2 = o2;
    return v;
  }

  function negamax(s: Side, depth: number, alpha: number, beta: number, ply: number): number {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) throw 0;
    const slot = h1 & (SIZE - 1),
      e = tt[slot];
    const hit = e && e.k1 === h1 && e.k2 === h2 ? e : undefined;
    // Win scores depend on ply, so they are never reused.
    if (hit && hit.d >= depth && depth > 0 && Math.abs(hit.v) < WIN / 2) {
      if (hit.f === 0 || (hit.f === 1 && hit.v >= beta) || (hit.f === 2 && hit.v <= alpha)) return hit.v;
    }
    const moves = gen(b, s);
    if (!moves.length) return -WIN + ply;
    if (depth <= 0 && (!moves[0].c.length || ply > 30)) return s * ev(b);

    const order = moves.map((_, i) => i);
    order.sort((x, y) => moves[y].c.length - moves[x].c.length);
    if (hit && hit.best < moves.length) {
      order.splice(order.indexOf(hit.best), 1);
      order.unshift(hit.best);
    }

    const a0 = alpha,
      k1 = h1,
      k2 = h2;
    let best = -1e9,
      bi = 0;
    for (const i of order) {
      const v = search(moves[i], s, depth - 1, alpha, beta, ply + 1);
      if (v > best) {
        best = v;
        bi = i;
      }
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    tt[slot] = { k1, k2, d: depth, v: best, f: best >= beta ? 1 : best <= a0 ? 2 : 0, best: bi };
    return best;
  }

  const root = gen(b, side);
  let move = root[0],
    depth = 0;
  if (root.length === 1) return { move, depth };
  for (let d = 1; d <= maxDepth; d++) {
    try {
      let bv = -1e9,
        bm = root[0];
      for (const m of root) {
        const v = search(m, side, d - 1, bv, 1e9, 1);
        if (v > bv) {
          bv = v;
          bm = m;
        }
      }
      move = bm;
      depth = d;
      root.splice(root.indexOf(bm), 1);
      root.unshift(bm);
      if (Math.abs(bv) > WIN / 2) break;
    } catch {
      break;
    } // time is up: the board copy is discarded
  }
  return { move, depth };
}
