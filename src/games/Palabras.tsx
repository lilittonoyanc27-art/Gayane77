import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es, popTranslation } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { normalize, pick, shuffle } from '../core/util';
import { PlayerChip } from '../ui/common';
import { hyN } from '../core/names';
import { WORDS, VERBS, SYNONYMS, ANTONYMS, CATEGORIES, type CatId } from '../data/vocab';

const SIZE = 11;
const CENTER = 5;
const VALUES: Record<string, number> = {
  A: 1, E: 1, O: 1, I: 1, S: 1, N: 1, R: 1, L: 1, U: 1, T: 1, D: 2, G: 2, C: 3, B: 3, M: 3, P: 3,
  H: 4, F: 4, V: 4, Y: 4, Q: 5, J: 8, Ñ: 8, X: 8, Z: 10,
};
const DIST: Record<string, number> = {
  A: 12, E: 12, O: 9, I: 6, S: 6, N: 5, R: 5, L: 4, U: 5, T: 4, D: 5, G: 2, C: 4, B: 2, M: 2, P: 2,
  H: 2, F: 1, V: 1, Y: 1, Q: 1, J: 1, Ñ: 1, X: 1, Z: 1,
};

const EXTRA: [string, string][] = [
  ['casa', 'տուն'], ['luz', 'լույս'], ['rey', 'թագավոր'], ['sal', 'աղ'], ['mes', 'ամիս'], ['año', 'տարի'], ['día', 'օր'],
  ['mano', 'ձեռք'], ['ojo', 'աչք'], ['pie', 'ոտք'], ['boca', 'բերան'], ['nariz', 'քիթ'], ['amigo', 'ընկեր'], ['amiga', 'ընկերուհի'],
  ['rosa', 'վարդ'], ['oro', 'ոսկի'], ['plata', 'արծաթ'], ['rojo', 'կարմիր'], ['azul', 'կապույտ'], ['verde', 'կանաչ'], ['gris', 'մոխրագույն'],
  ['mesa', 'սեղան'], ['silla', 'աթոռ'], ['libro', 'գիրք'], ['carta', 'նամակ, քարտ'], ['dado', 'զառ'], ['juego', 'խաղ'], ['ficha', 'խաղաքար'],
  ['torre', 'աշտարակ'], ['reina', 'թագուհի'], ['hola', 'բարև'], ['uno', 'մեկ'], ['dos', 'երկու'], ['tres', 'երեք'], ['seis', 'վեց'],
  ['diez', 'տասը'], ['paz', 'խաղաղություն'], ['gol', 'գոլ'], ['red', 'ցանց'], ['sed', 'ծարավ'], ['ola', 'ալիք'], ['ala', 'թև'],
  ['oca', 'սագ'], ['nido', 'բույն'], ['lana', 'բուրդ'], ['seda', 'մետաքս'], ['idea', 'գաղափար'], ['cena', 'ընթրիք'], ['tarde', 'երեկո'],
  ['mamá', 'մայրիկ'], ['papá', 'հայրիկ'], ['bebé', 'փոքրիկ'], ['niña', 'աղջնակ'], ['niño', 'տղա'], ['tío', 'քեռի, հորեղբայր'], ['tía', 'մորաքույր, հորաքույր'],
  ['nota', 'նոտա, գնահատական'], ['solo', 'միայն, մենակ'], ['mapa', 'քարտեզ'], ['tren', 'գնացք'], ['nube', 'ամպ'], ['nieta', 'թոռնուհի'],
  ['cine', 'կինո'], ['arte', 'արվեստ'], ['risa', 'ծիծաղ'], ['lira', 'քնար'], ['dama', 'տիկին, շաշկու թագուհի'], ['gorra', 'կեպի'],
  ['menta', 'անանուխ'], ['limón', 'կիտրոն'], ['pera', 'տանձ'], ['sopa', 'ապուր'], ['dulce', 'քաղցր'], ['rico', 'համեղ, հարուստ'],
  ['alto', 'բարձր'], ['bajo', 'ցածր'], ['nuevo', 'նոր'], ['viejo', 'հին'], ['gato', 'կատու'], ['ratón', 'մուկ'], ['loro', 'թութակ'],
];

interface DictEntry {
  es: string;
  hy: string;
  cat?: CatId;
}

