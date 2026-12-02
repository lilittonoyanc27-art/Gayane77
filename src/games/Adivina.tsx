import { useEffect, useMemo, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { rand } from '../core/util';
import { PassDevice, PlayerChip } from '../ui/common';

interface Person {
  name: string;
  girl: boolean;
  long: boolean;
  hair: 'rubio' | 'castaño' | 'negro' | 'pelirrojo';
  eyes: 'azules' | 'verdes' | 'marrones';
  gafas: boolean;
  gorro: boolean;
  bufanda: boolean;
  pecas: boolean;
}

const HAIR: Record<string, Person['hair']> = { r: 'rubio', c: 'castaño', n: 'negro', p: 'pelirrojo' };
const EYES: Record<string, Person['eyes']> = { a: 'azules', v: 'verdes', m: 'marrones' };
const RAW = `Ana 1 1 c v 0 0 1 0
Bea 1 0 r a 1 0 0 1
Carla 1 1 n m 0 1 0 0
Diana 1 1 p v 0 0 0 1
Elena 1 0 c m 1 0 1 0
Flor 1 1 r a 0 1 1 0
Inés 1 0 n v 0 0 0 0
Julia 1 1 c a 1 1 0 0
Laura 1 1 n v 0 0 1 1
Nuria 1 0 p m 0 1 0 0
Sara 1 1 r m 1 0 0 0
Vera 1 0 c a 0 0 1 1
Álex 0 0 r v 0 1 0 0
Bruno 0 0 n m 1 0 1 0
Carlos 0 1 c a 0 0 0 1
Dani 0 0 p a 1 0 0 1
Emilio 0 0 c m 0 1 1 0
Hugo 0 1 n v 0 0 1 0
Iván 0 0 r m 1 1 0 0
Jorge 0 0 n a 0 0 0 0
Leo 0 1 r v 1 0 0 0
Marcos 0 0 c v 0 0 1 1
Nico 0 0 p m 0 1 1 1
Óscar 0 1 n m 1 1 1 0`;

export const PEOPLE: Person[] = RAW.split('\n').map((l) => {
  const [name, g, lg, h, e, ga, go, bu, pe] = l.trim().split(' ');
  return { name, girl: g === '1', long: lg === '1', hair: HAIR[h], eyes: EYES[e], gafas: ga === '1', gorro: go === '1', bufanda: bu === '1', pecas: pe === '1' };
});

interface Q {
  q: Phrase;
  yes: Phrase;
  no: Phrase;
  test: (p: Person) => boolean;
}

const QS: Q[] = [
  { q: { es: '¿Es una chica?', hy: 'Աղջի՞կ է։' }, yes: { es: 'Sí, es una chica.', hy: 'Այո, աղջիկ է։' }, no: { es: 'No, es un chico.', hy: 'Ոչ, տղա է։' }, test: (p) => p.girl },
  { q: { es: '¿Tiene el pelo largo?', hy: 'Երկար մազեր ունի՞։' }, yes: { es: 'Sí, tiene el pelo largo.', hy: 'Այո, երկար մազեր ունի։' }, no: { es: 'No, tiene el pelo corto.', hy: 'Ոչ, կարճ մազեր ունի։' }, test: (p) => p.long },
  { q: { es: '¿Tiene el pelo rubio?', hy: 'Շիկահե՞ր է։' }, yes: { es: 'Sí, tiene el pelo rubio.', hy: 'Այո, շիկահեր է։' }, no: { es: 'No, no tiene el pelo rubio.', hy: 'Ոչ, շիկահեր չէ։' }, test: (p) => p.hair === 'rubio' },
  { q: { es: '¿Tiene el pelo castaño?', hy: 'Շագանակագույն մազեր ունի՞։' }, yes: { es: 'Sí, tiene el pelo castaño.', hy: 'Այո, շագանակագույն մազեր ունի։' }, no: { es: 'No, no tiene el pelo castaño.', hy: 'Ոչ, շագանակագույն մազեր չունի։' }, test: (p) => p.hair === 'castaño' },
  { q: { es: '¿Tiene el pelo negro?', hy: 'Սև մազեր ունի՞։' }, yes: { es: 'Sí, tiene el pelo negro.', hy: 'Այո, սև մազեր ունի։' }, no: { es: 'No, no tiene el pelo negro.', hy: 'Ոչ, սև մազեր չունի։' }, test: (p) => p.hair === 'negro' },
  { q: { es: '¿Es pelirrojo o pelirroja?', hy: 'Կարմրահե՞ր է։' }, yes: { es: 'Sí, tiene el pelo rojo.', hy: 'Այո, կարմրահեր է։' }, no: { es: 'No, no es pelirrojo.', hy: 'Ոչ, կարմրահեր չէ։' }, test: (p) => p.hair === 'pelirrojo' },
  { q: { es: '¿Tiene los ojos azules?', hy: 'Կապույտ աչքեր ունի՞։' }, yes: { es: 'Sí, tiene los ojos azules.', hy: 'Այո, կապույտ աչքեր ունի։' }, no: { es: 'No, no tiene los ojos azules.', hy: 'Ոչ, կապույտ աչքեր չունի։' }, test: (p) => p.eyes === 'azules' },
  { q: { es: '¿Tiene los ojos verdes?', hy: 'Կանաչ աչքեր ունի՞։' }, yes: { es: 'Sí, tiene los ojos verdes.', hy: 'Այո, կանաչ աչքեր ունի։' }, no: { es: 'No, no tiene los ojos verdes.', hy: 'Ոչ, կանաչ աչքեր չունի։' }, test: (p) => p.eyes === 'verdes' },
  { q: { es: '¿Tiene los ojos marrones?', hy: 'Շագանակագույն աչքեր ունի՞։' }, yes: { es: 'Sí, tiene los ojos marrones.', hy: 'Այո, շագանակագույն աչքեր ունի։' }, no: { es: 'No, no tiene los ojos marrones.', hy: 'Ոչ, շագանակագույն աչքեր չունի։' }, test: (p) => p.eyes === 'marrones' },
  { q: { es: '¿Lleva gafas?', hy: 'Ակնո՞ց է կրում։' }, yes: { es: 'Sí, lleva gafas.', hy: 'Այո, ակնոց է կրում։' }, no: { es: 'No, no lleva gafas.', hy: 'Ոչ, ակնոց չի կրում։' }, test: (p) => p.gafas },
  { q: { es: '¿Lleva un gorro?', hy: 'Գլխա՞րկ է կրում։' }, yes: { es: 'Sí, lleva un gorro.', hy: 'Այո, գլխարկ է կրում։' }, no: { es: 'No, no lleva gorro.', hy: 'Ոչ, գլխարկ չի կրում։' }, test: (p) => p.gorro },
  { q: { es: '¿Lleva bufanda?', hy: 'Շա՞րֆ է կրում։' }, yes: { es: 'Sí, lleva bufanda.', hy: 'Այո, շարֆ է կրում։' }, no: { es: 'No, no lleva bufanda.', hy: 'Ոչ, շարֆ չի կրում։' }, test: (p) => p.bufanda },
  { q: { es: '¿Tiene pecas?', hy: 'Պեպեններ ունի՞։' }, yes: { es: 'Sí, tiene pecas.', hy: 'Այո, պեպեններ ունի։' }, no: { es: 'No, no tiene pecas.', hy: 'Ոչ, պեպեններ չունի։' }, test: (p) => p.pecas },
];

const HAIR_HEX = { rubio: '#e8c46a', castaño: '#8a5a33', negro: '#2a2230', pelirrojo: '#d0582e' };
const EYE_HEX = { azules: '#3d8fe0', verdes: '#3aa66a', marrones: '#6b3f22' };
const SKINS = ['#f6d7c0', '#eec1a0', '#d9a07a', '#f1cbb0', '#c98d68', '#f3d2bd'];

export function Face({ p, idx }: { p: Person; idx: number }) {
  const hc = HAIR_HEX[p.hair];
  const skin = SKINS[idx % SKINS.length];
  return (
    <svg viewBox="0 0 100 110" className="face">
      {p.long && <path d="M18 50 Q14 98 30 100 L70 100 Q86 98 82 50 Z" fill={hc} />}
      <ellipse cx="50" cy="52" rx="30" ry="34" fill={skin} />
      {/* hair top */}
      <path d={p.girl ? 'M20 50 Q22 14 50 14 Q78 14 80 50 Q70 30 50 30 Q30 30 20 50Z' : 'M21 46 Q24 16 50 16 Q76 16 79 46 Q72 32 50 32 Q28 32 21 46Z'} fill={hc} />
      {/* eyes */}
      {[38, 62].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="52" rx="6" ry="6.5" fill="#fff" />
          <circle cx={x} cy="53" r="3.6" fill={EYE_HEX[p.eyes]} />
          <circle cx={x + 1} cy="52" r="1.2" fill="#fff" />
        </g>
      ))}
      {p.gafas && (
        <g fill="none" stroke="#4b3a6b" strokeWidth="2.2">
          <circle cx="38" cy="52" r="9" />
          <circle cx="62" cy="52" r="9" />
          <path d="M47 52 L53 52" />
        </g>
      )}
      {p.pecas && (
        <g fill="#c97b5a">
          {[[33, 64], [37, 66], [41, 64], [59, 64], [63, 66], [67, 64]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.1" />
          ))}
        </g>
      )}
      <path d="M41 72 Q50 79 59 72" stroke="#b0405f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {p.gorro && (
        <g>
          <path d="M18 40 Q20 6 50 6 Q80 6 82 40 Z" fill="#c26fd1" />
          <rect x="16" y="34" width="68" height="9" rx="4" fill="#f1e2ff" />
          <circle cx="50" cy="6" r="6" fill="#fff" />
        </g>
      )}
      {p.bufanda && <path d="M24 88 Q50 98 76 88 L78 98 Q50 108 22 98 Z" fill="#ee7fb0" />}
    </svg>
  );
}

