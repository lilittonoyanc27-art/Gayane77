import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { shuffle, sleep } from '../core/util';
import { PassDevice, PlayerChip } from '../ui/common';
import { WORDS, SYNONYMS, ANTONYMS, VERBS } from '../data/vocab';
import { hyN } from '../core/names';
import { useSettings } from '../core/store';

type DMode = 'clasico' | 'palabras' | 'sinonimos' | 'antonimos' | 'verbos';
const MODES: { id: DMode; es: string; hy: string }[] = [
  { id: 'clasico', es: 'Clásico con números', hy: 'Դասական՝ թվերով' },
  { id: 'palabras', es: 'Palabras e imágenes', hy: 'Բառեր և նկարներ' },
  { id: 'sinonimos', es: 'Sinónimos', hy: 'Հոմանիշներ' },
  { id: 'antonimos', es: 'Antónimos', hy: 'Հականիշներ' },
  { id: 'verbos', es: 'Verbos y sus formas', hy: 'Բայեր և դրանց ձևերը' },
];

interface Variant {
  text: string;
  hy?: string;
  emoji?: boolean;
}
type Concepts = Variant[][]; // [value][variant]

function buildConcepts(mode: DMode): Concepts {
  if (mode === 'palabras')
    return shuffle(WORDS.filter((w) => !w.es.includes(' ')))
      .slice(0, 7)
      .map((w) => [{ text: w.emoji, hy: w.hy, emoji: true }, { text: w.es, hy: w.hy }]);
  if (mode === 'sinonimos' || mode === 'antonimos')
    return shuffle(mode === 'sinonimos' ? SYNONYMS : ANTONYMS)
      .slice(0, 7)
      .map((p) => [{ text: p.a, hy: p.aHy }, { text: p.b, hy: p.bHy }]);
  if (mode === 'verbos')
    return shuffle(VERBS)
      .slice(0, 7)
      .map((v) => [
        { text: v.inf, hy: v.hy },
        { text: v.forms[0], hy: v.hyForms[0] },
        { text: v.forms[2], hy: v.hyForms[2] },
        { text: v.forms[4], hy: v.hyForms[4] },
      ]);
  return [];
}

interface Tile {
  id: number;
  a: number;
  b: number;
  va: number; // displayed variant of half a
  vb: number;
}
interface Placed {
  t: Tile;
  left: number; // value on left side
  right: number;
  vl: number;
  vr: number;
}

const PIP_POS: Record<number, [number, number][]> = {
  0: [],
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

function Half({ v, variant, mode, concepts, plain }: { v: number; variant: number; mode: DMode; concepts: Concepts; plain?: boolean }) {
  const show = useSettings().showTranslations;
  if (mode === 'clasico')
    return (
      <svg viewBox="0 0 30 30" className="pips">
        {PIP_POS[v].map(([r, c], i) => (
          <circle key={i} cx={6 + c * 9} cy={6 + r * 9} r="2.8" />
        ))}
      </svg>
    );
  const vv = concepts[v][variant % concepts[v].length];
  if (vv.emoji) return <span className="dom-emoji">{vv.text}</span>;
  if (plain)
    return (
      <span className="dom-word">
        {vv.text}
        {show && vv.hy && <span className="hy-inline">{vv.hy}</span>}
      </span>
    );
  return <Es t={vv.text} hy={vv.hy} className="dom-word" inline={false} />;
}

function TileView({ t, l, r, vl, vr, mode, concepts, onClick, can, vertical }: {
  t: Tile;
  l: number;
  r: number;
  vl: number;
  vr: number;
  mode: DMode;
  concepts: Concepts;
  onClick?: () => void;
  can?: boolean;
  vertical?: boolean;
}) {
  return (
    <div className={`dtile ${mode !== 'clasico' ? 'words' : ''} ${can ? 'can' : ''} ${vertical ? 'vert' : ''}`} onClick={onClick}>
      <div className="dhalf">
        <Half v={l} variant={vl} mode={mode} concepts={concepts} plain={!!onClick} />
      </div>
      <div className="dline" />
      <div className="dhalf">
        <Half v={r} variant={vr} mode={mode} concepts={concepts} plain={!!onClick} />
      </div>
      {void t}
    </div>
  );
}

export default function Domino(props: GameProps) {
  const [mode, setMode] = useState<DMode | null>(null);
  if (!mode)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Elige el modo" />
        </h3>
        <div className="mode-grid">
          {MODES.map((m) => (
            <button key={m.id} className="mode-card" onClick={() => setMode(m.id)}>
              <Es t={m.es} hy={m.hy} />
            </button>
          ))}
        </div>
      </div>
    );
  return <DominoGame {...props} dmode={mode} />;
}

