// Compact chess engine: legal move generation (castling, en passant, promotion),
// check / mate / stalemate detection and alpha-beta search.

export type Color = 'w' | 'b';
export interface ChessState {
  b: string[]; // 64 squares, '' empty, 'PNBRQK' white, 'pnbrqk' black; index = row*8+col, row 0 = black back rank
  turn: Color;
  castle: { K: boolean; Q: boolean; k: boolean; q: boolean };
  ep: number;
  half: number;
}
export interface CMove {
  from: number;
  to: number;
  promo?: string;
  capture?: string;
  ep?: boolean;
  castle?: 'K' | 'Q';
}

export function initialChess(): ChessState {
  const back = 'rnbqkbnr';
  const b: string[] = Array(64).fill('');
  for (let c = 0; c < 8; c++) {
    b[c] = back[c];
    b[8 + c] = 'p';
    b[48 + c] = 'P';
    b[56 + c] = back[c].toUpperCase();
  }
  return { b, turn: 'w', castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0 };
}

export const colorOf = (p: string): Color | null => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
const rc = (i: number) => [i >> 3, i & 7];
const on = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function attacked(s: ChessState, sq: number, by: Color): boolean {
  const [r, c] = rc(sq);
  const b = s.b;
  const is = (i: number, t: string) => b[i] === (by === 'w' ? t.toUpperCase() : t);
  // pawns
  const pr = by === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) if (on(pr, c + dc) && is(pr * 8 + c + dc, 'p')) return true;
  for (const [dr, dc] of KN) if (on(r + dr, c + dc) && is((r + dr) * 8 + c + dc, 'n')) return true;
  for (const [dr, dc] of KG) if (on(r + dr, c + dc) && is((r + dr) * 8 + c + dc, 'k')) return true;
  for (const [dr, dc] of DIAG) {
    let rr = r + dr;
    let cc = c + dc;
    while (on(rr, cc)) {
      const p = b[rr * 8 + cc];
      if (p) {
        if (is(rr * 8 + cc, 'b') || is(rr * 8 + cc, 'q')) return true;
        break;
      }
      rr += dr;
      cc += dc;
    }
  }
  for (const [dr, dc] of ORTH) {
    let rr = r + dr;
    let cc = c + dc;
    while (on(rr, cc)) {
      const p = b[rr * 8 + cc];
      if (p) {
        if (is(rr * 8 + cc, 'r') || is(rr * 8 + cc, 'q')) return true;
        break;
      }
      rr += dr;
      cc += dc;
    }
  }
  return false;
}

export function kingSq(s: ChessState, col: Color) {
  return s.b.indexOf(col === 'w' ? 'K' : 'k');
}

export function inCheck(s: ChessState, col: Color = s.turn) {
  return attacked(s, kingSq(s, col), col === 'w' ? 'b' : 'w');
}

function pseudo(s: ChessState): CMove[] {
  const out: CMove[] = [];
  const me = s.turn;
  const them: Color = me === 'w' ? 'b' : 'w';
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!p || colorOf(p) !== me) continue;
    const t = p.toLowerCase();
    const [r, c] = rc(i);
    const push = (to: number, extra: Partial<CMove> = {}) => {
      const cap = s.b[to];
      if (t === 'p' && (to >> 3 === 0 || to >> 3 === 7)) {
        for (const pr of ['q', 'r', 'b', 'n']) out.push({ from: i, to, promo: me === 'w' ? pr.toUpperCase() : pr, capture: cap || undefined, ...extra });
      } else out.push({ from: i, to, capture: cap || undefined, ...extra });
    };
    if (t === 'p') {
      const dir = me === 'w' ? -1 : 1;
      const start = me === 'w' ? 6 : 1;
      if (on(r + dir, c) && !s.b[(r + dir) * 8 + c]) {
        push((r + dir) * 8 + c);
        if (r === start && !s.b[(r + 2 * dir) * 8 + c]) push((r + 2 * dir) * 8 + c);
      }
      for (const dc of [-1, 1]) {
        if (!on(r + dir, c + dc)) continue;
        const to = (r + dir) * 8 + c + dc;
        if (s.b[to] && colorOf(s.b[to]) === them) push(to);
        if (to === s.ep) out.push({ from: i, to, ep: true, capture: me === 'w' ? 'p' : 'P' });
      }
    } else if (t === 'n' || t === 'k') {
      for (const [dr, dc] of t === 'n' ? KN : KG) {
        if (!on(r + dr, c + dc)) continue;
        const to = (r + dr) * 8 + c + dc;
        if (!s.b[to] || colorOf(s.b[to]) === them) push(to);
      }
      if (t === 'k') {
        const row = me === 'w' ? 7 : 0;
        if (i === row * 8 + 4 && !inCheck(s, me)) {
          const kSide = me === 'w' ? s.castle.K : s.castle.k;
          const qSide = me === 'w' ? s.castle.Q : s.castle.q;
          if (kSide && !s.b[row * 8 + 5] && !s.b[row * 8 + 6] && !attacked(s, row * 8 + 5, them) && !attacked(s, row * 8 + 6, them))
            out.push({ from: i, to: row * 8 + 6, castle: 'K' });
          if (qSide && !s.b[row * 8 + 3] && !s.b[row * 8 + 2] && !s.b[row * 8 + 1] && !attacked(s, row * 8 + 3, them) && !attacked(s, row * 8 + 2, them))
            out.push({ from: i, to: row * 8 + 2, castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, dc] of dirs) {
        let rr = r + dr;
        let cc = c + dc;
        while (on(rr, cc)) {
          const to = rr * 8 + cc;
          if (s.b[to]) {
            if (colorOf(s.b[to]) === them) push(to);
            break;
          }
          push(to);
          rr += dr;
          cc += dc;
        }
      }
    }
  }
  return out;
}

