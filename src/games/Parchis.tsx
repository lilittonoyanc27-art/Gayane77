import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { numberToSpanish, sleep } from '../core/util';
import { Dice, PlayerChip } from '../ui/common';
import { hyN, hyG } from '../core/names';

// ---------- board geometry (19×19 grid, classic cross) ----------
const TRACK: [number, number][] = (() => {
  const t: [number, number][] = [];
  for (let r = 7; r >= 0; r--) t.push([r, 8]);
  t.push([0, 9]);
  for (let r = 0; r <= 7; r++) t.push([r, 10]);
  for (let c = 11; c <= 18; c++) t.push([8, c]);
  t.push([9, 18]);
  for (let c = 18; c >= 11; c--) t.push([10, c]);
  for (let r = 11; r <= 18; r++) t.push([r, 10]);
  t.push([18, 9]);
  for (let r = 18; r >= 11; r--) t.push([r, 8]);
  for (let c = 7; c >= 0; c--) t.push([10, c]);
  t.push([9, 0]);
  for (let c = 0; c <= 7; c++) t.push([8, c]);
  return t;
})();

const ENTRY = [8, 25, 42, 59]; // per arm
const EXIT = ENTRY.map((e) => (e + 5) % 68);
const SAFE = new Set(ENTRY.flatMap((m) => [m, (m + 5) % 68, (m + 12) % 68]));
const STRETCH: [number, number][][] = [
  [1, 2, 3, 4, 5, 6, 7].map((r) => [r, 9] as [number, number]),
  [17, 16, 15, 14, 13, 12, 11].map((c) => [9, c] as [number, number]),
  [17, 16, 15, 14, 13, 12, 11].map((r) => [r, 9] as [number, number]),
  [1, 2, 3, 4, 5, 6, 7].map((c) => [9, c] as [number, number]),
];
// base corners (row, col start)
const BASE: [number, number][] = [
  [0, 11],
  [11, 11],
  [11, 0],
  [0, 0],
];
const GOAL = 71;

interface Tok {
  owner: number;
  idx: number;
  prog: number; // -1 base, 0..63 track, 64..70 stretch, 71 goal
}