function buildDict() {
  const m = new Map<string, DictEntry>();
  const add = (es: string, hy: string, cat?: CatId) => {
    if (es.includes(' ')) return;
    const k = normalize(es).toUpperCase();
    if (k.length < 2 || k.length > SIZE) return;
    if (!/^[A-ZÑ]+$/.test(k)) return;
    if (!m.has(k)) m.set(k, { es, hy, cat });
    else if (cat && !m.get(k)!.cat) m.get(k)!.cat = cat;
  };
  WORDS.forEach((w) => add(w.es, w.hy, w.cat));
  VERBS.forEach((v) => {
    add(v.inf, v.hy);
    v.forms.forEach((f, i) => add(f, v.hyForms[i]));
  });
  [...SYNONYMS, ...ANTONYMS].forEach((p) => {
    add(p.a, p.aHy);
    add(p.b, p.bHy);
  });
  EXTRA.forEach(([es, hy]) => add(es, hy));
  return m;
}

type Cell = { ch: string; owner: number } | null;
type Prem = 'TW' | 'DW' | 'TL' | 'DL' | null;

const PREM = new Map<string, Prem>();
{
  const sym = (r: number, c: number, p: Prem) =>
    [[r, c], [c, r], [SIZE - 1 - r, c], [r, SIZE - 1 - c], [SIZE - 1 - r, SIZE - 1 - c], [c, SIZE - 1 - r], [SIZE - 1 - c, r], [SIZE - 1 - c, SIZE - 1 - r]].forEach(([a, b]) => PREM.set(`${a},${b}`, p));
  sym(0, 0, 'TW');
  sym(0, 5, 'TW');
  [1, 2, 3].forEach((k) => sym(k, k, 'DW'));
  sym(1, 5, 'TL');
  [[0, 3], [4, 4], [2, 5]].forEach(([a, b]) => sym(a, b, 'DL'));
}
function premium(r: number, c: number): Prem {
  if (r === CENTER && c === CENTER) return 'DW';
  return PREM.get(`${r},${c}`) ?? null;
}

interface Move {
  tiles: { r: number; c: number; ch: string }[];
  score: number;
  words: string[];
}

function lineWord(board: Cell[][], pend: Map<string, string>, r: number, c: number, dr: number, dc: number) {
  const get = (rr: number, cc: number) => (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE ? null : board[rr][cc]?.ch ?? pend.get(`${rr},${cc}`) ?? null);
  let sr = r;
  let sc = c;
  while (get(sr - dr, sc - dc)) {
    sr -= dr;
    sc -= dc;
  }
  const cells: { r: number; c: number; ch: string; isNew: boolean }[] = [];
  let rr = sr;
  let cc = sc;
  while (get(rr, cc)) {
    cells.push({ r: rr, c: cc, ch: get(rr, cc)!, isNew: !board[rr][cc] });
    rr += dr;
    cc += dc;
  }
  return cells;
}

function scoreWord(cells: { r: number; c: number; ch: string; isNew: boolean }[]) {
  let sum = 0;
  let mult = 1;
  for (const x of cells) {
    let v = VALUES[x.ch] ?? 0;
    if (x.isNew) {
      const p = premium(x.r, x.c);
      if (p === 'DL') v *= 2;
      if (p === 'TL') v *= 3;
      if (p === 'DW') mult *= 2;
      if (p === 'TW') mult *= 3;
    }
    sum += v;
  }
  return sum * mult;
}

