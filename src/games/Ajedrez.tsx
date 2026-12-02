import { useEffect, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { PlayerChip } from '../ui/common';
import { bumpStat } from '../core/rewards';
import { initialChess, legalMoves, makeMove, status, bestMove, inCheck, PIECE_ES, colorOf, type ChessState, type CMove } from './chessEngine';
import { initialDamas, damasMoves, applyDamas, bestDamas, damasStatus, type DState, type DMove } from './checkersEngine';

const art = (w: string) => (/[աեէըիոօւ]$/.test(w) ? `${w}ն` : `${w}ը`);

const GLYPH: Record<string, string> = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };

export default function Ajedrez(props: GameProps) {
  const [kind, setKind] = useState<'chess' | 'damas' | null>(null);
  const [level, setLevel] = useState<number | null>(props.quick ? 0 : null);
  const vsAI = props.players.some((p) => p.kind === 'ai');
  if (!kind)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Elige el modo" />
        </h3>
        <div className="mode-grid">
          <button className="mode-card" onClick={() => setKind('chess')}>
            <span className="big-emoji">♛</span>
            <Es t="Ajedrez" />
          </button>
          <button className="mode-card" onClick={() => setKind('damas')}>
            <span className="big-emoji">⛀</span>
            <Es t="Damas" />
          </button>
        </div>
      </div>
    );
  if (vsAI && level === null)
    return (
      <div className="setup-inner">
        <h3>
          <Es t="Elige la dificultad" />
        </h3>
        <div className="mode-grid">
          {['Fácil', 'Media', 'Difícil'].map((d, i) => (
            <button key={d} className="mode-card" onClick={() => setLevel(i)}>
              <Es t={d} />
              <span>{'❄'.repeat(i + 1)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  return kind === 'chess' ? <Chess {...props} diff={level ?? 1} /> : <Damas {...props} diff={level ?? 1} />;
}

function useCommentator(players: GameProps['players']) {
  const ai = players.find((p) => p.kind === 'ai');
  const commentator = ai?.charId ?? 'pablo';
  return (p: Phrase | Parameters<typeof say>[1], chance = 1) => say(commentator, p, { chance });
}

function finishWith(players: GameProps['players'], onFinish: GameProps['onFinish'], winnerIdx: number | null, level: number, kind: 'chess' | 'damas') {
  const g = players.findIndex((p) => p.id === 'gayane');
  const won = winnerIdx === g;
  const scores: Record<string, number> = {};
  players.forEach((p, i) => (scores[p.id] = winnerIdx === null ? 50 : i === winnerIdx ? 100 + level * 50 : 0));
  if (won && level >= 1 && players.some((p) => p.kind === 'ai')) bumpStat('chessWinsLevel');
  sfx(won ? 'win' : winnerIdx === null ? 'good' : 'lose');
  setTimeout(
    () =>
      onFinish({
        winnerId: winnerIdx === null ? null : players[winnerIdx].id,
        scores,
        gayaneScore: scores.gayane ?? 0,
        gayaneWon: won,
        gayanePlace: winnerIdx === null || won ? 1 : 2,
        detail: kind === 'chess' ? { es: 'Partida de ajedrez', hy: 'Շախմատային պարտիա' } : { es: 'Partida de damas', hy: 'Շաշկու պարտիա' },
      }),
    2600,
  );
}

function Chess({ players, onFinish, diff: level }: GameProps & { diff: number }) {
  const [hist, setHist] = useState<ChessState[]>([initialChess()]);
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState<CMove | null>(null);
  const [last, setLast] = useState<CMove | null>(null);
  const [over, setOver] = useState(false);
  const [promo, setPromo] = useState<CMove[] | null>(null);
  const s = hist[hist.length - 1];
  const turnIdx = s.turn === 'w' ? 0 : 1;
  const cur = players[turnIdx];
  const comment = useCommentator(players);
  const moves = legalMoves(s);
  const flip = false;

  function doMove(m: CMove) {
    const ns = makeMove(s, m);
    setHist([...hist, ns]);
    setLast(m);
    setSel(null);
    setHint(null);
    sfx(m.capture ? 'pop' : 'card');
    const mover = players[turnIdx];
    const st = status(ns);
    if (st === 'mate') {
      setOver(true);
      comment({ es: '¡Jaque mate!', hy: 'Շախ և մատ։' });
      finishWith(players, onFinish, turnIdx, level, 'chess');
      return;
    }
    if (st !== 'play') {
      setOver(true);
      comment({ es: 'Tablas. ¡Buena partida!', hy: 'Ոչ-ոքի։ Լավ պարտիա էր։' });
      finishWith(players, onFinish, null, level, 'chess');
      return;
    }
    if (inCheck(ns)) comment('check');
    else if (m.castle) comment({ es: '¡Enroque! El rey está a salvo.', hy: 'Փոխատեղում։ Արքան ապահով է։' }, 0.8);
    else if (m.promo) comment({ es: '¡Coronación! El peón se convierte en dama.', hy: 'Թագադրում։ Զինվորը դառնում է թագուհի։' });
    else if (m.capture) {
      const pc = PIECE_ES[m.capture.toLowerCase()];
      if (mover.kind === 'ai') comment({ es: `Me como tu ${pc.es}.`, hy: `Վերցնում եմ քո ${art(pc.hy)}։` }, 0.7);
      else comment({ es: `¡Oh! Te has comido mi ${pc.es}.`, hy: `Օ՜, դու վերցրիր իմ ${art(pc.hy)}։` }, 0.8);
    } else if (mover.kind === 'human') comment(Math.random() < 0.5 ? 'interesting' : 'thinking', 0.15);
  }

  // AI
  useEffect(() => {
    if (over || cur.kind !== 'ai') return;
    const t = setTimeout(() => {
      const m = bestMove(s, level);
      if (m) doMove(m);
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hist, over]);

  function click(i: number) {
    if (over || cur.kind !== 'human') return;
    if (sel !== null) {
      const ms = moves.filter((m) => m.from === sel && m.to === i);
      if (ms.length > 1) return setPromo(ms);
      if (ms.length === 1) return doMove(ms[0]);
    }
    if (s.b[i] && colorOf(s.b[i]) === s.turn) {
      setSel(i);
      sfx('click');
    } else setSel(null);
  }

  function undo() {
    const vsAI = players.some((p) => p.kind === 'ai');
    const k = vsAI ? 2 : 1;
    if (hist.length <= k) return;
    setHist(hist.slice(0, hist.length - k));
    setSel(null);
    setLast(null);
    comment({ es: 'Vale, puedes repetir la jugada.', hy: 'Լավ, կարող ես կրկնել քայլը։' }, 0.6);
  }

  function getHint() {
    const m = bestMove(s, 1);
    setHint(m);
    if (m) comment({ es: `Prueba a mover tu ${PIECE_ES[s.b[m.from].toLowerCase()].es}.`, hy: `Փորձիր շարժել քո ${art(PIECE_ES[s.b[m.from].toLowerCase()].hy)}։` });
  }

  const targets = new Set(sel !== null ? moves.filter((m) => m.from === sel).map((m) => m.to) : []);
  const checkSq = inCheck(s) ? s.b.indexOf(s.turn === 'w' ? 'K' : 'k') : -1;

  return (
    <div className="board-game">
      <div className="mem-top">
        {players.slice(0, 2).map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turnIdx}>
            <span className="pill">{i === 0 ? '♔' : '♚'}</span>
          </PlayerChip>
        ))}
      </div>
      <div className="chess-wrap">
        <div className="chess-board">
          {[...Array(64)].map((_, k) => {
            const i = flip ? 63 - k : k;
            const r = i >> 3;
            const c = i & 7;
            const p = s.b[i];
            const cls = [
              'csq',
              (r + c) % 2 ? 'dark' : 'light',
              sel === i ? 'sel' : '',
              targets.has(i) ? (p ? 'cap' : 'tgt') : '',
              last && (last.from === i || last.to === i) ? 'last' : '',
              hint && (hint.from === i || hint.to === i) ? 'hintsq' : '',
              checkSq === i ? 'check' : '',
            ].join(' ');
            return (
              <div key={i} className={cls} onClick={() => click(i)}>
                {p && <span className={`piece ${colorOf(p)}`}>{GLYPH[p.toUpperCase()]}</span>}
                {c === 0 && <span className="coord r">{8 - r}</span>}
                {r === 7 && <span className="coord c">{'abcdefgh'[c]}</span>}
              </div>
            );
          })}
        </div>
        <div className="chess-side">
          <div className="hint">
            {over ? (
              <Es t="Fin de la partida" />
            ) : cur.kind === 'ai' ? (
              <span>
                {cur.name}: <Es t="Piensa…" />
              </span>
            ) : (
              <span>
                <Es t="Te toca" /> — <b style={{ color: cur.color }}>{cur.name}</b> ({s.turn === 'w' ? <Es t="Blancas" hy="Սպիտակներ" /> : <Es t="Negras" hy="Սևեր" />})
              </span>
            )}
          </div>
          <div className="row">
            <Btn t="Deshacer" icon="↶" onClick={undo} disabled={over || cur.kind !== 'human'} />
            <Btn t="Pista" icon="💡" onClick={getHint} disabled={over || cur.kind !== 'human'} />
          </div>
        </div>
      </div>
      {promo && (
        <div className="modal-back">
          <div className="modal center">
            <h3>
              <Es t="Coronación" hy="Թագադրում" />
            </h3>
            <div className="row">
              {promo.map((m) => (
                <button
                  key={m.promo}
                  className="promo-btn"
                  onClick={() => {
                    setPromo(null);
                    doMove(m);
                  }}
                >
                  <span className={`piece ${colorOf(m.promo!)}`}>{GLYPH[m.promo!.toUpperCase()]}</span>
                  <Es t={PIECE_ES[m.promo!.toLowerCase()].es} hy={PIECE_ES[m.promo!.toLowerCase()].hy} inline={false} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Damas({ players, onFinish, diff: level }: GameProps & { diff: number }) {
  const [hist, setHist] = useState<DState[]>([initialDamas()]);
  const [sel, setSel] = useState<number | null>(null);
  const [partial, setPartial] = useState<number[]>([]);
  const [hint, setHint] = useState<DMove | null>(null);
  const [over, setOver] = useState(false);
  const s = hist[hist.length - 1];
  const turnIdx = s.turn === 'w' ? 0 : 1;
  const cur = players[turnIdx];
  const comment = useCommentator(players);
  const moves = damasMoves(s);
  const mustCapture = moves.some((m) => m.caps.length);

  function doMove(m: DMove) {
    const ns = applyDamas(s, m);
    setHist([...hist, ns]);
    setSel(null);
    setPartial([]);
    setHint(null);
    sfx(m.caps.length ? 'pop' : 'card');
    const mover = players[turnIdx];
    const st = damasStatus(ns);
    if (st === 'win') {
      setOver(true);
      comment(mover.kind === 'human' ? 'youWin' : 'iWin');
      finishWith(players, onFinish, turnIdx, level, 'damas');
      return;
    }
    if (st === 'draw') {
      setOver(true);
      comment({ es: 'Tablas. ¡Buena partida!', hy: 'Ոչ-ոքի։ Լավ պարտիա էր։' });
      finishWith(players, onFinish, null, level, 'damas');
      return;
    }
    const promoted = s.b[m.path[0]] !== ns.b[m.path[m.path.length - 1]];
    if (promoted) comment({ es: '¡Dama! Ahora puede moverse lejos.', hy: 'Թագուհի՜։ Հիմա կարող է հեռու շարժվել։' });
    else if (m.caps.length >= 2) comment(mover.kind === 'human' ? 'goodMove' : 'capture');
    else if (m.caps.length) comment(mover.kind === 'human' ? 'captured' : 'capture', 0.6);
    else comment('thinking', 0.1);
  }

  useEffect(() => {
    if (over || cur.kind !== 'ai') return;
    const t = setTimeout(() => {
      const m = bestDamas(s, level);
      if (m) doMove(m);
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hist, over]);

  // moves consistent with what the player has clicked so far
  const candidates = sel === null ? [] : moves.filter((m) => m.path[0] === sel && partial.every((p, k) => m.path[k + 1] === p));
  const targets = new Set(candidates.map((m) => m.path[partial.length + 1]).filter((x) => x !== undefined));

  function click(i: number) {
    if (over || cur.kind !== 'human') return;
    if (sel !== null && targets.has(i)) {
      const np = [...partial, i];
      const rest = candidates.filter((m) => m.path[np.length] === i);
      const done = rest.find((m) => m.path.length === np.length + 1);
      if (done && rest.length === 1) return doMove(done);
      if (done && rest.every((m) => m.path.length === np.length + 1)) return doMove(done);
      setPartial(np);
      sfx('click');
      return;
    }
    if (s.b[i] && s.b[i].toLowerCase() === s.turn && moves.some((m) => m.path[0] === i)) {
      setSel(i);
      setPartial([]);
      sfx('click');
    } else if (s.b[i] && s.b[i].toLowerCase() === s.turn && mustCapture) {
      comment({ es: '¡Recuerda! Comer es obligatorio.', hy: 'Հիշի՛ր։ Վերցնելը պարտադիր է։' }, 0.8);
    }
  }

  function undo() {
    const k = players.some((p) => p.kind === 'ai') ? 2 : 1;
    if (hist.length <= k) return;
    setHist(hist.slice(0, hist.length - k));
    setSel(null);
    setPartial([]);
  }

  return (
    <div className="board-game">
      <div className="mem-top">
        {players.slice(0, 2).map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turnIdx}>
            <span className="pill">{s.b.filter((x) => x && x.toLowerCase() === (i === 0 ? 'w' : 'b')).length}</span>
          </PlayerChip>
        ))}
      </div>
      <div className="chess-wrap">
        <div className="chess-board damas">
          {[...Array(64)].map((_, i) => {
            const r = i >> 3;
            const c = i & 7;
            const p = s.b[i];
            const inPath = sel !== null && (i === sel || partial.includes(i));
            const cls = ['csq', (r + c) % 2 ? 'dark' : 'light', inPath ? 'sel' : '', targets.has(i) ? 'tgt' : '', hint && hint.path.includes(i) ? 'hintsq' : ''].join(' ');
            return (
              <div key={i} className={cls} onClick={() => click(i)}>
                {p && <span className={`disc ${p.toLowerCase()} ${p === p.toUpperCase() ? 'king' : ''}`}>{p === p.toUpperCase() ? '♛' : ''}</span>}
              </div>
            );
          })}
        </div>
        <div className="chess-side">
          <div className="hint">
            {over ? (
              <Es t="Fin de la partida" />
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
          {mustCapture && !over && cur.kind === 'human' && (
            <div className="hint">
              <Es t="¡Tienes que comer!" hy="Պետք է վերցնես։" />
            </div>
          )}
          <div className="row">
            <Btn t="Deshacer" icon="↶" onClick={undo} disabled={over || cur.kind !== 'human'} />
            <Btn
              t="Pista"
              icon="💡"
              onClick={() => {
                setHint(bestDamas(s, 1));
                comment('help', 0.5);
              }}
              disabled={over || cur.kind !== 'human'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