export default function Adivina({ players, onFinish }: GameProps) {
  const two = players.slice(0, 2);
  const [secrets] = useState(() => {
    const a = rand(PEOPLE.length);
    let b = rand(PEOPLE.length);
    while (b === a) b = rand(PEOPLE.length);
    return [a, b];
  });
  // flipped[player] = set of eliminated indexes on that player's board
  const [flipped, setFlipped] = useState<Set<number>[]>([new Set(), new Set()]);
  const [asked, setAsked] = useState<number[][]>([[], []]);
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<'ask' | 'flip' | 'guess' | 'answer' | 'over' | 'handoff'>(two.filter((p) => p.kind === 'human').length > 1 ? 'handoff' : 'ask');
  const [lastAnswer, setLastAnswer] = useState<Phrase | null>(null);
  const [aiQ, setAiQ] = useState<number | null>(null);
  const [warn, setWarn] = useState(false);
  const [count, setCount] = useState([0, 0]);
  const cur = two[turn];
  const opp = 1 - turn;
  const g = two.findIndex((p) => p.id === 'gayane');
  const viewer = cur.kind === 'human' ? turn : two.findIndex((p) => p.kind === 'human');
  const voice = (pi: number) => two[pi].charId ?? 'profesora';

  const candidates = (pi: number) => PEOPLE.map((_, i) => i).filter((i) => !flipped[pi].has(i));

  function finish(winner: number) {
    setPhase('over');
    const won = winner === g;
    sfx(won ? 'win' : 'lose');
    say(two.find((p) => p.kind === 'ai')?.charId ?? 'lucia', won ? 'youWin' : 'iWin');
    const scores: Record<string, number> = {};
    two.forEach((p, i) => (scores[p.id] = i === winner ? Math.max(20, 100 - count[i] * 6) : 0));
    setTimeout(
      () => onFinish({ winnerId: two[winner].id, scores, gayaneScore: scores.gayane ?? 0, gayaneWon: won, gayanePlace: won ? 1 : 2, detail: { es: `El personaje era ${PEOPLE[secrets[1 - g]].name}.`, hy: `Կերպարը ${PEOPLE[secrets[1 - g]].name} էր։` } }),
      2600,
    );
  }

  function humanAsk(qi: number) {
    if (phase !== 'ask') return;
    const target = PEOPLE[secrets[opp]];
    const ans = QS[qi].test(target) ? QS[qi].yes : QS[qi].no;
    setAsked((a) => a.map((x, i) => (i === turn ? [...x, qi] : x)));
    setCount((c) => c.map((x, i) => (i === turn ? x + 1 : x)));
    setLastAnswer(ans);
    say(voice(opp), ans);
    setPhase('flip');
  }

  function toggle(i: number) {
    if (phase === 'guess') {
      sfx(i === secrets[opp] ? 'good' : 'bad');
      if (i === secrets[opp]) finish(turn);
      else {
        say(voice(opp), { es: `¡No! Era ${PEOPLE[secrets[opp]].name}.`, hy: `Ո՛չ։ Դա ${PEOPLE[secrets[opp]].name} էր։` });
        finish(opp);
      }
      return;
    }
    if (phase !== 'flip' && phase !== 'ask') return;
    sfx('flip');
    setFlipped((f) => f.map((s, k) => (k === turn ? new Set(s.has(i) ? [...s].filter((x) => x !== i) : [...s, i]) : s)));
  }

  function endTurn() {
    setLastAnswer(null);
    const nt = opp;
    setTurn(nt);
    setPhase(two[nt].kind === 'human' && two.filter((p) => p.kind === 'human').length > 1 ? 'handoff' : 'ask');
  }

  // auto-flip helper (for convenience after answer)
  function autoFlip() {
    if (!lastAnswer || !asked[turn].length) return;
    const qi = asked[turn][asked[turn].length - 1];
    const yes = QS[qi].test(PEOPLE[secrets[opp]]);
    setFlipped((f) => f.map((s, k) => (k === turn ? new Set([...s, ...PEOPLE.map((p, i) => i).filter((i) => QS[qi].test(PEOPLE[i]) !== yes)]) : s)));
    sfx('flip');
  }

  // AI turn
  useEffect(() => {
    if (cur.kind !== 'ai' || phase !== 'ask') return;
    const t = setTimeout(() => {
      const cand = candidates(turn);
      if (cand.length === 1) {
        say(cur.charId!, { es: `¿Es ${PEOPLE[cand[0]].name}?`, hy: `Դա ${PEOPLE[cand[0]].name} է՞։` });
        setTimeout(() => (cand[0] === secrets[opp] ? finish(turn) : finish(opp)), 1500);
        setPhase('over');
        return;
      }
      // best split question
      let best = 0;
      let bestScore = -1;
      QS.forEach((q, qi) => {
        if (asked[turn].includes(qi)) return;
        const yes = cand.filter((i) => q.test(PEOPLE[i])).length;
        const s = Math.min(yes, cand.length - yes) + Math.random() * 0.5;
        if (s > bestScore) {
          bestScore = s;
          best = qi;
        }
      });
      setAsked((a) => a.map((x, i) => (i === turn ? [...x, best] : x)));
      setCount((c) => c.map((x, i) => (i === turn ? x + 1 : x)));
      setAiQ(best);
      say(cur.charId!, QS[best].q);
      setPhase('answer');
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, phase]);

  function humanAnswer(yes: boolean) {
    if (aiQ === null) return;
    const truth = QS[aiQ].test(PEOPLE[secrets[opp]]);
    if (yes !== truth) {
      setWarn(true);
      sfx('bad');
      return;
    }
    setWarn(false);
    sfx('click');
    const q = QS[aiQ];
    setFlipped((f) => f.map((s, k) => (k === turn ? new Set([...s, ...PEOPLE.map((p, i) => i).filter((i) => q.test(PEOPLE[i]) !== truth)]) : s)));
    const left = PEOPLE.length - flipped[turn].size;
    if (left < 6) say(cur.charId!, 'winning', { chance: 0.3 });
    setAiQ(null);
    setTimeout(() => {
      say(cur.charId!, 'myTurn', { chance: 0.2 });
      endTurn();
    }, 700);
  }

  const board = useMemo(() => PEOPLE.map((p, i) => ({ p, i })), []);
  const viewerBoard = viewer;
  const mySecret = secrets[viewer];

  return (
    <div className="adivina">
      <div className="adv-top">
        {two.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className="pill">{PEOPLE.length - flipped[i].size}</span>
          </PlayerChip>
        ))}
        <div className="adv-secret">
          <span className="muted">
            <Es t="Tu personaje secreto" hy="Քո գաղտնի կերպարը" />:
          </span>
          <div className="adv-mini">
            <Face p={PEOPLE[mySecret]} idx={mySecret} />
            <b>{PEOPLE[mySecret].name}</b>
          </div>
        </div>
      </div>

      <div className="adv-grid">
        {board.map(({ p, i }) => (
          <button key={i} className={`adv-card ${flipped[viewerBoard].has(i) ? 'down' : ''} ${phase === 'guess' ? 'guessing' : ''}`} onClick={() => cur.kind === 'human' && viewer === turn && toggle(i)}>
            <Face p={p} idx={i} />
            <span>{p.name}</span>
          </button>
        ))}
      </div>

      <div className="adv-panel">
        {cur.kind === 'human' && phase === 'ask' && (
          <>
            <div className="hint">
              <Es t="Haz una pregunta:" hy="Հարց տուր՝" />
            </div>
            <div className="adv-qs">
              {QS.map((q, qi) => (
                <button key={qi} className={`chipbtn ${asked[turn].includes(qi) ? 'used' : ''}`} onClick={() => humanAsk(qi)}>
                  {q.q.es}
                </button>
              ))}
            </div>
            <Btn t="Adivinar" icon="🎯" onClick={() => setPhase('guess')} />
          </>
        )}
        {cur.kind === 'human' && phase === 'flip' && lastAnswer && (
          <>
            <div className="adv-answer">
              <span className="muted">
                <Es t={QS[asked[turn][asked[turn].length - 1]].q.es} hy={QS[asked[turn][asked[turn].length - 1]].q.hy} />
              </span>
              <b>
                <Es t={lastAnswer.es} hy={lastAnswer.hy} />
              </b>
            </div>
            <div className="hint">
              <Es t="Toca las caras que no encajan." hy="Հպիր այն դեմքերին, որոնք չեն համապատասխանում։" />
            </div>
            <div className="row">
              <Btn t="Descartar automáticamente" hy="Ավտոմատ հեռացնել" icon="✨" onClick={autoFlip} />
              <Btn t="Adivinar" icon="🎯" onClick={() => setPhase('guess')} />
              <Btn t="Terminar turno" className="primary" onClick={endTurn} />
            </div>
          </>
        )}
        {phase === 'guess' && (
          <div className="hint">
            <Es t="Toca el personaje que crees que es." hy="Հպիր այն կերպարին, որը կարծում ես, թե գաղտնին է։" />{' '}
            <Btn t="Cancelar" onClick={() => setPhase(lastAnswer ? 'flip' : 'ask')} />
          </div>
        )}
        {phase === 'answer' && aiQ !== null && (
          <div className="adv-answer">
            <b>
              {cur.name}: <Es t={QS[aiQ].q.es} hy={QS[aiQ].q.hy} char={cur.charId} />
            </b>
            <div className="row">
              <Btn t="Sí" className="primary" onClick={() => humanAnswer(true)} />
              <Btn t="No" onClick={() => humanAnswer(false)} />
            </div>
            {warn && (
              <div className="quiz-fb ko">
                <Es t="¡Ojo! Mira bien a tu personaje secreto." hy="Ուշադի՛ր։ Լավ նայիր քո գաղտնի կերպարին։" />
              </div>
            )}
          </div>
        )}
        {cur.kind === 'ai' && phase === 'ask' && (
          <div className="hint">
            {cur.name}: <Es t="Piensa…" />
          </div>
        )}
      </div>
      {phase === 'handoff' && <PassDevice player={cur} onReady={() => setPhase('ask')} />}
    </div>
  );
}