function DominoGame({ players, onFinish, dmode: mode }: GameProps & { dmode: DMode }) {
  const n = players.length;
  const concepts = useMemo(() => buildConcepts(mode), [mode]);
  const nVar = mode === 'clasico' ? 1 : mode === 'verbos' ? 4 : 2;
  const init = useMemo(() => {
    const all: Tile[] = [];
    let id = 0;
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push({ id: id++, a, b, va: Math.floor(Math.random() * nVar), vb: Math.floor(Math.random() * nVar) });
    const s = shuffle(all);
    const hands = players.map((_, i) => s.slice(i * 7, i * 7 + 7));
    const bone = s.slice(n * 7);
    // highest double starts
    let starter = 0;
    let best = -1;
    hands.forEach((h, i) => h.forEach((t) => t.a === t.b && t.a > best && ((best = t.a), (starter = i))));
    return { hands, bone, starter };
  }, [players, n, nVar]);
  const [hands, setHands] = useState<Tile[][]>(init.hands);
  const [bone, setBone] = useState<Tile[]>(init.bone);
  const [chain, setChain] = useState<Placed[]>([]);
  const [turn, setTurn] = useState(init.starter);
  const [passes, setPasses] = useState(0);
  const [choose, setChoose] = useState<Tile | null>(null);
  const [over, setOver] = useState(false);
  const [handoff, setHandoff] = useState<number | null>(null);
  const [msg, setMsg] = useState<Phrase | null>(null);
  const humans = players.filter((p) => p.kind === 'human').length;
  const lastHuman = useRef(-1);
  const cur = players[turn];
  const ends = chain.length ? [chain[0].left, chain[chain.length - 1].right] : null;
  const endVar = chain.length ? [chain[0].vl, chain[chain.length - 1].vr] : [0, 0];

  const fits = (t: Tile): ('L' | 'R')[] => {
    if (!ends) return ['R'];
    const out: ('L' | 'R')[] = [];
    if (t.a === ends[0] || t.b === ends[0]) out.push('L');
    if (t.a === ends[1] || t.b === ends[1]) out.push('R');
    return out;
  };
  const otherVar = (v: number) => (nVar === 1 ? 0 : (v + 1 + Math.floor(Math.random() * (nVar - 1))) % nVar);
  const pips = (h: Tile[]) => h.reduce((a, t) => a + t.a + t.b, 0);

  function place(pi: number, t: Tile, side: 'L' | 'R') {
    sfx('card');
    let p: Placed;
    if (!ends) p = { t, left: t.a, right: t.b, vl: t.va, vr: t.vb };
    else if (side === 'L') {
      const e = ends[0];
      const conn = t.a === e ? 'a' : 'b';
      const far = conn === 'a' ? t.b : t.a;
      p = { t, left: far, right: e, vl: conn === 'a' ? t.vb : t.va, vr: otherVar(endVar[0]) };
    } else {
      const e = ends[1];
      const conn = t.a === e ? 'a' : 'b';
      const far = conn === 'a' ? t.b : t.a;
      p = { t, left: e, right: far, vl: otherVar(endVar[1]), vr: conn === 'a' ? t.vb : t.va };
    }
    const nc = side === 'L' ? [p, ...chain] : [...chain, p];
    const nh = hands.map((h, i) => (i === pi ? h.filter((x) => x.id !== t.id) : h));
    setChain(nc);
    setHands(nh);
    setPasses(0);
    if (mode !== 'clasico' && chain.length) {
      const c = concepts[side === 'L' ? p.right : p.left];
      const shown = c.filter((x) => !x.emoji).map((x) => x.text);
      if (shown.length >= 2)
        setMsg({ es: `${shown[0]} → ${shown[1]}`, hy: `${c.find((x) => !x.emoji)?.hy ?? ''}` });
      else if (c[0].emoji) setMsg({ es: `${c[0].text} = ${c[1].text}`, hy: `${c[1].hy ?? ''}` });
    }
    if (nh[pi].length === 0) return endRound(pi, nh);
    if (nh[pi].length === 1 && players[pi].kind === 'ai') say(players[pi].charId!, { es: '¡Solo me queda una ficha!', hy: 'Ինձ միայն մեկ խաղաքար է մնացել։' });
    setTurn((pi + 1) % n);
  }

  function endRound(w: number | null, h: Tile[][]) {
    setOver(true);
    if (w === null) {
      // blocked: lowest pips wins
      w = [...players.keys()].sort((a, b) => pips(h[a]) - pips(h[b]))[0];
      setMsg({ es: 'El juego se ha cerrado.', hy: 'Խաղը փակվեց։' });
    }
    const g = players.findIndex((p) => p.id === 'gayane');
    const pts = h.reduce((a, hh, i) => (i === w ? a : a + pips(hh)), 0);
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = i === w ? pts : -pips(h[i])));
    const won = w === g;
    sfx(won ? 'win' : 'lose');
    const f = players.find((p, i) => p.kind === 'ai' && i !== w)?.charId ?? 'pablo';
    say(f, won ? 'youWin' : 'interesting');
    if (!won && players[w].kind === 'ai') setTimeout(() => say(players[w!].charId!, 'iWin'), 1400);
    const ranking = [...players.keys()].sort((a, b) => pips(h[a]) - pips(h[b]));
    setTimeout(() => onFinish({ winnerId: players[w!].id, scores, gayaneScore: won ? pts : 0, gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }), 2400);
  }

  function passTurn(pi: number) {
    const np = passes + 1;
    setPasses(np);
    if (np >= n) return endRound(null, hands);
    setTurn((pi + 1) % n);
  }

  function draw(pi: number) {
    if (!bone.length) return;
    sfx('card');
    const [t, ...rest] = bone;
    setBone(rest);
    setHands(hands.map((h, i) => (i === pi ? [...h, t] : h)));
  }

  // first move: starter plays highest double automatically
  useEffect(() => {
    if (chain.length) return;
    const h = hands[turn];
    const dbl = h.filter((t) => t.a === t.b).sort((a, b) => b.a - a.a)[0];
    if (dbl) {
      const t = setTimeout(() => {
        place(turn, dbl, 'R');
        setMsg({ es: `${cur.name} empieza con el doble más alto.`, hy: `${hyN(cur)} սկսում է ամենամեծ կրկնակիով։` });
      }, 900);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // AI
  useEffect(() => {
    if (over || !chain.length || cur.kind !== 'ai') return;
    const t = setTimeout(async () => {
      const h = hands[turn];
      const playable = h.filter((x) => fits(x).length);
      if (!playable.length) {
        if (bone.length) {
          draw(turn);
          return; // effect re-runs with new hand
        }
        say(cur.charId!, 'badLuck', { chance: 0.4 });
        setMsg({ es: `${cur.name} pasa.`, hy: `${hyN(cur)} բաց է թողնում։` });
        passTurn(turn);
        return;
      }
      say(cur.charId!, 'thinking', { chance: 0.12 });
      await sleep(100);
      const best = playable.sort((a, b) => b.a + b.b - (a.a + a.b))[0];
      place(turn, best, fits(best)[Math.floor(Math.random() * fits(best).length)]);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, hands, over, chain.length]);

  useEffect(() => {
    if (over || cur.kind !== 'human' || !chain.length) return;
    if (humans > 1 && lastHuman.current !== turn) setHandoff(turn);
    lastHuman.current = turn;
    const f = players.find((p) => p.kind === 'ai');
    if (f) say(f.charId!, 'yourTurn', { chance: 0.25, replaceName: cur.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, chain.length]);

  const viewer = humans > 1 ? (cur.kind === 'human' ? turn : Math.max(0, lastHuman.current)) : players.findIndex((p) => p.kind === 'human');
  const myTurn = !over && cur.kind === 'human' && viewer === turn && chain.length > 0 && handoff === null;
  const myHand = hands[viewer] ?? [];
  const anyPlayable = myHand.some((t) => fits(t).length);

  function humanTile(t: Tile) {
    if (!myTurn) return;
    const f = fits(t);
    if (!f.length) return sfx('bad');
    if (f.length === 2 && ends![0] !== ends![1]) return setChoose(t);
    place(turn, t, f[0]);
  }

  return (
    <div className="domino">
      <div className="uno-opponents">
        {players.map((p, i) =>
          i === viewer ? null : (
            <PlayerChip key={p.id} p={p} active={i === turn}>
              <span className="pill">{hands[i].length}</span>
            </PlayerChip>
          ),
        )}
        <span className="pill">
          <Es t="Montón" />: {bone.length}
        </span>
      </div>
      <div className="dom-chain">
        {chain.map((p) => (
          <TileView key={p.t.id} t={p.t} l={p.left} r={p.right} vl={p.vl} vr={p.vr} mode={mode} concepts={concepts} vertical={p.left === p.right && mode === 'clasico'} />
        ))}
      </div>
      {msg && (
        <div className="hint">
          <Es t={msg.es} hy={msg.hy || undefined} />
        </div>
      )}
      <div className="uno-turn">
        {cur.kind === 'ai' ? (
          <span>
            {cur.name}: <Es t="Piensa…" />
          </span>
        ) : (
          <span>
            <Es t="Te toca" /> — <b style={{ color: cur.color }}>{cur.name}</b>
          </span>
        )}
      </div>
      <div className="dom-hand">
        {myHand.map((t) => (
          <TileView key={t.id} t={t} l={t.a} r={t.b} vl={t.va} vr={t.vb} mode={mode} concepts={concepts} can={myTurn && fits(t).length > 0} onClick={() => humanTile(t)} vertical />
        ))}
      </div>
      <div className="uno-actions">
        {myTurn && !anyPlayable && bone.length > 0 && <Btn t="Robar carta" hy="Վերցնել խաղաքար" onClick={() => draw(turn)} />}
        {myTurn && !anyPlayable && bone.length === 0 && <Btn t="Pasar" onClick={() => passTurn(turn)} />}
      </div>
      {choose && (
        <div className="modal-back" onClick={() => setChoose(null)}>
          <div className="modal center" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <Btn t="Izquierda" icon="⬅️" onClick={() => (place(turn, choose, 'L'), setChoose(null))} />
              <Btn t="Derecha" icon="➡️" onClick={() => (place(turn, choose, 'R'), setChoose(null))} />
            </div>
          </div>
        </div>
      )}
      {handoff !== null && <PassDevice player={players[handoff]} onReady={() => setHandoff(null)} />}
    </div>
  );
}

