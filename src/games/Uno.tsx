import { useEffect, useRef, useState } from 'react';
import type { GameProps, Player } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { shuffle, sleep } from '../core/util';
import { PassDevice, PlayerChip, Modal } from '../ui/common';

type Color = 'r' | 'b' | 'g' | 'y';
type Kind = 'num' | 'skip' | 'rev' | 'd2' | 'wild' | 'w4';
interface Card {
  id: number;
  color: Color | 'w';
  kind: Kind;
  n?: number;
}

const COLORS: Color[] = ['r', 'b', 'g', 'y'];
const COLOR_HEX: Record<Color | 'w', string> = { r: '#e8506f', b: '#4d8ee8', g: '#3dbb8a', y: '#f2c23a', w: '#3b2f55' };
const COLOR_ES: Record<Color, string> = { r: 'Rojo', b: 'Azul', g: 'Verde', y: 'Amarillo' };

function buildDeck(): Card[] {
  let id = 0;
  const d: Card[] = [];
  for (const c of COLORS) {
    d.push({ id: id++, color: c, kind: 'num', n: 0 });
    for (let n = 1; n <= 9; n++) for (let k = 0; k < 2; k++) d.push({ id: id++, color: c, kind: 'num', n });
    for (let k = 0; k < 2; k++) {
      d.push({ id: id++, color: c, kind: 'skip' });
      d.push({ id: id++, color: c, kind: 'rev' });
      d.push({ id: id++, color: c, kind: 'd2' });
    }
  }
  for (let k = 0; k < 4; k++) {
    d.push({ id: id++, color: 'w', kind: 'wild' });
    d.push({ id: id++, color: 'w', kind: 'w4' });
  }
  return shuffle(d);
}

const cardPoints = (c: Card) => (c.kind === 'num' ? c.n! : c.kind === 'wild' || c.kind === 'w4' ? 50 : 20);

function label(c: Card) {
  switch (c.kind) {
    case 'num':
      return String(c.n);
    case 'skip':
      return '⊘';
    case 'rev':
      return '⇄';
    case 'd2':
      return '+2';
    case 'wild':
      return '❄';
    case 'w4':
      return '+4';
  }
}

function canPlay(c: Card, top: Card, color: Color) {
  if (c.color === 'w') return true;
  if (c.color === color) return true;
  if (top.kind === 'num' && c.kind === 'num' && c.n === top.n) return true;
  if (top.kind !== 'num' && c.kind === top.kind) return true;
  return false;
}

export function CardView({ c, small, faceDown, playable, style, onClick, onPointerDown }: {
  c?: Card;
  small?: boolean;
  faceDown?: boolean;
  playable?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
  onPointerDown?: (e: React.PointerEvent) => void;
}) {
  if (faceDown || !c)
    return (
      <div className={`ucard back ${small ? 'small' : ''}`} style={style}>
        <span>❄</span>
      </div>
    );
  return (
    <div
      className={`ucard ${small ? 'small' : ''} ${playable ? 'playable' : ''} ${c.color === 'w' ? 'wild' : ''}`}
      style={{ ...style, ['--cc' as string]: COLOR_HEX[c.color] }}
      onClick={onClick}
      onPointerDown={onPointerDown}
    >
      <span className="uc-corner">{label(c)}</span>
      <span className="uc-oval">{label(c)}</span>
      <span className="uc-corner br">{label(c)}</span>
    </div>
  );
}

interface S {
  deck: Card[];
  discard: Card[];
  hands: Card[][];
  turn: number;
  dir: 1 | -1;
  color: Color;
  drew: boolean;
  dealt: number;
  over: boolean;
  safeUno: boolean[];
}

