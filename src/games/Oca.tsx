import { useEffect, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { numberToSpanish, sleep } from '../core/util';
import { Dice, PlayerChip } from '../ui/common';
import { askQuiz } from '../ui/Quiz';
import { hyN } from '../core/names';

const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
const COPOS = [3, 8, 16, 21, 29, 34, 39, 47, 52, 61];

interface Special {
  emoji: string;
  es: string;
  hy: string;
}

function special(k: number): Special | null {
  if (k === 63) return { emoji: '🏡', es: 'Jardín de la oca', hy: 'Սագի այգի' };
  if (OCAS.includes(k)) return { emoji: '🪿', es: 'Oca', hy: 'Սագ' };
  if (k === 6 || k === 12) return { emoji: '🌉', es: 'Puente', hy: 'Կամուրջ' };
  if (k === 19) return { emoji: '🏠', es: 'Posada', hy: 'Իջևանատուն' };
  if (k === 26 || k === 53) return { emoji: '🎲', es: 'Dados', hy: 'Զառեր' };
  if (k === 31) return { emoji: '🧊', es: 'Lago helado', hy: 'Սառած լիճ' };
  if (k === 42) return { emoji: '🌀', es: 'Laberinto', hy: 'Լաբիրինթոս' };
  if (k === 56) return { emoji: '🕳️', es: 'Cueva de hielo', hy: 'Սառցե քարանձավ' };
  if (k === 58) return { emoji: '🌨️', es: 'Avalancha', hy: 'Ձնահյուս' };
  if (COPOS.includes(k)) return { emoji: '❄️', es: 'Copo de nieve', hy: 'Ձյան փաթիլ' };
  return null;
}

const DECOR = ['🌲', '⛄', '🏘️', '🏔️', '🌲', '🛷', '🎄', '⛪'];

const COLS = 9;
function pos(k: number): { r: number; c: number } {
  const i = k - 1;
  const row = Math.floor(i / COLS);
  const c0 = i % COLS;
  return { r: 6 - row, c: row % 2 === 0 ? c0 : COLS - 1 - c0 };
}

export default function Oca({ players, onFinish }: GameProps) {
  const [at, setAt] = useState<number[]>(players.map(() => 0));
  const [skip, setSkip] = useState<number[]>(players.map(() => 0));
  const [turn, setTurn] = useState(0);
  const [dice, setDice] = useState([1]);
  const [rolling, setRolling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Phrase[]>([{ es: '¡Empieza la carrera hacia el jardín de la oca!', hy: 'Սկսվում է մրցավազքը դեպի սագի այգի։' }]);
  const [over, setOver] = useState(false);
  const ref = useRef({ at, skip });
  ref.current = { at, skip };
  const cur = players[turn];
  const addLog = (p: Phrase) => setLog((l) => [p, ...l].slice(0, 5));
  const friend = (except?: number) => players.find((p, i) => p.kind === 'ai' && i !== except)?.charId ?? 'lucia';

  const setPos = (pi: number, v: number) => {
    const a = ref.current.at.slice();
    a[pi] = v;
    ref.current.at = a;
    setAt(a);
  };

  async function walk(pi: number, from: number, steps: number) {
    let p = from;
    let dir = 1;
    for (let s = 0; s < steps; s++) {
      if (p === 63) dir = -1;
      p += dir;
      setPos(pi, p);
      sfx('click');
      await sleep(160);
    }
    return p;
  }

  function finishGame(w: number) {
    setOver(true);
    const g = players.findIndex((p) => p.id === 'gayane');
    const won = w === g;
    sfx(won ? 'win' : 'lose');
    say(friend(w), won ? 'youWin' : 'interesting');
    if (!won && players[w].kind === 'ai') setTimeout(() => say(players[w].charId!, 'iWin'), 1500);
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = ref.current.at[i]));
    const ranking = [...players.keys()].sort((a, b) => ref.current.at[b] - ref.current.at[a]);
    setTimeout(
      () => onFinish({ winnerId: players[w].id, scores, gayaneScore: won ? 100 : ref.current.at[g], gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }),
      2400,
    );
  }

  async function play() {
    if (busy || over) return;
    setBusy(true);
    const pi = turn;
    const p = players[pi];
    if (ref.current.skip[pi] > 0) {
      const s = ref.current.skip.slice();
      s[pi]--;
      setSkip(s);
      addLog({ es: `${p.name} pierde el turno.`, hy: `${hyN(p)} բաց է թողնում հերթը։` });
      await sleep(900);
      setTurn((pi + 1) % players.length);
      setBusy(false);
      return;
    }
    setRolling(true);
    sfx('dice');
    await sleep(700);
    const d = 1 + Math.floor(Math.random() * 6);
    setDice([d]);
    setRolling(false);
    addLog({ es: `${p.name} saca un ${numberToSpanish(d)}.`, hy: `${hyN(p)} գցում է ${d}։` });
    let k = await walk(pi, ref.current.at[pi], d);
    let again = false;
    // resolve chained specials
    for (let guard = 0; guard < 4; guard++) {
      if (k === 63) {
        addLog({ es: `¡${p.name} llega al jardín de la oca!`, hy: `${hyN(p)} հասնում է սագի այգի։` });
        finishGame(pi);
        return;
      }
      if (OCAS.includes(k)) {
        const nx = OCAS.find((o) => o > k) ?? 63;
        addLog({ es: 'De oca a oca y tiro porque me toca.', hy: 'Սագից սագ, և նորից եմ գցում, որովհետև իմ հերթն է։' });
        sfx('whoosh');
        await sleep(500);
        k = nx;
        setPos(pi, k);
        again = true;
        continue;
      }
      if (k === 6) {
        addLog({ es: 'De puente a puente y tiro porque me lleva la corriente.', hy: 'Կամրջից կամուրջ, և նորից եմ գցում, որովհետև հոսանքն ինձ տանում է։' });
        await sleep(500);
        k = 12;
        setPos(pi, k);
        again = true;
        continue;
      }
      if (k === 26 || k === 53) {
        addLog({ es: 'De dado a dado y tiro porque me ha tocado.', hy: 'Զառից զառ, և նորից եմ գցում, որովհետև ինձ բաժին հասավ։' });
        await sleep(500);
        k = k === 26 ? 53 : 26;
        setPos(pi, k);
        again = true;
        break;
      }
      if (k === 19) {
        addLog({ es: 'Te quedas a dormir en la posada: pierdes un turno.', hy: 'Գիշերում ես իջևանատանը՝ բաց ես թողնում մեկ հերթ։' });
        setSkip((s) => s.map((v, i) => (i === pi ? 1 : v)));
        ref.current.skip = ref.current.skip.map((v, i) => (i === pi ? 1 : v));
      } else if (k === 31 || k === 56) {
        addLog(
          k === 31
            ? { es: 'Te resbalas en el lago helado: pierdes dos turnos.', hy: 'Սայթաքում ես սառած լճի վրա՝ բաց ես թողնում երկու հերթ։' }
            : { es: 'Te pierdes en la cueva de hielo: pierdes dos turnos.', hy: 'Մոլորվում ես սառցե քարանձավում՝ բաց ես թողնում երկու հերթ։' },
        );
        setSkip((s) => s.map((v, i) => (i === pi ? 2 : v)));
        ref.current.skip = ref.current.skip.map((v, i) => (i === pi ? 2 : v));
        if (p.kind === 'ai') say(p.charId!, 'badLuck', { chance: 0.7 });
      } else if (k === 42) {
        addLog({ es: 'Te pierdes en el laberinto: vuelves a la casilla treinta.', hy: 'Մոլորվում ես լաբիրինթոսում՝ վերադառնում ես երեսուներորդ վանդակ։' });
        await sleep(500);
        k = 30;
        setPos(pi, k);
      } else if (k === 58) {
        addLog({ es: '¡Avalancha! Vuelves a empezar desde la casilla uno.', hy: 'Ձնահյո՜ւս։ Նորից սկսում ես առաջին վանդակից։' });
        sfx('crash');
        await sleep(500);
        k = 1;
        setPos(pi, k);
        say(p.kind === 'ai' ? p.charId! : friend(), p.kind === 'ai' ? 'badLuck' : 'encourage');
      } else if (COPOS.includes(k)) {
        if (p.kind === 'human') {
          const ok = await askQuiz();
          if (ok) {
            again = true;
            addLog({ es: '¡Respuesta correcta! Vuelves a tirar.', hy: 'Ճիշտ պատասխան։ Նորից ես գցում։' });
            say(friend(), 'goodMove', { chance: 0.6 });
          } else say(friend(), 'almost', { chance: 0.6 });
        } else if (Math.random() < 0.55) {
          again = true;
          addLog({ es: `${p.name} acierta la pregunta y vuelve a tirar.`, hy: `${hyN(p)} ճիշտ է պատասխանում և նորից է գցում։` });
        }
      }
      break;
    }
    // tease the leader
    const g = players.findIndex((x) => x.id === 'gayane');
    if (pi === g && k > 45 && Math.random() < 0.4) say(friend(), 'winning');
    await sleep(450);
    if (!again) setTurn((pi + 1) % players.length);
    setBusy(false);
  }

  // AI driver + voice prompt for humans
  useEffect(() => {
    if (over || busy) return;
    if (cur.kind === 'ai') {
      const t = setTimeout(play, 800);
      return () => clearTimeout(t);
    }
    say(friend(), 'yourTurn', { chance: 0.25, replaceName: cur.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, busy, over]);

  return (
    <div className="oca">
      <div className="oca-board">
        {[...Array(63)].map((_, i) => {
          const k = i + 1;
          const { r, c } = pos(k);
          const sp = special(k);
          return (
            <div key={k} className={`oca-sq ${sp ? 'sp' : ''} ${OCAS.includes(k) ? 'goose' : ''} ${k === 63 ? 'goal' : ''}`} style={{ gridRow: r + 1, gridColumn: c + 1 }}>
              <span className="oca-n">{k}</span>
              {sp ? (
                <Es t={sp.es} hy={sp.hy} inline={false} className="oca-ico">
                  {sp.emoji}
                </Es>
              ) : (
                <span className="oca-decor">{k % 4 === 2 ? DECOR[k % DECOR.length] : ''}</span>
              )}
              <div className="oca-tokens">
                {at.map((a, pi) =>
                  a === k ? (
                    <span key={pi} className="token" style={{ background: players[pi].color }}>
                      {players[pi].name[0]}
                    </span>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="oca-side">
        <div className="oca-start">
          <Es t="Salida" />:{' '}
          {at.map((a, pi) =>
            a === 0 ? (
              <span key={pi} className="token" style={{ background: players[pi].color }}>
                {players[pi].name[0]}
              </span>
            ) : null,
          )}
        </div>
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className="pill">
              {at[i]}
              {skip[i] ? ` ⏸${skip[i]}` : ''}
            </span>
          </PlayerChip>
        ))}
        <Dice values={dice} rolling={rolling} />
        {cur.kind === 'human' && !over && <Btn t="Tirar el dado" icon="🎲" className="primary" onClick={play} disabled={busy} />}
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