/** Validate a placement. Returns the move with score or an error phrase. */
function evaluate(board: Cell[][], tiles: { r: number; c: number; ch: string }[], dict: Map<string, DictEntry>, first: boolean): Move | Phrase {
  if (!tiles.length) return { es: 'Coloca alguna letra en el tablero.', hy: 'Տեղադրիր որևէ տառ խաղատախտակին։' };
  const sameRow = tiles.every((t) => t.r === tiles[0].r);
  const sameCol = tiles.every((t) => t.c === tiles[0].c);
  if (!sameRow && !sameCol) return { es: 'Las letras deben estar en una línea recta.', hy: 'Տառերը պետք է լինեն մեկ ուղիղ գծի վրա։' };
  const pend = new Map(tiles.map((t) => [`${t.r},${t.c}`, t.ch]));
  const horiz = tiles.length > 1 ? sameRow : (() => {
    const t = tiles[0];
    const h = lineWord(board, pend, t.r, t.c, 0, 1).length;
    const v = lineWord(board, pend, t.r, t.c, 1, 0).length;
    return h >= v;
  })();
  const [dr, dc] = horiz ? [0, 1] : [1, 0];
  const main = lineWord(board, pend, tiles[0].r, tiles[0].c, dr, dc);
  if (!tiles.every((t) => main.some((m) => m.r === t.r && m.c === t.c))) return { es: 'No puede haber huecos entre las letras.', hy: 'Տառերի միջև բացատներ չպետք է լինեն։' };
  if (main.length < 2) return { es: 'La palabra debe tener al menos dos letras.', hy: 'Բառը պետք է ունենա առնվազն երկու տառ։' };
  if (first) {
    if (!main.some((m) => m.r === CENTER && m.c === CENTER)) return { es: 'La primera palabra debe pasar por la estrella.', hy: 'Առաջին բառը պետք է անցնի աստղի վրայով։' };
  } else {
    const touches = tiles.some((t) =>
      [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => board[t.r + a]?.[t.c + b]),
    );
    if (!touches) return { es: 'La palabra debe cruzarse con otra del tablero.', hy: 'Բառը պետք է հատվի խաղատախտակի մեկ այլ բառի հետ։' };
  }
  const words = [main];
  for (const t of tiles) {
    const cross = lineWord(board, pend, t.r, t.c, dc, dr);
    if (cross.length >= 2) words.push(cross);
  }
  for (const w of words) {
    const s = w.map((x) => x.ch).join('');
    if (!dict.has(s)) return { es: `«${s}» no está en el diccionario del club.`, hy: `«${s}» բառը ակումբի բառարանում չկա։` };
  }
  let score = words.reduce((a, w) => a + scoreWord(w), 0);
  if (tiles.length === 7) score += 30;
  return { tiles, score, words: words.map((w) => w.map((x) => x.ch).join('')) };
}

function findMoves(board: Cell[][], rack: string[], dict: Map<string, DictEntry>, first: boolean, limit = 400): Move[] {
  const out: Move[] = [];
  const keys = shuffle([...dict.keys()]);
  for (const word of keys) {
    if (word.length > 8) continue;
    for (const horiz of [true, false]) {
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const er = horiz ? r : r + word.length - 1;
          const ec = horiz ? c + word.length - 1 : c;
          if (er >= SIZE || ec >= SIZE) continue;
          // cell before / after must be empty
          const br = horiz ? r : r - 1;
          const bc = horiz ? c - 1 : c;
          const ar = horiz ? r : er + 1;
          const ac = horiz ? ec + 1 : c;
          if (board[br]?.[bc] || board[ar]?.[ac]) continue;
          const need = rack.slice();
          const tiles: { r: number; c: number; ch: string }[] = [];
          let ok = true;
          let usesBoard = false;
          for (let i = 0; i < word.length; i++) {
            const rr = horiz ? r : r + i;
            const cc = horiz ? c + i : c;
            const cell = board[rr][cc];
            if (cell) {
              if (cell.ch !== word[i]) {
                ok = false;
                break;
              }
              usesBoard = true;
            } else {
              const k = need.indexOf(word[i]);
              if (k < 0) {
                ok = false;
                break;
              }
              need.splice(k, 1);
              tiles.push({ r: rr, c: cc, ch: word[i] });
            }
          }
          if (!ok || !tiles.length || (!first && !usesBoard && !tiles.some((t) => [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => board[t.r + a]?.[t.c + b])))) continue;
          const m = evaluate(board, tiles, dict, first);
          if ('score' in m) {
            out.push(m);
            if (out.length >= limit) return out;
          }
        }
      }
    }
  }
  return out;
}

export default function Palabras(props: GameProps) {
  const [cat, setCat] = useState<CatId | null>(null);
  if (!cat)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Categoría" />
        </h3>
        <div className="mode-grid">
          {CATEGORIES.map((c) => (
            <button key={c.id} className="mode-card" onClick={() => setCat(c.id)}>
              <span className="big-emoji">{c.emoji}</span>
              <Es t={c.es} hy={c.hy} />
            </button>
          ))}
        </div>
      </div>
    );
  return <PalabrasGame {...props} cat={cat} />;
}