export default function Uno({ players, quick, onFinish }: GameProps) {
  const n = players.length;
  const handSize = quick ? 5 : 7;
  const [s, setS] = useState<S>(() => {
    const deck = buildDeck();
    let first = deck.findIndex((c) => c.kind === 'num');
    const top = deck.splice(first, 1)[0];
    return {
      deck,
      discard: [top],
      hands: players.map(() => []),
      turn: 0,
      dir: 1,
      color: top.color as Color,
      drew: false,
      dealt: 0,
      over: false,
      safeUno: players.map(() => false),
    };
  });
  const [picking, setPicking] = useState<Card | null>(null);
  const [handoff, setHandoff] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ id: number; x: number; y: number; sx: number; sy: number } | null>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const unoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const humans = players.filter((p) => p.kind === 'human').length;
  const lastHuman = useRef<number>(-1);
  const busy = useRef(false);

  // ---- dealing animation ----
  useEffect(() => {
    if (s.dealt >= handSize * n) return;
    const t = setTimeout(() => {
      setS((p) => {
        const deck = p.deck.slice();
        const hands = p.hands.map((h) => h.slice());
        hands[p.dealt % n].push(deck.pop()!);
        return { ...p, deck, hands, dealt: p.dealt + 1 };
      });
      sfx('card');
    }, 90);
    return () => clearTimeout(t);
  }, [s.dealt, handSize, n]);
  const dealing = s.dealt < handSize * n;

  useEffect(() => {
    if (!dealing) say(players[1].charId ?? 'lucia', 'start', { chance: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealing]);

  const cur = players[s.turn];
  const top = s.discard[s.discard.length - 1];
  const next = (from: number, steps = 1, dir = s.dir) => (((from + dir * steps) % n) + n) % n;

  function drawCards(st: S, who: number, k: number): S {
    let deck = st.deck.slice();
    let discard = st.discard.slice();
    const hands = st.hands.map((h) => h.slice());
    for (let i = 0; i < k; i++) {
      if (!deck.length) {
        const t = discard.pop()!;
        deck = shuffle(discard);
        discard = [t];
      }
      const c = deck.pop();
      if (c) hands[who].push(c);
    }
    const safeUno = st.safeUno.slice();
    safeUno[who] = false;
    return { ...st, deck, discard, hands, safeUno };
  }

  function finish(st: S, winner: number) {
    const scores: Record<string, number> = {};
    let pts = 0;
    st.hands.forEach((h, i) => {
      if (i !== winner) pts += h.reduce((a, c) => a + cardPoints(c), 0);
    });
    players.forEach((p, i) => (scores[p.id] = i === winner ? pts : -st.hands[i].reduce((a, c) => a + cardPoints(c), 0)));
    const g = players.findIndex((p) => p.id === 'gayane');
    const won = winner === g;
    const sorted = [...players.keys()].sort((a, b) => st.hands[a].length - st.hands[b].length);
    if (won) {
      sfx('win');
      say(players[next(g)].charId ?? 'lucia', 'youWin');
      setTimeout(() => say(players[next(g)].charId ?? 'lucia', 'playAgain'), 2200);
    } else {
      sfx('lose');
      if (players[winner].kind === 'ai') say(players[winner].charId!, 'iWin');
    }
    setTimeout(
      () =>
        onFinish({
          winnerId: players[winner].id,
          scores,
          gayaneScore: won ? pts : 0,
          gayaneWon: won,
          gayanePlace: sorted.indexOf(g) + 1,
        }),
      2400,
    );
  }

  /** Apply a played card. Returns the new state. */
  function play(st: S, who: number, card: Card, chosen?: Color): S {
    sfx('card');
    const hands = st.hands.map((h) => h.slice());
    hands[who] = hands[who].filter((c) => c.id !== card.id);
    let ns: S = { ...st, hands, discard: [...st.discard, card], color: card.color === 'w' ? chosen! : (card.color as Color), drew: false };
    const p = players[who];
    if (hands[who].length === 0) {
      ns.over = true;
      finish(ns, who);
      return ns;
    }
    if (hands[who].length === 1) {
      if (p.kind === 'ai') {
        say(p.charId!, 'oneCard');
        ns.safeUno = ns.safeUno.map((v, i) => (i === who ? true : v));
      } else if (!ns.safeUno[who]) {
        // grace period to press the button
        if (unoTimer.current) clearTimeout(unoTimer.current);
        unoTimer.current = setTimeout(() => {
          const cs = sRef.current;
          if (!cs.safeUno[who] && cs.hands[who].length === 1 && !cs.over) {
            const ai = players.find((x) => x.kind === 'ai');
            if (ai) say(ai.charId!, { es: '¡No has dicho «última carta»! Robas dos.', hy: 'Չասացիր «վերջին քարտ»։ Երկու քարտ ես վերցնում։' });
            sfx('bad');
            setS((x) => drawCards(x, who, 2));
          }
        }, 2600);
      }
    } else {
      ns.safeUno = ns.safeUno.map((v, i) => (i === who ? false : v));
    }
    let dir = st.dir;
    let steps = 1;
    const victim = next(who, 1, dir);
    const vp = players[victim];
    switch (card.kind) {
      case 'skip':
        steps = 2;
        if (vp.id === 'gayane') say(p.charId ?? 'lucia', 'skip');
        else if (vp.kind === 'ai') say(vp.charId!, 'badLuck', { chance: 0.5 });
        break;
      case 'rev':
        dir = (dir * -1) as 1 | -1;
        if (n === 2) steps = 2;
        say((p.kind === 'ai' ? p.charId : vp.charId) ?? 'martina', 'reverse', { chance: 0.6 });
        break;
      case 'd2':
        ns = drawCards(ns, victim, 2);
        steps = 2;
        if (vp.kind === 'human') say(p.kind === 'ai' ? p.charId! : 'lucia', 'drawTwo', { replaceName: vp.name });
        else say(vp.charId!, 'surprise', { chance: 0.6 });
        break;
      case 'w4':
        ns = drawCards(ns, victim, 4);
        steps = 2;
        if (vp.kind === 'human') say(p.kind === 'ai' ? p.charId! : 'martina', 'drawFour');
        else say(vp.charId!, 'badLuck', { chance: 0.7 });
        break;
    }
    if (p.kind === 'human' && (card.kind === 'd2' || card.kind === 'w4' || card.kind === 'skip') && vp.kind === 'ai')
      setTimeout(() => say(players.find((x) => x.kind === 'ai' && x !== vp)?.charId ?? vp.charId!, 'goodMove', { chance: 0.6 }), 1200);
    ns.dir = dir;
    ns.turn = (((who + dir * steps) % n) + n) % n;
    return ns;
  }

  // ---- AI turns ----
  useEffect(() => {
    if (dealing || s.over || cur.kind !== 'ai' || busy.current) return;
    busy.current = true;
    (async () => {
      await sleep(900 + Math.random() * 700);
      let st = sRef.current;
      if (st.over) return;
      const me = st.turn;
      const hand = st.hands[me];
      const topC = st.discard[st.discard.length - 1];
      let options = hand.filter((c) => canPlay(c, topC, st.color));
      if (!options.length) {
        st = drawCards(st, me, 1);
        sfx('card');
        setS(st);
        await sleep(600);
        const drawn = st.hands[me][st.hands[me].length - 1];
        if (drawn && canPlay(drawn, topC, st.color)) options = [drawn];
        else {
          say(cur.charId!, 'thinking', { chance: 0.2 });
          setS({ ...st, turn: next(me, 1, st.dir) });
          busy.current = false;
          return;
        }
      }
      // strategy: attack the leader, keep wilds for later, follow dominant colour
      const nextIdx = next(me, 1, st.dir);
      const danger = st.hands[nextIdx].length <= 2;
      const counts: Record<string, number> = {};
      st.hands[me].forEach((c) => c.color !== 'w' && (counts[c.color] = (counts[c.color] ?? 0) + 1));
      const score = (c: Card) => {
        let v = 0;
        if (c.color === 'w') v -= 8;
        if (danger && (c.kind === 'd2' || c.kind === 'w4' || c.kind === 'skip')) v += 20;
        if (c.color !== 'w') v += counts[c.color] ?? 0;
        if (c.kind === 'num') v += c.n! / 10;
        return v + Math.random();
      };
      const card = options.sort((a, b) => score(b) - score(a))[0];
      const best = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as Color) ?? COLORS[Math.floor(Math.random() * 4)];
      const ns = play(st, me, card, best);
      if (card.color === 'w') say(cur.charId!, { es: `Elijo el ${COLOR_ES[best].toLowerCase()}.`, hy: `Ընտրում եմ ${({ r: 'կարմիրը', b: 'կապույտը', g: 'կանաչը', y: 'դեղինը' } as const)[best]}։` });
      setS(ns);
      busy.current = false;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.turn, s.over, dealing, s.hands]);

  // ---- human turn hints ----
  useEffect(() => {
    if (dealing || s.over || cur.kind !== 'human') return;
    if (humans > 1 && lastHuman.current !== s.turn) {
      setHandoff(s.turn);
    }
    lastHuman.current = s.turn;
    const someoneLow = players.some((p, i) => i !== s.turn && s.hands[i].length === 1);
    const ai = players.find((p) => p.kind === 'ai');
    if (ai) {
      if (someoneLow && Math.random() < 0.5) say(ai.charId!, 'careful');
      else say(ai.charId!, 'yourTurn', { chance: 0.35, replaceName: cur.name });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.turn, dealing]);

  const myTurn = !dealing && !s.over && cur.kind === 'human' && handoff === null && !busy.current;

  function humanPlay(card: Card) {
    if (!myTurn || !canPlay(card, top, s.color)) {
      if (myTurn) sfx('bad');
      return;
    }
    if (card.color === 'w') {
      setPicking(card);
      return;
    }
    setS(play(s, s.turn, card));
  }

  function humanDraw() {
    if (!myTurn || s.drew) return;
    sfx('card');
    const ns = drawCards(s, s.turn, 1);
    const drawn = ns.hands[s.turn][ns.hands[s.turn].length - 1];
    if (drawn && canPlay(drawn, top, s.color)) setS({ ...ns, drew: true });
    else setS({ ...ns, drew: false, turn: next(s.turn) });
  }

  function pressUno() {
    sfx('good');
    setS((p) => ({ ...p, safeUno: p.safeUno.map((v, i) => (i === p.turn || players[i].kind === 'human' ? (p.hands[i].length <= 2 ? true : v) : v)) }));
    say(players.find((p) => p.kind === 'ai')?.charId ?? 'lucia', { es: '¡Muy bien, lo has dicho a tiempo!', hy: 'Ապրե՛ս, ժամանակին ասացիր։' }, { chance: 0.7 });
  }

  // visible hand: current human in hot-seat; otherwise Gayane
  const viewer = humans > 1 ? (cur.kind === 'human' ? s.turn : lastHuman.current >= 0 ? lastHuman.current : 0) : players.findIndex((p) => p.kind === 'human');
  const myHand = s.hands[viewer] ?? [];
  const unoAvailable = players[viewer]?.kind === 'human' && myHand.length <= 2 && !s.safeUno[viewer] && !s.over;

  // ---- drag & drop ----
  function onDown(e: React.PointerEvent, c: Card) {
    if (!myTurn || viewer !== s.turn) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDrag({ id: c.id, x: 0, y: 0, sx: e.clientX, sy: e.clientY });
  }
  function onMove(e: React.PointerEvent) {
    if (!drag) return;
    setDrag({ ...drag, x: e.clientX - drag.sx, y: e.clientY - drag.sy });
  }
  function onUp(e: React.PointerEvent) {
    if (!drag) return;
    const c = myHand.find((x) => x.id === drag.id);
    const moved = Math.abs(drag.x) + Math.abs(drag.y);
    setDrag(null);
    if (!c) return;
    const r = pileRef.current?.getBoundingClientRect();
    if (moved < 8) return humanPlay(c);
    if (r && e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) humanPlay(c);
  }

  const others = players.map((p, i) => ({ p, i })).filter(({ i }) => i !== viewer);

  return (
    <div className="uno" onPointerMove={onMove} onPointerUp={onUp}>
      <div className="uno-opponents">
        {others.map(({ p, i }) => (
          <div key={p.id} className="uno-opp">
            <PlayerChip p={p} active={s.turn === i}>
              <span className="pill">{s.hands[i].length}</span>
            </PlayerChip>
            <div className="uno-fan">
              {s.hands[i].slice(0, 12).map((c, k) => (
                <CardView key={c.id} faceDown small style={{ marginLeft: k ? -26 : 0 }} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="uno-center">
        <div className="uno-deck" onClick={humanDraw} title="Robar carta">
          <CardView faceDown />
          <span className="pill">{s.deck.length}</span>
        </div>
        <div className="uno-pile" ref={pileRef}>
          {s.discard.slice(-4).map((c, k, arr) => (
            <CardView key={c.id} c={c} style={{ position: 'absolute', transform: `rotate(${((c.id * 37) % 30) - 15}deg)`, zIndex: k, animation: k === arr.length - 1 ? 'cardIn .3s ease' : undefined }} />
          ))}
        </div>
        <div className="uno-status">
          <div className="uno-color" style={{ background: COLOR_HEX[s.color] }} />
          <Es t={COLOR_ES[s.color]} />
          <div className="uno-dir">{s.dir === 1 ? '↻' : '↺'}</div>
        </div>
      </div>

      <div className="uno-turn">
        {dealing ? (
          <Es t="Repartiendo cartas…" hy="Քարտերը բաժանվում են…" />
        ) : cur.kind === 'ai' ? (
          <span>
            {cur.name}: <Es t="Piensa…" />
          </span>
        ) : (
          <span>
            <Es t="Te toca" /> — <b style={{ color: cur.color }}>{cur.name}</b>
          </span>
        )}
      </div>

      <div className="uno-hand">
        {myHand.map((c, k) => {
          const playable = myTurn && viewer === s.turn && canPlay(c, top, s.color);
          const d = drag?.id === c.id ? drag : null;
          return (
            <CardView
              key={c.id}
              c={c}
              playable={playable}
              onPointerDown={(e) => onDown(e, c)}
              style={{
                transform: d ? `translate(${d.x}px, ${d.y}px) scale(1.08)` : undefined,
                zIndex: d ? 50 : k,
                transition: d ? 'none' : undefined,
                touchAction: 'none',
                animation: 'dealIn .35s ease both',
              }}
            />
          );
        })}
      </div>

      <div className="uno-actions">
        <Btn t="Robar carta" onClick={humanDraw} disabled={!myTurn || s.drew} />
        {s.drew && myTurn && <Btn t="Pasar" onClick={() => setS({ ...s, drew: false, turn: next(s.turn) })} />}
        <Btn t="¡Última carta!" hy="Վերջին քարտ" className={`uno-btn ${unoAvailable ? 'glow' : ''}`} onClick={pressUno} disabled={!unoAvailable} />
      </div>

      {picking && (
        <Modal>
          <h3>
            <Es t="Elige un color" />
          </h3>
          <div className="color-pick">
            {COLORS.map((c) => (
              <button
                key={c}
                style={{ background: COLOR_HEX[c] }}
                onClick={() => {
                  const card = picking;
                  setPicking(null);
                  setS(play(s, s.turn, card, c));
                }}
              >
                <Es t={COLOR_ES[c]} />
              </button>
            ))}
          </div>
        </Modal>
      )}
      {handoff !== null && humans > 1 && <PassDevice player={players[handoff]} onReady={() => setHandoff(null)} />}
    </div>
  );
}

export type { Player };
