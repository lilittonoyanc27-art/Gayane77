import { describe, it, expect } from 'vitest';
import { initialChess, legalMoves, makeMove, status, bestMove } from '../src/games/chessEngine';
import { initialDamas, damasMoves, applyDamas } from '../src/games/checkersEngine';
import { numberToSpanish } from '../src/core/util';
import { GAMES, JENGA_QUESTIONS, VERDADES, RETOS } from '../src/data/content';
import { QUIZ } from '../src/data/quiz';
import { WORDS, VERBS } from '../src/data/vocab';
import { CHAT } from '../src/data/phrases';
import { UI } from '../src/data/ui';
import { PEOPLE } from '../src/games/Adivina';

const hasArmenian = (s: string) => /[Ա-֏]/.test(s);

describe('chess engine', () => {
  it('has 20 opening moves', () => {
    expect(legalMoves(initialChess()).length).toBe(20);
  });
  it('detects fool’s mate', () => {
    let s = initialChess();
    const play = (from: string, to: string) => {
      const sq = (x: string) => (8 - +x[1]) * 8 + (x.charCodeAt(0) - 97);
      const m = legalMoves(s).find((mm) => mm.from === sq(from) && mm.to === sq(to));
      expect(m).toBeTruthy();
      s = makeMove(s, m!);
    };
    play('f2', 'f3');
    play('e7', 'e5');
    play('g2', 'g4');
    play('d8', 'h4');
    expect(status(s)).toBe('mate');
  });
  it('perft depth 2 = 400', () => {
    const s = initialChess();
    let n = 0;
    for (const m of legalMoves(s)) n += legalMoves(makeMove(s, m)).length;
    expect(n).toBe(400);
  });
  it('AI finds a move', () => {
    expect(bestMove(initialChess(), 2)).toBeTruthy();
  });
});

describe('damas engine', () => {
  it('opening has 7 moves', () => {
    expect(damasMoves(initialDamas()).length).toBe(7);
  });
  it('capture is mandatory', () => {
    const s = initialDamas();
    s.b = Array(64).fill('');
    s.b[5 * 8 + 2] = 'w';
    s.b[4 * 8 + 3] = 'b';
    s.b[7 * 8 + 0] = 'w';
    const ms = damasMoves(s);
    expect(ms.every((m) => m.caps.length === 1)).toBe(true);
    const ns = applyDamas(s, ms[0]);
    expect(ns.b[4 * 8 + 3]).toBe('');
  });
});

describe('content', () => {
  it('numbers in Spanish', () => {
    expect(numberToSpanish(200)).toBe('doscientos');
    expect(numberToSpanish(1250)).toBe('mil doscientos cincuenta');
    expect(numberToSpanish(21)).toBe('veintiuno');
    expect(numberToSpanish(100)).toBe('cien');
  });
  it('12 games with rules', () => {
    expect(GAMES.length).toBe(12);
    GAMES.forEach((g) => {
      expect(g.rules.length).toBeGreaterThan(3);
      g.rules.forEach((r) => expect(hasArmenian(r.hy)).toBe(true));
    });
  });
  it('every phrase has an Armenian translation', () => {
    const all = [...JENGA_QUESTIONS, ...VERDADES, ...RETOS, ...Object.values(CHAT).flat()];
    all.forEach((p) => expect(hasArmenian(p.hy), p.es).toBe(true));
    QUIZ.forEach((q) => expect(hasArmenian(q.hy), q.q).toBe(true));
    WORDS.forEach((w) => expect(hasArmenian(w.hy), w.es).toBe(true));
    VERBS.forEach((v) => v.hyForms.forEach((h) => expect(hasArmenian(h), v.inf).toBe(true)));
    Object.entries(UI).forEach(([k, v]) => expect(hasArmenian(v), k).toBe(true));
  });
  it('no Russian text in game data', () => {
    const blob = JSON.stringify([GAMES, QUIZ, WORDS, CHAT, UI, JENGA_QUESTIONS, VERDADES, RETOS]);
    expect(/[а-яё]/i.test(blob)).toBe(false);
  });
  it('quiz answers are valid', () => {
    QUIZ.forEach((q) => expect(q.options[q.answer]).toBeTruthy());
    expect(QUIZ.filter((q) => q.level === 'A1').length).toBeGreaterThan(10);
  });
  it('24 unique characters for Adivina', () => {
    expect(PEOPLE.length).toBe(24);
    const keys = PEOPLE.map((p) => JSON.stringify({ ...p, name: '' }));
    expect(new Set(keys).size).toBe(24);
  });
});
