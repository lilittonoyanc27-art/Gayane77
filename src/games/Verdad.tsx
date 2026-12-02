import { useEffect, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { speak } from '../core/speech';
import { pick, shuffle } from '../core/util';
import { VERDADES, RETOS, type TruthDare } from '../data/content';
import { bumpStat } from '../core/rewards';
import { CHARS } from '../data/characters';
import { hyG } from '../core/names';

const AI_START: Phrase[] = [
  { es: '¡Vale, allá voy!', hy: 'Լավ, սկսում եմ։' },
  { es: 'Uf, ¡qué vergüenza! Bueno, lo hago.', hy: 'Ուֆ, ի՜նչ ամոթ է։ Լավ, անում եմ։' },
  { es: 'Esta es fácil para mí.', hy: 'Սա ինձ համար հեշտ է։' },
  { es: 'Mmm… déjame pensar un segundo.', hy: 'Մմմ… մի վայրկյան մտածեմ։' },
];
const AI_DONE: Phrase[] = [
  { es: '¡Ya está! ¿Qué os ha parecido?', hy: 'Վերջ։ Ինչպե՞ս էր։' },
  { es: '¡Hecho! Ahora le toca a otra persona.', hy: 'Արված է։ Հիմա ուրիշի հերթն է։' },
  { es: '¡Lo he conseguido!', hy: 'Ստացվեց։' },
];
const PRAISE: Phrase[] = [
  { es: '¡Muy bien dicho!', hy: 'Շատ լավ ասացիր։' },
  { es: '¡Qué valiente!', hy: 'Ի՜նչ համարձակ ես։' },
  { es: '¡Me ha encantado tu respuesta!', hy: 'Շատ դուր եկավ քո պատասխանը։' },
];

export default function Verdad({ players, quick, onFinish }: GameProps) {
  const n = players.length;
  const rounds = quick ? 1 : 2;
  const total = n * rounds;
  const [scores, setScores] = useState<number[]>(players.map(() => 0));
  const [done, setDone] = useState(0);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const [choice, setChoice] = useState<'v' | 'r' | null>(null);
  const [card, setCard] = useState<TruthDare | null>(null);
  const [timer, setTimer] = useState<number | null>(null);
  const counts = useRef(players.map(() => 0));
  const bags = useRef({ v: shuffle(VERDADES), r: shuffle(RETOS) });
  const friend = (ex?: number) => players.find((p, i) => p.kind === 'ai' && i !== ex)?.charId ?? 'lucia';

  function spin() {
    if (spinning) return;
    // fair selection: least-chosen players first
    const min = Math.min(...counts.current);
    const pool = players.map((_, i) => i).filter((i) => counts.current[i] === min);
    const t = pick(pool);
    counts.current[t]++;
    const slice = 360 / n;
    const targetDeg = t * slice;
    const base = angle - (angle % 360) + 360 * 4;
    setAngle(base + targetDeg);
    setSpinning(true);
    sfx('whoosh');
    setTimeout(() => {
      setSpinning(false);
      setTarget(t);
      setChoice(null);
      setCard(null);
      sfx('pop');
      const p = players[t];
      if (p.kind === 'human') say(friend(), { es: `¡Le toca a ${p.name}! ¿Verdad o reto?`, hy: `${hyG(p)} հերթն է։ Ճշմարտությո՞ւն, թե՞ մարտահրավեր։` });
    }, 3100);
  }

  function choose(c: 'v' | 'r') {
    const bag = bags.current[c];
    if (!bag.length) bags.current[c] = shuffle(c === 'v' ? VERDADES : RETOS);
    const k = bags.current[c].pop()!;
    setChoice(c);
    setCard(k);
    speak(k.es, { char: friend() });
    if (k.timer) setTimer(k.timer);
  }

  useEffect(() => {
    if (timer === null || timer <= 0) return;
    const t = setTimeout(() => setTimer((x) => (x === null ? null : x - 1)), 1000);
    if (timer === 1) sfx('good');
    return () => clearTimeout(t);
  }, [timer]);

  function complete(ok: boolean) {
    if (target === null) return;
    const pts = ok ? (choice === 'r' ? 20 : 10) : 0;
    const ns = scores.map((v, i) => (i === target ? v + pts : v));
    setScores(ns);
    if (ok && players[target].kind === 'human') {
      say(friend(target), pick(PRAISE));
      if (choice === 'r' && players[target].id === 'gayane') bumpStat('retos');
    }
    setTimer(null);
    setCard(null);
    setChoice(null);
    setTarget(null);
    const nd = done + 1;
    setDone(nd);
    if (nd >= total) finish(ns);
  }

  function finish(ns: number[]) {
    const g = players.findIndex((p) => p.id === 'gayane');
    const ranking = [...players.keys()].sort((a, b) => ns[b] - ns[a]);
    const won = ns[g] >= ns[ranking[0]];
    const res: Record<string, number> = {};
    players.forEach((p, i) => (res[p.id] = ns[i]));
    sfx(won ? 'win' : 'good');
    say(friend(), won ? 'youWin' : 'lastGame');
    setTimeout(() => onFinish({ winnerId: players[ranking[0]].id, scores: res, gayaneScore: ns[g], gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }), 2000);
  }

  // AI players take their own turns
  useEffect(() => {
    if (target === null || players[target].kind !== 'ai') return;
    const p = players[target];
    const t1 = setTimeout(() => {
      choose(Math.random() < 0.5 ? 'v' : 'r');
      say(p.charId!, pick(AI_START));
    }, 1200);
    const t2 = setTimeout(() => {
      say(p.charId!, pick(AI_DONE));
      complete(Math.random() < 0.85);
    }, 6500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const r = 120;
  return (
    <div className="verdad">
      <div className="vd-circle">
        {players.map((p, i) => {
          const a = ((i * 360) / n - 90) * (Math.PI / 180);
          const c = p.charId ? CHARS[p.charId] : null;
          return (
            <div key={p.id} className={`vd-seat ${target === i ? 'on' : ''}`} style={{ transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`, borderColor: p.color }}>
              <span className="pchip-av" style={{ background: p.color }}>
                {c?.emoji ?? p.name[0]}
              </span>
              <span>{p.name}</span>
              <span className="pill">{scores[i]}</span>
            </div>
          );
        })}
        <div className="vd-bottle" style={{ transform: `rotate(${angle}deg)`, transition: spinning ? 'transform 3s cubic-bezier(.17,.67,.21,1)' : 'none' }}>
          <svg viewBox="0 0 40 120" width="34" height="104">
            <rect x="15" y="2" width="10" height="10" rx="2" fill="#e8c46a" />
            <path d="M15 12 h10 v22 q12 10 12 26 v52 q0 6 -6 6 h-22 q-6 0 -6 -6 v-52 q0 -16 12 -26 z" fill="#7fd0a8" stroke="#3f8f6e" strokeWidth="2" />
            <rect x="6" y="62" width="28" height="26" rx="3" fill="#f3b6d2" />
            <text x="20" y="80" textAnchor="middle" fontSize="12">❄</text>
          </svg>
        </div>
      </div>
      <div className="vd-panel">
        <div className="muted">
          <Es t="Ronda" /> {Math.min(rounds, Math.floor(done / n) + 1)}/{rounds}
        </div>
        {target === null && <Btn t="Girar la botella" icon="🍾" className="primary" onClick={spin} disabled={spinning} />}
        {target !== null && !card && players[target].kind === 'human' && (
          <div className="row">
            <Btn t="Verdad" icon="💬" className="primary" onClick={() => choose('v')} />
            <Btn t="Reto" icon="⭐" className="primary" onClick={() => choose('r')} />
          </div>
        )}
        {card && (
          <div className={`vd-card ${choice === 'r' ? 'reto' : ''}`}>
            <div className="vd-kind">
              <Es t={choice === 'r' ? 'Reto' : 'Verdad'} />
            </div>
            <p>
              <Es t={card.es} hy={card.hy} />
            </p>
            {timer !== null && <div className={`vd-timer ${timer === 0 ? 'end' : ''}`}>⏱ {timer}</div>}
            {target !== null && players[target].kind === 'human' && (
              <div className="row">
                <Btn t="¡Hecho!" className="primary" onClick={() => complete(true)} />
                <Btn t="Saltar" onClick={() => complete(false)} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
