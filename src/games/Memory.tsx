import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '../core/types';
import { Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { fmtTime, shuffle } from '../core/util';
import { PlayerChip, PassDevice } from '../ui/common';
import { WORDS, VERBS, SYNONYMS, ANTONYMS } from '../data/vocab';
import { bumpStat } from '../core/rewards';
import { useSettings } from '../core/store';

type MMode = 'imagen' | 'verbo' | 'sinonimos' | 'antonimos' | 'tiempos';
const MODES: { id: MMode; es: string; hy: string; emoji: string }[] = [
  { id: 'imagen', es: 'Palabra e imagen', hy: 'Բառ և նկար', emoji: '🖼️' },
  { id: 'verbo', es: 'Verbo y significado', hy: 'Բայ և նշանակություն', emoji: '🔤' },
  { id: 'sinonimos', es: 'Sinónimos', hy: 'Հոմանիշներ', emoji: '🟰' },
  { id: 'antonimos', es: 'Antónimos', hy: 'Հականիշներ', emoji: '↔️' },
  { id: 'tiempos', es: 'Presente y pasado', hy: 'Ներկա և անցյալ', emoji: '⏳' },
];
const DIFFS = [
  { id: 0, es: 'Fácil', pairs: 6 },
  { id: 1, es: 'Media', pairs: 8 },
  { id: 2, es: 'Difícil', pairs: 12 },
];

interface MCard {
  id: number;
  pair: number;
  text: string;
  hy?: string;
  big?: boolean;
  armenian?: boolean;
}

function build(mode: MMode, pairs: number): MCard[] {
  let id = 0;
  const out: MCard[] = [];
  const add = (pair: number, a: Omit<MCard, 'id' | 'pair'>, b: Omit<MCard, 'id' | 'pair'>) => {
    out.push({ id: id++, pair, ...a }, { id: id++, pair, ...b });
  };
  if (mode === 'imagen') shuffle(WORDS).slice(0, pairs).forEach((w, i) => add(i, { text: w.es, hy: w.hy }, { text: w.emoji, big: true, hy: w.hy }));
  if (mode === 'verbo') shuffle(VERBS).slice(0, pairs).forEach((v, i) => add(i, { text: v.inf, hy: v.hy }, { text: v.hy, armenian: true }));
  if (mode === 'sinonimos' || mode === 'antonimos')
    shuffle(mode === 'sinonimos' ? SYNONYMS : ANTONYMS)
      .slice(0, pairs)
      .forEach((p, i) => add(i, { text: p.a, hy: p.aHy }, { text: p.b, hy: p.bHy }));
  if (mode === 'tiempos') shuffle(VERBS).slice(0, pairs).forEach((v, i) => add(i, { text: v.forms[0], hy: v.hyForms[0] }, { text: v.forms[2], hy: v.hyForms[2] }));
  return shuffle(out);
}

export default function Memory(props: GameProps) {
  const [mode, setMode] = useState<MMode | null>(null);
  const [diff, setDiff] = useState<number | null>(props.quick ? 0 : null);
  if (!mode)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Elige el modo" />
        </h3>
        <div className="mode-grid">
          {MODES.map((m) => (
            <button key={m.id} className="mode-card" onClick={() => setMode(m.id)}>
              <span className="big-emoji">{m.emoji}</span>
              <Es t={m.es} hy={m.hy} />
            </button>
          ))}
        </div>
      </div>
    );
  if (diff === null)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Elige la dificultad" />
        </h3>
        <div className="mode-grid">
          {DIFFS.map((d) => (
            <button key={d.id} className="mode-card" onClick={() => setDiff(d.id)}>
              <Es t={d.es} />
              <span className="muted">
                {d.pairs} <Es t="Parejas" />
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  return <MemoryGame {...props} mmode={mode} diff={diff} />;
}

function MemoryGame({ players, onFinish, mmode: mode, diff }: GameProps & { mmode: MMode; diff: number }) {
  const pairsN = DIFFS[diff].pairs;
  const cards = useMemo(() => build(mode, pairsN), [mode, pairsN]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Record<number, number>>({}); // cardId -> player index
  const [turn, setTurn] = useState(0);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [handoff, setHandoff] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const seen = useRef(new Map<number, MCard>());
  const lock = useRef(false);
  const show = useSettings().showTranslations;
  const cur = players[turn];
  const humans = players.filter((p) => p.kind === 'human').length;
  const pairsOf = (pi: number) => Object.values(found).filter((v) => v === pi).length / 2;

  useEffect(() => {
    if (over) return;
    const t = setInterval(() => setTime((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [over]);

  function flip(c: MCard) {
    if (lock.current || over || open.includes(c.id) || found[c.id] !== undefined) return;
    sfx('flip');
    seen.current.set(c.id, c);
    const no = [...open, c.id];
    setOpen(no);
    if (no.length === 2) {
      lock.current = true;
      setMoves((m) => m + 1);
      const [a, b] = no.map((id) => cards.find((x) => x.id === id)!);
      if (a.pair === b.pair) {
        setTimeout(() => {
          sfx('good');
          const nf = { ...found, [a.id]: turn, [b.id]: turn };
          setFound(nf);
          setOpen([]);
          lock.current = false;
          seen.current.delete(a.id);
          seen.current.delete(b.id);
          if (players.length > 1) {
            const f = players.find((p, i) => p.kind === 'ai' && i !== turn)?.charId;
            if (f && cur.kind === 'human') say(f, 'goodMove', { chance: 0.35 });
          }
          if (Object.keys(nf).length === cards.length) finish(nf);
        }, 650);
      } else {
        setTimeout(() => {
          setOpen([]);
          lock.current = false;
          if (players.length > 1) {
            const nt = (turn + 1) % players.length;
            setTurn(nt);
          }
        }, 1100);
      }
    }
  }

  function finish(nf: Record<number, number>) {
    setOver(true);
    const count = (pi: number) => Object.values(nf).filter((v) => v === pi).length / 2;
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = count(i)));
    const g = players.findIndex((p) => p.id === 'gayane');
    const ranking = [...players.keys()].sort((a, b) => count(b) - count(a));
    const w = ranking[0];
    const tie = players.length > 1 && count(ranking[0]) === count(ranking[1]);
    const won = players.length === 1 ? true : w === g && !tie;
    const base = pairsN * 20 + diff * 40;
    const solo = Math.max(20, base + 60 - Math.max(0, moves - pairsN) * 4 - Math.floor(time / 3));
    if (diff === 2) bumpStat('memoryHard');
    sfx(won ? 'win' : 'lose');
    say(players.find((p) => p.kind === 'ai')?.charId ?? 'martina', won ? 'youWin' : 'almost');
    setTimeout(
      () =>
        onFinish({
          winnerId: tie ? null : players[w].id,
          scores,
          gayaneScore: players.length === 1 ? solo : count(g) * 20,
          gayaneWon: won,
          gayanePlace: ranking.indexOf(g) + 1,
        }),
      1800,
    );
  }

  // AI turn: remembers seen cards depending on difficulty
  useEffect(() => {
    if (over || cur.kind !== 'ai' || open.length) return;
    const memory = [0.45, 0.65, 0.8][diff];
    const t = setTimeout(() => {
      const remaining = cards.filter((c) => found[c.id] === undefined);
      const known = [...seen.current.values()].filter((c) => found[c.id] === undefined && Math.random() < memory);
      let first: MCard | undefined;
      let second: MCard | undefined;
      for (const a of known) {
        const b = known.find((x) => x.pair === a.pair && x.id !== a.id);
        if (b) {
          first = a;
          second = b;
          break;
        }
      }
      if (!first) first = remaining.filter((c) => !seen.current.has(c.id))[0] ?? remaining[0];
      flipAI(first, () => {
        if (!second) {
          const match = known.find((x) => x.pair === first!.pair && x.id !== first!.id);
          second = match ?? remaining.filter((c) => c.id !== first!.id && !seen.current.has(c.id))[0] ?? remaining.find((c) => c.id !== first!.id);
        }
        if (second) flipAI(second);
      });
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, open.length, over, found]);

  const flipQueue = useRef<MCard[]>([]);
  function flipAI(c: MCard, then?: () => void) {
    flipQueue.current.push(c);
    setTimeout(() => {
      flipRef.current(c);
      then && setTimeout(then, 650);
    }, 100);
  }
  const flipRef = useRef(flip);
  flipRef.current = flip;

  useEffect(() => {
    if (cur.kind === 'human' && humans > 1 && players.length > 1) setHandoff(null);
    if (cur.kind === 'human' && players.length > 1) {
      const f = players.find((p) => p.kind === 'ai')?.charId;
      if (f) say(f, 'yourTurn', { chance: 0.2, replaceName: cur.name });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const cols = pairsN * 2 <= 12 ? 4 : 6;

  return (
    <div className="memory">
      <div className="mem-top">
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={players.length > 1 && i === turn}>
            <span className="pill">{pairsOf(i)}</span>
          </PlayerChip>
        ))}
        <span className="pill">
          ⏱ <Es t="Tiempo" />: {fmtTime(time)}
        </span>
        <span className="pill">
          <Es t="Movimientos" />: {moves}
        </span>
      </div>
      <div className="mem-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {cards.map((c) => {
          const isOpen = open.includes(c.id) || found[c.id] !== undefined;
          const done = found[c.id] !== undefined;
          return (
            <div key={c.id} className={`mcard ${isOpen ? 'open' : ''} ${done ? 'done' : ''}`} onClick={() => cur.kind === 'human' && flip(c)}>
              <div className="mcard-in">
                <div className="mcard-back">❄</div>
                <div className="mcard-front" style={done ? { borderColor: players[found[c.id]].color } : undefined}>
                  {done && !c.armenian && c.hy ? (
                    <Es t={c.text} hy={c.hy} className={c.big ? 'mem-big' : 'mem-txt'} inline={false} />
                  ) : (
                    <span className={`${c.big ? 'mem-big' : 'mem-txt'} ${c.armenian ? 'armenian' : ''}`}>{c.text}</span>
                  )}
                  {show && isOpen && c.hy && !c.armenian && !c.big && <span className="hy-inline">{c.hy}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {handoff !== null && <PassDevice player={players[handoff]} onReady={() => setHandoff(null)} />}
    </div>
  );
}