function PalabrasGame({ players: allPlayers, quick, onFinish, cat }: GameProps & { cat: CatId }) {
  const players = allPlayers.slice(0, 3);
  const n = players.length;
  const dict = useMemo(buildDict, []);
  const catWords = useMemo(() => [...dict.entries()].filter(([k, v]) => v.cat === cat && k.length <= 7).map(([k]) => k), [dict, cat]);
  const maxRounds = quick ? 5 : 9;
  const [board, setBoard] = useState<Cell[][]>(() => [...Array(SIZE)].map(() => Array(SIZE).fill(null)));
  const bagRef = useRef<string[]>(shuffle(Object.entries(DIST).flatMap(([l, k]) => Array(k).fill(l))));
  const drawLetters = (rack: string[], human: boolean) => {
    const out = rack.slice();
    const bag = bagRef.current;
    if (human && out.length < 7 && Math.random() < 0.8) {
      // help: seed letters of a category word
      const w = pick(catWords.filter((x) => x.length <= 7 - Math.max(0, out.length - 2))) ?? '';
      for (const ch of w) {
        if (out.length >= 7) break;
        const k = bag.indexOf(ch);
        if (k >= 0 && !out.includes(ch)) out.push(bag.splice(k, 1)[0]);
      }
    }
    while (out.length < 7 && bag.length) out.push(bag.pop()!);
    return out;
  };
  const [racks, setRacks] = useState<string[][]>(() => players.map((p) => drawLetters([], p.kind === 'human')));
  const [scores, setScores] = useState<number[]>(players.map(() => 0));
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [pending, setPending] = useState<{ r: number; c: number; ch: string; ri: number }[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [msg, setMsg] = useState<Phrase | null>({ es: 'Forma palabras con tus letras. ¡La primera pasa por la estrella!', hy: 'Կազմիր բառեր քո տառերով։ Առաջինը անցնում է աստղի վրայով։' });
  const [passes, setPasses] = useState(0);
  const [over, setOver] = useState(false);
  const [lastWords, setLastWords] = useState<DictEntry[]>([]);
  const first = board.every((row) => row.every((c) => !c));
  const cur = players[turn];
  const friend = (ex?: number) => players.find((p, i) => p.kind === 'ai' && i !== ex)?.charId ?? 'martina';

  const meaning = (k: string) => dict.get(k);

  function nextTurn(np = passes) {
    setPending([]);
    setSel(null);
    const nt = (turn + 1) % n;
    const nr = nt === 0 ? round + 1 : round;
    if (np >= n * 2 || nr > maxRounds || (bagRef.current.length === 0 && racks.some((r) => r.length === 0))) return finish();
    setRound(nr);
    setTurn(nt);
  }

  function finish() {
    setOver(true);
    const g = players.findIndex((p) => p.id === 'gayane');
    const res: Record<string, number> = {};
    players.forEach((p, i) => (res[p.id] = scores[i]));
    const ranking = [...players.keys()].sort((a, b) => scores[b] - scores[a]);
    const won = ranking[0] === g && scores[g] > (scores[ranking[1]] ?? -1);
    sfx(won ? 'win' : 'lose');
    say(friend(), won ? 'youWin' : 'encourage');
    setTimeout(() => onFinish({ winnerId: players[ranking[0]].id, scores: res, gayaneScore: scores[g], gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }), 2200);
  }

  function commit(pi: number, m: Move, usedIdx?: number[]) {
    const nb = board.map((row) => row.slice());
    m.tiles.forEach((t) => (nb[t.r][t.c] = { ch: t.ch, owner: pi }));
    setBoard(nb);
    let rack = racks[pi].slice();
    if (usedIdx) rack = rack.filter((_, i) => !usedIdx.includes(i));
    else m.tiles.forEach((t) => rack.splice(rack.indexOf(t.ch), 1));
    rack = drawLetters(rack, players[pi].kind === 'human');
    setRacks((rs) => rs.map((r, i) => (i === pi ? rack : r)));
    const bonus = m.words.some((w) => dict.get(w)?.cat === cat) ? 10 : 0;
    setScores((s) => s.map((v, i) => (i === pi ? v + m.score + bonus : v)));
    const entries = m.words.map((w) => dict.get(w)!).filter(Boolean);
    setLastWords(entries);
    const main = entries[0];
    setMsg({
      es: `${players[pi].name}: «${main.es}» (+${m.score + bonus})${bonus ? ' ¡Palabra de la categoría!' : ''}`,
      hy: `«${main.es}» — ${main.hy} (+${m.score + bonus})${bonus ? ' Կատեգորիայի բառ է։' : ''}`,
    });
    sfx('good');
    setPasses(0);
  }

  function place() {
    const m = evaluate(board, pending, dict, first);
    if (!('score' in m)) {
      setMsg(m);
      sfx('bad');
      say(friend(), 'almost', { chance: 0.4 });
      return;
    }
    commit(turn, m, pending.map((p) => p.ri));
    say(friend(), m.score >= 15 ? 'goodMove' : 'interesting', { chance: 0.6 });
    nextTurn(0);
  }

  function check() {
    if (!pending.length) return;
    const sorted = pending.slice().sort((a, b) => a.r - b.r || a.c - b.c);
    const pend = new Map(pending.map((t) => [`${t.r},${t.c}`, t.ch]));
    const horiz = sorted.length > 1 ? sorted[0].r === sorted[1].r : lineWord(board, pend, sorted[0].r, sorted[0].c, 0, 1).length >= 2;
    const w = lineWord(board, pend, sorted[0].r, sorted[0].c, horiz ? 0 : 1, horiz ? 1 : 0).map((x) => x.ch).join('');
    const e = meaning(w);
    setMsg(e ? { es: `Sí, «${e.es}» existe.`, hy: `Այո, «${e.es}» բառը կա․ ${e.hy}` } : { es: `«${w}» no está en el diccionario del club.`, hy: `«${w}» բառը ակումբի բառարանում չկա։` });
    sfx(e ? 'good' : 'bad');
  }

  function hint() {
    const ms = findMoves(board, racks[turn], dict, first, 60).sort((a, b) => b.score - a.score);
    if (!ms.length) return setMsg({ es: 'No veo ninguna palabra. Prueba a cambiar letras.', hy: 'Ոչ մի բառ չեմ տեսնում։ Փորձիր փոխել տառերը։' });
    const w = dict.get(ms[0].words[0])!;
    setMsg({ es: `Pista: empieza por «${ms[0].words[0][0]}» y tiene ${ms[0].words[0].length} letras.`, hy: `Հուշում․ սկսվում է «${ms[0].words[0][0]}» տառով և ունի ${ms[0].words[0].length} տառ (${w.hy})։` });
  }

  function swap() {
    const bag = bagRef.current;
    const old = racks[turn];
    bag.push(...old);
    bagRef.current = shuffle(bag);
    const nr = drawLetters([], true);
    setRacks((rs) => rs.map((r, i) => (i === turn ? nr : r)));
    setMsg({ es: 'Has cambiado tus letras.', hy: 'Փոխեցիր տառերդ։' });
    nextTurn(passes + 1);
    setPasses((p) => p + 1);
  }

  // AI
  useEffect(() => {
    if (over || cur.kind !== 'ai') return;
    const t = setTimeout(() => {
      const ms = findMoves(board, racks[turn], dict, first).sort((a, b) => b.score - a.score);
      if (!ms.length) {
        say(cur.charId!, 'thinking', { chance: 0.5 });
        setMsg({ es: `${cur.name} pasa.`, hy: `${hyN(cur)} բաց է թողնում։` });
        const np = passes + 1;
        setPasses(np);
        nextTurn(np);
        return;
      }
      const m = ms[Math.min(ms.length - 1, Math.floor(Math.random() * Math.min(4, ms.length)))];
      commit(turn, m);
      say(cur.charId!, m.score >= 15 ? 'iWin' : 'myTurn', { chance: 0.3 });
      nextTurn(0);
    }, 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, over]);

  const humanTurn = cur.kind === 'human' && !over;
  const viewer = cur.kind === 'human' ? turn : players.findIndex((p) => p.kind === 'human');
  const rack = racks[viewer] ?? [];
  const usedIdx = new Set(pending.map((p) => p.ri));

  function clickCell(r: number, c: number, el: HTMLElement) {
    const cell = board[r][c];
    if (cell) {
      // show translation of a word through this cell
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const w = lineWord(board, new Map(), r, c, dr, dc).map((x) => x.ch).join('');
        const e = w.length >= 2 ? dict.get(w) : undefined;
        if (e) return popTranslation(e.es, e.hy, el);
      }
      return;
    }
    if (!humanTurn) return;
    const pi = pending.findIndex((p) => p.r === r && p.c === c);
    if (pi >= 0) {
      setPending(pending.filter((_, i) => i !== pi));
      return;
    }
    if (sel === null) return;
    sfx('click');
    setPending([...pending, { r, c, ch: rack[sel], ri: sel }]);
    const nextSel = rack.findIndex((_, i) => i !== sel && !usedIdx.has(i));
    setSel(nextSel >= 0 ? nextSel : null);
  }

  return (
    <div className="palabras">
      <div className="mem-top">
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className="pill">{scores[i]}</span>
          </PlayerChip>
        ))}
        <span className="pill">
          <Es t="Ronda" /> {Math.min(round, maxRounds)}/{maxRounds}
        </span>
        <span className="pill">
          <Es t={CATEGORIES.find((c) => c.id === cat)!.es} /> {CATEGORIES.find((c) => c.id === cat)!.emoji}
        </span>
      </div>
      <div className="pal-wrap">
        <div className="pal-board">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const pend = pending.find((p) => p.r === r && p.c === c);
              const pr = premium(r, c);
              return (
                <div key={`${r}-${c}`} className={`pal-cell ${pr ?? ''} ${r === CENTER && c === CENTER ? 'star' : ''}`} onClick={(e) => clickCell(r, c, e.currentTarget)}>
                  {cell ? (
                    <span className="tile placed" style={{ borderBottomColor: players[cell.owner].color }}>
                      {cell.ch}
                      <sub>{VALUES[cell.ch]}</sub>
                    </span>
                  ) : pend ? (
                    <span className="tile pending">
                      {pend.ch}
                      <sub>{VALUES[pend.ch]}</sub>
                    </span>
                  ) : (
                    <span className="prem">{r === CENTER && c === CENTER ? '★' : pr === 'TW' ? '×3' : pr === 'DW' ? '×2' : pr === 'TL' ? '3L' : pr === 'DL' ? '2L' : ''}</span>
                  )}
                </div>
              );
            }),
          )}
        </div>
        <div className="pal-side">
          {msg && (
            <div className="hint">
              <Es t={msg.es} hy={msg.hy} />
            </div>
          )}
          {lastWords.length > 0 && (
            <div className="pal-words">
              {lastWords.map((w) => (
                <div key={w.es}>
                  <Es t={w.es} hy={w.hy} />
                </div>
              ))}
            </div>
          )}
          <div className="rack">
            {rack.map((ch, i) => (
              <button key={i} className={`tile ${sel === i ? 'sel' : ''} ${usedIdx.has(i) ? 'used' : ''}`} disabled={!humanTurn || usedIdx.has(i)} onClick={() => setSel(i)}>
                {ch}
                <sub>{VALUES[ch]}</sub>
              </button>
            ))}
          </div>
          {humanTurn ? (
            <div className="pal-actions">
              <Btn t="Colocar palabra" className="primary" onClick={place} disabled={!pending.length} />
              <Btn t="Comprobar palabra" onClick={check} disabled={!pending.length} />
              <Btn t="Recoger fichas" onClick={() => setPending([])} disabled={!pending.length} />
              <Btn t="Pista" icon="💡" onClick={hint} />
              <Btn t="Cambiar letras" onClick={swap} />
              <Btn
                t="Pasar"
                onClick={() => {
                  const np = passes + 1;
                  setPasses(np);
                  nextTurn(np);
                }}
              />
            </div>
          ) : (
            <div className="hint">
              {cur.name}: <Es t="Piensa…" />
            </div>
          )}
          <p className="muted small">
            <Es t="Toca una palabra del tablero para ver su significado en armenio." hy="Հպիր խաղատախտակի բառին՝ դրա հայերեն նշանակությունը տեսնելու համար։" />
          </p>
        </div>
      </div>
    </div>
  );
}
