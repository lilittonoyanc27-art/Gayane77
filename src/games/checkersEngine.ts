// Spanish draughts (damas): men move & capture forward, flying kings,
// mandatory capture of the maximum number of pieces.

export type DColor = 'w' | 'b';
export interface DState {
  b: string[]; // 'w','b' men; 'W','B' kings; '' empty. index = row*8+col, row 0 = top (black side)
  turn: DColor;
  quiet: number; // moves without capture (draw after 50 king moves)
}
export interface DMove {
  path: number[];
  caps: number[];
}

const dark = (r: number, c: number) => (r + c) % 2 === 1;
export function initialDamas(): DState {
  const b = Array(64).fill('');
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      if (!dark(r, c)) continue;
      if (r < 3) b[r * 8 + c] = 'b';
      if (r > 4) b[r * 8 + c] = 'w';
    }
  return { b, turn: 'w', quiet: 0 };
}

const own = (p: string, col: DColor) => p !== '' && p.toLowerCase() === col;
const on = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

function captures(s: DState, from: number, piece: string, board: string[], taken: number[]): DMove[] {
  const col = piece.toLowerCase() as DColor;
  const king = piece === piece.toUpperCase();
  const fwd = col === 'w' ? -1 : 1;
  const r = from >> 3;
  const c = from & 7;
  const res: DMove[] = [];
  for (const [dr, dc] of DIRS) {
    if (!king && dr !== fwd) continue;
    if (king) {
      let rr = r + dr;
      let cc = c + dc;
      while (on(rr, cc) && !board[rr * 8 + cc]) {
        rr += dr;
        cc += dc;
      }
      if (!on(rr, cc)) continue;
      const mid = rr * 8 + cc;
      if (own(board[mid], col) || taken.includes(mid) || !board[mid]) continue;
      let lr = rr + dr;
      let lc = cc + dc;
      while (on(lr, lc) && !board[lr * 8 + lc]) {
        const land = lr * 8 + lc;
        const nb = board.slice();
        nb[from] = '';
        nb[land] = piece;
        const more = captures(s, land, piece, nb, [...taken, mid]);
        if (more.length) more.forEach((m) => res.push({ path: [from, ...m.path], caps: [mid, ...m.caps] }));
        else res.push({ path: [from, land], caps: [mid] });
        lr += dr;
        lc += dc;
      }
    } else {
      const mr = r + dr;
      const mc = c + dc;
      const lr = r + 2 * dr;
      const lc = c + 2 * dc;
      if (!on(lr, lc)) continue;
      const mid = mr * 8 + mc;
      const land = lr * 8 + lc;
      if (!board[mid] || own(board[mid], col) || taken.includes(mid) || board[land]) continue;
      const nb = board.slice();
      nb[from] = '';
      nb[land] = piece;
      const more = captures(s, land, piece, nb, [...taken, mid]);
      if (more.length) more.forEach((m) => res.push({ path: [from, ...m.path], caps: [mid, ...m.caps] }));
      else res.push({ path: [from, land], caps: [mid] });
    }
  }
  return res;
}

export function damasMoves(s: DState): DMove[] {
  const caps: DMove[] = [];
  const quiet: DMove[] = [];
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!own(p, s.turn)) continue;
    caps.push(...captures(s, i, p, s.b, []));
    const king = p === p.toUpperCase();
    const fwd = s.turn === 'w' ? -1 : 1;
    const r = i >> 3;
    const c = i & 7;
    for (const [dr, dc] of DIRS) {
      if (!king && dr !== fwd) continue;
      let rr = r + dr;
      let cc = c + dc;
      while (on(rr, cc) && !s.b[rr * 8 + cc]) {
        quiet.push({ path: [i, rr * 8 + cc], caps: [] });
        if (!king) break;
        rr += dr;
        cc += dc;
      }
    }
  }
  if (caps.length) {
    const max = Math.max(...caps.map((m) => m.caps.length));
    return caps.filter((m) => m.caps.length === max);
  }
  return quiet;
}

export function applyDamas(s: DState, m: DMove): DState {
  const b = s.b.slice();
  const from = m.path[0];
  const to = m.path[m.path.length - 1];
  let p = b[from];
  b[from] = '';
  m.caps.forEach((c) => (b[c] = ''));
  const row = to >> 3;
  if (p === 'w' && row === 0) p = 'W';
  if (p === 'b' && row === 7) p = 'B';
  b[to] = p;
  return { b, turn: s.turn === 'w' ? 'b' : 'w', quiet: m.caps.length ? 0 : s.quiet + 1 };
}

function evalD(s: DState) {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!p) continue;
    const r = i >> 3;
    let x = p === p.toUpperCase() ? 300 : 100;
    if (p === 'w') x += (7 - r) * 4;
    if (p === 'b') x += r * 4;
    v += p.toLowerCase() === 'w' ? x : -x;
  }
  return s.turn === 'w' ? v : -v;
}

function nm(s: DState, d: number, a: number, b: number): number {
  const ms = damasMoves(s);
  if (!ms.length) return -10000 - d;
  if (d === 0) return evalD(s);
  let best = -Infinity;
  for (const m of ms) {
    const v = -nm(applyDamas(s, m), d - 1, -b, -a);
    if (v > best) best = v;
    if (v > a) a = v;
    if (a >= b) break;
  }
  return best;
}

export function bestDamas(s: DState, level: number): DMove | null {
  const ms = damasMoves(s);
  if (!ms.length) return null;
  const depth = [1, 3, 5][level];
  const noise = [60, 15, 2][level];
  let best = ms[0];
  let bv = -Infinity;
  for (const m of ms) {
    const v = -nm(applyDamas(s, m), depth - 1, -Infinity, Infinity) + Math.random() * noise;
    if (v > bv) {
      bv = v;
      best = m;
    }
  }
  return best;
}

export function damasStatus(s: DState): 'play' | 'win' | 'draw' {
  if (!damasMoves(s).length) return 'win'; // side to move lost
  if (s.quiet >= 50) return 'draw';
  return 'play';
}