export function makeMove(s: ChessState, m: CMove): ChessState {
  const b = s.b.slice();
  const p = b[m.from];
  const me = s.turn;
  b[m.to] = m.promo ?? p;
  b[m.from] = '';
  if (m.ep) b[m.to + (me === 'w' ? 8 : -8)] = '';
  if (m.castle) {
    const row = me === 'w' ? 7 : 0;
    if (m.castle === 'K') {
      b[row * 8 + 5] = b[row * 8 + 7];
      b[row * 8 + 7] = '';
    } else {
      b[row * 8 + 3] = b[row * 8];
      b[row * 8] = '';
    }
  }
  const castle = { ...s.castle };
  if (p === 'K') castle.K = castle.Q = false;
  if (p === 'k') castle.k = castle.q = false;
  if (m.from === 63 || m.to === 63) castle.K = false;
  if (m.from === 56 || m.to === 56) castle.Q = false;
  if (m.from === 7 || m.to === 7) castle.k = false;
  if (m.from === 0 || m.to === 0) castle.q = false;
  let ep = -1;
  if (p.toLowerCase() === 'p' && Math.abs(m.to - m.from) === 16) ep = (m.to + m.from) / 2;
  const half = p.toLowerCase() === 'p' || m.capture ? 0 : s.half + 1;
  return { b, turn: me === 'w' ? 'b' : 'w', castle, ep, half };
}

export function legalMoves(s: ChessState): CMove[] {
  return pseudo(s).filter((m) => {
    const n = makeMove(s, m);
    return !inCheck(n, s.turn);
  });
}

export function status(s: ChessState): 'play' | 'mate' | 'stalemate' | 'draw' {
  const moves = legalMoves(s);
  if (!moves.length) return inCheck(s) ? 'mate' : 'stalemate';
  const pieces = s.b.filter(Boolean).map((p) => p.toLowerCase()).sort().join('');
  if (pieces === 'kk' || pieces === 'bkk' || pieces === 'kkn') return 'draw';
  if (s.half >= 100) return 'draw';
  return 'play';
}

const VAL: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const CENTER = [0, 1, 2, 3, 3, 2, 1, 0];

function evaluate(s: ChessState): number {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.b[i];
    if (!p) continue;
    const t = p.toLowerCase();
    const [r, c] = rc(i);
    let x = VAL[t];
    if (t === 'n' || t === 'b') x += (CENTER[r] + CENTER[c]) * 5;
    if (t === 'p') x += (colorOf(p) === 'w' ? 6 - r : r - 1) * 8 + (CENTER[c] > 1 ? 6 : 0);
    if (t === 'q') x += (CENTER[r] + CENTER[c]) * 2;
    if (t === 'k') x += r === 0 || r === 7 ? 10 : -10;
    v += colorOf(p) === 'w' ? x : -x;
  }
  return s.turn === 'w' ? v : -v;
}

function order(moves: CMove[]) {
  return moves.sort((a, b) => (b.capture ? VAL[b.capture.toLowerCase()] * 10 : 0) + (b.promo ? 800 : 0) - ((a.capture ? VAL[a.capture.toLowerCase()] * 10 : 0) + (a.promo ? 800 : 0)));
}

function negamax(s: ChessState, depth: number, alpha: number, beta: number): number {
  if (depth === 0) return evaluate(s);
  const moves = legalMoves(s);
  if (!moves.length) return inCheck(s) ? -100000 - depth : 0;
  let best = -Infinity;
  for (const m of order(moves)) {
    const v = -negamax(makeMove(s, m), depth - 1, -beta, -alpha);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** level: 0 easy, 1 medium, 2 hard */
export function bestMove(s: ChessState, level: number): CMove | null {
  const moves = legalMoves(s);
  if (!moves.length) return null;
  const depth = level === 0 ? 1 : level === 1 ? 2 : 3;
  const noise = level === 0 ? 120 : level === 1 ? 25 : 5;
  let best: CMove | null = null;
  let bestV = -Infinity;
  for (const m of order(moves.slice())) {
    const v = -negamax(makeMove(s, m), depth - 1, -Infinity, Infinity) + Math.random() * noise;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

export const PIECE_ES: Record<string, { es: string; hy: string }> = {
  p: { es: 'peón', hy: 'զինվոր' },
  n: { es: 'caballo', hy: 'ձի' },
  b: { es: 'alfil', hy: 'փիղ' },
  r: { es: 'torre', hy: 'նավակ' },
  q: { es: 'dama', hy: 'թագուհի' },
  k: { es: 'rey', hy: 'արքա' },
};