export default function Parchis({ players, onFinish }: GameProps) {
  const n = players.length;
  const arms = useMemo(() => (n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n)), [n]);
  const [toks, setToks] = useState<Tok[]>(() => players.flatMap((_, o) => [0, 1, 2, 3].map((idx) => ({ owner: o, idx, prog: -1 }))));
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState([5]);
  const [rolling, setRolling] = useState(false);
  const [phase, setPhase] = useState<'roll' | 'move' | 'busy' | 'over'>('roll');
  const [steps, setSteps] = useState(0);
  const [bonus, setBonus] = useState<number[]>([]);
  const [sixes, setSixes] = useState(0);
  const [lastMoved, setLastMoved] = useState<number | null>(null);
  const [log, setLog] = useState<Phrase[]>([{ es: 'Saca un cinco para salir de casa.', hy: 'Գցիր հինգ՝ տնից դուրս գալու համար։' }]);
  const ref = useRef(toks);
  ref.current = toks;
  const cur = players[turn];
  const addLog = (p: Phrase) => setLog((l) => [p, ...l].slice(0, 5));
  const friend = (ex?: number) => players.find((p, i) => p.kind === 'ai' && i !== ex)?.charId ?? 'diego';

  const absOf = (t: Tok) => (EXIT[arms[t.owner]] + t.prog) % 68;
  const onTrack = (t: Tok) => t.prog >= 0 && t.prog <= 63;
  const at = (abs: number, list = ref.current) => list.filter((t) => onTrack(t) && absOf(t) === abs);

  function canMove(t: Tok, s: number, isBonus: boolean, list = ref.current): number | null {
    if (t.prog === GOAL) return null;
    if (t.prog === -1) {
      if (s !== 5 || isBonus) return null;
      const ex = EXIT[arms[t.owner]];
      const here = at(ex, list);
      if (here.filter((x) => x.owner === t.owner).length >= 2) return null;
      return 0;
    }
    const target = t.prog + s;
    if (target > GOAL) return null;
    for (let p = t.prog + 1; p <= Math.min(target, 63); p++) {
      const abs = (EXIT[arms[t.owner]] + p) % 68;
      const here = at(abs, list).filter((x) => x !== t);
      if (here.length >= 2 && here[0].owner === here[1].owner) return null; // barrier
      if (p === target && here.length >= 2) return null;
    }
    return target;
  }

  const legal = (owner: number, s: number, isBonus = false) =>
    ref.current.filter((t) => t.owner === owner && canMove(t, s, isBonus) !== null);

  function applyMove(t: Tok, s: number, isBonus: boolean) {
    const target = canMove(t, s, isBonus)!;
    let list = ref.current.map((x) => ({ ...x }));
    const me = list.find((x) => x.owner === t.owner && x.idx === t.idx)!;
    me.prog = target;
    const gained: number[] = [];
    const who = players[t.owner];
    if (target === GOAL) {
      gained.push(10);
      sfx('good');
      addLog({ es: `¡Una ficha de ${who.name} llega a la meta! Avanza diez casillas.`, hy: `${hyG(who)} խաղաքարը հասավ վերջնակետ։ Առաջ է գնում տասը վանդակ։` });
      if (who.kind === 'ai') say(who.charId!, 'goodMove', { chance: 0.4 });
      else say(friend(), 'goodMove', { chance: 0.6 });
    } else if (target <= 63) {
      const abs = absOf(me);
      const isExit = t.prog === -1;
      const victims = list.filter((x) => x.owner !== t.owner && onTrack(x) && absOf(x) === abs);
      if (victims.length && (!SAFE.has(abs) || isExit)) {
        const v = victims[victims.length - 1];
        v.prog = -1;
        gained.push(20);
        sfx('bad');
        const vp = players[v.owner];
        addLog({ es: `¡${who.name} se come una ficha de ${vp.name}! Avanza veinte casillas.`, hy: `${hyN(who)} կերավ ${hyG(vp)} խաղաքարը։ Առաջ է գնում քսան վանդակ։` });
        if (who.kind === 'ai') say(who.charId!, 'capture');
        if (vp.kind === 'ai') setTimeout(() => say(vp.charId!, 'captured'), 1300);
        else if (who.kind === 'human') say(friend(), 'surprise', { chance: 0.5 });
      }
    }
    ref.current = list;
    setToks(list);
    setLastMoved(t.idx + t.owner * 10);
    sfx('click');
    return gained;
  }

  function finishIfWon(owner: number) {
    if (ref.current.filter((t) => t.owner === owner && t.prog === GOAL).length < 4) return false;
    setPhase('over');
    const g = players.findIndex((p) => p.id === 'gayane');
    const won = owner === g;
    sfx(won ? 'win' : 'lose');
    say(friend(owner), won ? 'youWin' : 'interesting');
    const prog = (o: number) => ref.current.filter((t) => t.owner === o).reduce((a, t) => a + Math.max(0, t.prog + 1), 0);
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = prog(i)));
    const ranking = [...players.keys()].sort((a, b) => prog(b) - prog(a));
    setTimeout(() => onFinish({ winnerId: players[owner].id, scores, gayaneScore: Math.round(prog(g) / 2), gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }), 2400);
    return true;
  }

  function endTurn(again: boolean) {
    if (again) {
      setPhase('roll');
      return;
    }
    setSixes(0);
    setTurn((turn + 1) % n);
    setPhase('roll');
  }

  async function roll() {
    if (phase !== 'roll') return;
    setPhase('busy');
    setRolling(true);
    sfx('dice');
    await sleep(650);
    const d = 1 + Math.floor(Math.random() * 6);
    setDice([d]);
    setRolling(false);
    const owner = turn;
    const p = players[owner];
    let s = d;
    const allOut = ref.current.filter((t) => t.owner === owner && t.prog === -1).length === 0;
    if (d === 6 && allOut) s = 7;
    addLog({ es: `${p.name} saca un ${numberToSpanish(d)}${s === 7 ? ' (cuenta siete)' : ''}.`, hy: `${hyN(p)} գցում է ${d}${s === 7 ? ' (հաշվվում է յոթ)' : ''}։` });
    if (d === 6) {
      const ns = sixes + 1;
      setSixes(ns);
      if (ns === 3) {
        addLog({ es: '¡Tres seises! La última ficha movida vuelve a casa.', hy: 'Երեք վեց։ Վերջին շարժված խաղաքարը վերադառնում է տուն։' });
        if (lastMoved !== null && Math.floor(lastMoved / 10) === owner) {
          const list = ref.current.map((x) => ({ ...x }));
          const t = list.find((x) => x.owner === owner && x.idx === lastMoved % 10);
          if (t && t.prog <= 63) t.prog = -1;
          ref.current = list;
          setToks(list);
        }
        sfx('bad');
        await sleep(900);
        return endTurn(false);
      }
    }
    // must exit with a 5 if possible
    let moves = legal(owner, s);
    if (d === 5) {
      const exits = moves.filter((t) => t.prog === -1);
      if (exits.length) moves = exits;
    }
    if (!moves.length) {
      addLog({ es: 'No puedes mover ninguna ficha.', hy: 'Չես կարող շարժել ոչ մի խաղաքար։' });
      await sleep(800);
      return endTurn(d === 6);
    }
    setSteps(s);
    setBonus([]);
    setPhase('move');
  }

  async function doMove(t: Tok) {
    if (phase !== 'move') return;
    const isBonus = bonus.length > 0;
    const s = isBonus ? bonus[0] : steps;
    let moves = legal(turn, s, isBonus);
    if (!isBonus && dice[0] === 5) {
      const exits = moves.filter((x) => x.prog === -1);
      if (exits.length) moves = exits;
    }
    if (!moves.includes(t)) {
      sfx('bad');
      return;
    }
    setPhase('busy');
    const gained = applyMove(t, s, isBonus);
    await sleep(350);
    if (finishIfWon(turn)) return;
    let queue = [...(isBonus ? bonus.slice(1) : []), ...gained];
    while (queue.length && legal(turn, queue[0], true).length === 0) queue = queue.slice(1);
    if (queue.length) {
      setBonus(queue);
      setPhase('move');
      return;
    }
    setBonus([]);
    endTurn(dice[0] === 6);
  }

  // AI
  function aiChoose(owner: number, s: number, isBonus: boolean): Tok {
    let moves = legal(owner, s, isBonus);
    if (!isBonus && dice[0] === 5) {
      const exits = moves.filter((x) => x.prog === -1);
      if (exits.length) moves = exits;
    }
    const score = (t: Tok) => {
      const target = canMove(t, s, isBonus)!;
      let v = target - Math.max(0, t.prog);
      if (target === GOAL) v += 80;
      if (t.prog === -1) v += 60;
      if (target <= 63) {
        const abs = (EXIT[arms[owner]] + target) % 68;
        const victims = ref.current.filter((x) => x.owner !== owner && onTrack(x) && absOf(x) === abs);
        if (victims.length && !SAFE.has(abs)) v += 100;
        if (SAFE.has(abs)) v += 20;
      } else v += 25;
      return v + Math.random() * 3;
    };
    return moves.sort((a, b) => score(b) - score(a))[0];
  }

  useEffect(() => {
    if (phase === 'over' || cur.kind !== 'ai') return;
    if (phase === 'roll') {
      const t = setTimeout(roll, 750);
      return () => clearTimeout(t);
    }
    if (phase === 'move') {
      const t = setTimeout(() => {
        const isBonus = bonus.length > 0;
        const s = isBonus ? bonus[0] : steps;
        const tok = aiChoose(turn, s, isBonus);
        if (tok) doMove(tok);
      }, 650);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turn, bonus]);

  useEffect(() => {
    if (cur.kind === 'human' && phase === 'roll') say(friend(), 'yourTurn', { chance: 0.25, replaceName: cur.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const currentSteps = bonus.length ? bonus[0] : steps;
  const movable = phase === 'move' && cur.kind === 'human' ? new Set(legal(turn, currentSteps, bonus.length > 0).filter((t) => !(bonus.length === 0 && dice[0] === 5 && legal(turn, 5).some((x) => x.prog === -1) && t.prog !== -1)).map((t) => t.owner * 10 + t.idx)) : new Set<number>();

  function cellOf(t: Tok): [number, number] | null {
    if (t.prog === -1 || t.prog === GOAL) return null;
    if (t.prog <= 63) return TRACK[absOf(t)];
    return STRETCH[arms[t.owner]][t.prog - 64];
  }

  const cells: Record<string, Tok[]> = {};
  toks.forEach((t) => {
    const c = cellOf(t);
    if (c) (cells[`${c[0]},${c[1]}`] ??= []).push(t);
  });
  const trackIdx = new Map(TRACK.map((rc, i) => [`${rc[0]},${rc[1]}`, i]));
  const stretchOwner = new Map<string, number>();
  STRETCH.forEach((arr, a) => arr.forEach((rc) => stretchOwner.set(`${rc[0]},${rc[1]}`, a)));
  const armColor = (a: number) => {
    const o = arms.indexOf(a);
    return o >= 0 ? players[o].color : '#e7e1ef';
  };

  const renderTok = (t: Tok) => {
    const id = t.owner * 10 + t.idx;
    return (
      <button
        key={id}
        className={`ptok ${movable.has(id) ? 'can' : ''}`}
        style={{ background: players[t.owner].color }}
        onClick={() => movable.has(id) && doMove(t)}
        aria-label={players[t.owner].name}
      >
        {players[t.owner].name[0]}
      </button>
    );
  };

  return (
    <div className="parchis">
      <div className="par-board">
        {BASE.map(([r, c], a) => {
          const o = arms.indexOf(a);
          return (
            <div key={a} className="par-base" style={{ gridRow: `${r + 1} / span 8`, gridColumn: `${c + 1} / span 8`, background: armColor(a) }}>
              {o >= 0 && (
                <>
                  <div className="par-base-name">{players[o].name}</div>
                  <div className="par-base-toks">{toks.filter((t) => t.owner === o && t.prog === -1).map(renderTok)}</div>
                </>
              )}
            </div>
          );
        })}
        {[...Array(19 * 19)].map((_, i) => {
          const r = Math.floor(i / 19);
          const c = i % 19;
          const key = `${r},${c}`;
          const ti = trackIdx.get(key);
          const so = stretchOwner.get(key);
          if (ti === undefined && so === undefined) return null;
          const exitArm = EXIT.indexOf(ti ?? -1);
          return (
            <div
              key={key}
              className={`par-sq ${ti !== undefined && SAFE.has(ti) ? 'safe' : ''}`}
              style={{ gridRow: r + 1, gridColumn: c + 1, background: so !== undefined ? armColor(so) : exitArm >= 0 ? armColor(exitArm) : undefined }}
            >
              {ti !== undefined && SAFE.has(ti) && <span className="par-star">✦</span>}
              {(cells[key] ?? []).map(renderTok)}
            </div>
          );
        })}
        <div className="par-goal" style={{ gridRow: '9 / span 3', gridColumn: '9 / span 3' }}>
          <div className="par-goal-in">
            {toks.filter((t) => t.prog === GOAL).map((t) => (
              <span key={t.owner * 10 + t.idx} className="token" style={{ background: players[t.owner].color }} />
            ))}
            <Es t="Meta" />
          </div>
        </div>
      </div>
      <div className="oca-side">
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className="pill">{toks.filter((t) => t.owner === i && t.prog === GOAL).length}/4</span>
          </PlayerChip>
        ))}
        <Dice values={dice} rolling={rolling} />
        {phase === 'move' && cur.kind === 'human' && (
          <div className="hint">
            <Es t={`Mueve una ficha ${numberToSpanish(currentSteps)} casillas.`} hy={`Շարժիր խաղաքարերից մեկը ${currentSteps} վանդակ։`} />
          </div>
        )}
        {cur.kind === 'human' && phase === 'roll' && <Btn t="Tirar el dado" icon="🎲" className="primary" onClick={roll} />}
        <div className="mono-log">
          {log.map((l, i) => (
            <div key={i} style={{ opacity: 1 - i * 0.16 }}>
              <Es t={l.es} hy={l.hy} inline={i === 0} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
