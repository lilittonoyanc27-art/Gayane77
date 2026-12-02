import { useEffect, useRef, useState } from 'react';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { numberToSpanish, pick, sleep } from '../core/util';
import { Dice, PlayerChip } from '../ui/common';
import { askQuiz } from '../ui/Quiz';
import { hyN, hyD } from '../core/names';

type SqType = 'go' | 'prop' | 'quiz' | 'luck' | 'tax' | 'rest' | 'market' | 'storm';
interface Sq {
  type: SqType;
  es: string;
  hy: string;
  price?: number;
  group?: number;
  emoji: string;
}

const GROUP_COLORS = ['#f3a6c8', '#c3a2ef', '#8fcdf0', '#8fdcb7', '#f2cf6b', '#f59b85', '#c9ccd6'];

const BOARD: Sq[] = [
  { type: 'go', es: 'Salida', hy: 'Մեկնարկ', emoji: '🏁' },
  { type: 'prop', es: 'Café Copo de Nieve', hy: '«Ձյան փաթիլ» սրճարան', price: 60, group: 0, emoji: '☕' },
  { type: 'quiz', es: 'Pregunta', hy: 'Հարց', emoji: '❓' },
  { type: 'prop', es: 'Chocolatería Dulce', hy: '«Քաղցր» շոկոլադարան', price: 80, group: 0, emoji: '🍫' },
  { type: 'prop', es: 'Tienda de Bufandas', hy: 'Շարֆերի խանութ', price: 100, group: 1, emoji: '🧣' },
  { type: 'luck', es: 'Suerte', hy: 'Բախտ', emoji: '🍀' },
  { type: 'rest', es: 'Pista de patinaje', hy: 'Չմշկասահքի հրապարակ', emoji: '⛸️' },
  { type: 'prop', es: 'Librería Estrella', hy: '«Աստղ» գրախանութ', price: 120, group: 1, emoji: '📚' },
  { type: 'prop', es: 'Tienda de Música', hy: 'Երաժշտական խանութ', price: 140, group: 2, emoji: '🎸' },
  { type: 'quiz', es: 'Pregunta', hy: 'Հարց', emoji: '❓' },
  { type: 'prop', es: 'Estudio de Salsa', hy: 'Սալսայի ստուդիա', price: 160, group: 2, emoji: '💃' },
  { type: 'prop', es: 'Estudio de Flamenco', hy: 'Ֆլամենկոյի ստուդիա', price: 180, group: 3, emoji: '🪭' },
  { type: 'market', es: 'Mercado navideño', hy: 'Սուրբ Ծննդյան տոնավաճառ', emoji: '🎄' },
  { type: 'prop', es: 'Escuela de Baile Moderno', hy: 'Ժամանակակից պարի դպրոց', price: 200, group: 3, emoji: '🕺' },
  { type: 'luck', es: 'Suerte', hy: 'Բախտ', emoji: '🍀' },
  { type: 'prop', es: 'Hotel Aurora', hy: '«Ավրորա» հյուրանոց', price: 220, group: 4, emoji: '🏨' },
  { type: 'prop', es: 'Hotel Montaña', hy: '«Լեռ» հյուրանոց', price: 240, group: 4, emoji: '🏔️' },
  { type: 'quiz', es: 'Pregunta', hy: 'Հարց', emoji: '❓' },
  { type: 'storm', es: 'Tormenta de nieve', hy: 'Ձնաբուք', emoji: '🌨️' },
  { type: 'prop', es: 'Cine de Invierno', hy: 'Ձմեռային կինոթատրոն', price: 260, group: 5, emoji: '🎬' },
  { type: 'prop', es: 'Teatro de Cristal', hy: '«Բյուրեղ» թատրոն', price: 280, group: 5, emoji: '🎭' },
  { type: 'prop', es: 'Estación de Esquí Sierra', hy: '«Սիերա» դահուկային կենտրոն', price: 320, group: 6, emoji: '⛷️' },
  { type: 'tax', es: 'Factura de la calefacción', hy: 'Ջեռուցման հաշիվ', emoji: '🧾' },
  { type: 'prop', es: 'Resort Polar de Lujo', hy: '«Բևեռային» շքեղ հանգստավայր', price: 380, group: 6, emoji: '🏰' },
];

// 7x7 perimeter, clockwise starting bottom-right
function cell(i: number): [number, number] {
  if (i <= 6) return [6, 6 - i];
  if (i <= 12) return [6 - (i - 6), 0];
  if (i <= 18) return [0, i - 12];
  return [i - 18, 6];
}

interface LuckCard {
  es: string;
  hy: string;
  money?: number;
  move?: number;
  toStart?: boolean;
  each?: number;
}
const LUCK: LuckCard[] = [
  { es: 'Ganas un concurso de baile: cobras cien euros.', hy: 'Հաղթում ես պարի մրցույթում՝ ստանում ես հարյուր եվրո։', money: 100 },
  { es: 'Compras regalos para tus amigas: pagas cincuenta euros.', hy: 'Նվերներ ես գնում ընկերուհիներիդ համար՝ վճարում ես հիսուն եվրո։', money: -50 },
  { es: 'Vendes galletas caseras: cobras sesenta euros.', hy: 'Տնական թխվածքաբլիթներ ես վաճառում՝ ստանում ես վաթսուն եվրո։', money: 60 },
  { es: 'Pierdes tu bufanda y compras otra: pagas treinta euros.', hy: 'Կորցնում ես շարֆդ և նորն ես գնում՝ վճարում ես երեսուն եվրո։', money: -30 },
  { es: 'Tu vídeo de baile se hace viral: cobras ciento cincuenta euros.', hy: 'Քո պարի տեսանյութը տարածվում է համացանցում՝ ստանում ես հարյուր հիսուն եվրո։', money: 150 },
  { es: 'Avanza hasta la Salida y cobra doscientos euros.', hy: 'Առաջ գնա մինչև Մեկնարկ և ստացիր երկու հարյուր եվրո։', toStart: true },
  { es: 'Una ventisca te empuja: retrocede tres casillas.', hy: 'Բուքը քեզ հետ է մղում՝ երեք վանդակ հետ գնա։', move: -3 },
  { es: 'Encuentras veinte euros en la nieve.', hy: 'Ձյան մեջ քսան եվրո ես գտնում։', money: 20 },
  { es: 'Invitas a todos a chocolate: pagas veinte euros a cada jugador.', hy: 'Բոլորին շոկոլադ ես հյուրասիրում՝ յուրաքանչյուր խաղացողին վճարում ես քսան եվրո։', each: -20 },
  { es: 'Es tu cumpleaños: cada jugador te da veinte euros.', hy: 'Քո ծննդյան օրն է՝ յուրաքանչյուր խաղացող քեզ քսան եվրո է տալիս։', each: 20 },
  { es: 'Arreglas tus esquís: pagas cuarenta euros.', hy: 'Նորոգում ես դահուկներդ՝ վճարում ես քառասուն եվրո։', money: -40 },
  { es: 'Ganas la lotería de Navidad: cobras doscientos euros.', hy: 'Շահում ես Սուրբ Ծննդյան վիճակախաղը՝ ստանում ես երկու հարյուր եվրո։', money: 200 },
];

const art = (sq: Sq) => (/^(Chocolatería|Tienda|Librería|Estación|Escuela)/.test(sq.es) ? 'la' : 'el');

const eur = (n: number): Phrase => ({ es: `${numberToSpanish(n)} euros`, hy: `${n} եվրո` });

interface PState {
  pos: number;
  money: number;
  out: boolean;
  skip: number;
}

export default function Monopoly({ players, quick, onFinish }: GameProps) {
  const maxRounds = quick ? 6 : 12;
  const [ps, setPs] = useState<PState[]>(() => players.map(() => ({ pos: 0, money: 1000, out: false, skip: 0 })));
  const [owner, setOwner] = useState<Record<number, number>>({});
  const [lvl, setLvl] = useState<Record<number, number>>({});
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [dice, setDice] = useState([1, 1]);
  const [rolling, setRolling] = useState(false);
  const [phase, setPhase] = useState<'roll' | 'moving' | 'buy' | 'end' | 'over'>('roll');
  const [log, setLog] = useState<Phrase[]>([{ es: '¡Bienvenidas a la Ciudad de invierno!', hy: 'Բարի գալուստ Ձմեռային քաղաք։' }]);
  const [card, setCard] = useState<LuckCard | null>(null);
  const st = useRef({ ps, owner, lvl });
  st.current = { ps, owner, lvl };
  const cur = players[turn];
  const n = players.length;

  const addLog = (p: Phrase) => setLog((l) => [p, ...l].slice(0, 6));

  const rentOf = (i: number, own = st.current.owner, lv = st.current.lvl) => {
    const sq = BOARD[i];
    const o = own[i];
    let r = Math.round(sq.price! / 10);
    const groupAll = BOARD.every((b, k) => b.group !== sq.group || own[k] === o);
    if (groupAll) r *= 2;
    r = Math.round(r * (1 + 1.6 * (lv[i] ?? 0)));
    return r;
  };

  const wealth = (pi: number) =>
    st.current.ps[pi].money +
    Object.entries(st.current.owner)
      .filter(([, o]) => o === pi)
      .reduce((a, [k]) => a + BOARD[+k].price! + (st.current.lvl[+k] ?? 0) * Math.round(BOARD[+k].price! / 2), 0);

  function pay(from: number, to: number | null, amount: number): PState[] {
    const np = st.current.ps.map((x) => ({ ...x }));
    np[from].money -= amount;
    if (to !== null) np[to].money += amount;
    if (np[from].money < 0) {
      np[from].out = true;
      np[from].money = 0;
      const no = { ...st.current.owner };
      Object.keys(no).forEach((k) => no[+k] === from && delete no[+k]);
      setOwner(no);
      addLog({ es: `${players[from].name} se ha arruinado.`, hy: `${hyN(players[from])} սնանկացավ։` });
      sfx('lose');
    }
    setPs(np);
    st.current.ps = np;
    return np;
  }

  function endGame() {
    setPhase('over');
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = st.current.ps[i].out ? 0 : wealth(i)));
    const ranking = [...players.keys()].sort((a, b) => scores[players[b].id] - scores[players[a].id]);
    const w = ranking[0];
    const g = players.findIndex((p) => p.id === 'gayane');
    const won = w === g;
    sfx(won ? 'win' : 'lose');
    const friend = players.find((p) => p.kind === 'ai')?.charId ?? 'diego';
    say(friend, won ? 'youWin' : players[w].kind === 'ai' ? 'iWin' : 'interesting');
    setTimeout(() => onFinish({ winnerId: players[w].id, scores, gayaneScore: Math.round(scores.gayane / 10), gayaneWon: won, gayanePlace: ranking.indexOf(g) + 1 }), 2200);
  }

  function nextTurn(doubles = false) {
    const alive = st.current.ps.filter((p) => !p.out).length;
    if (alive <= 1) return endGame();
    if (doubles && !st.current.ps[turn].out) {
      setPhase('roll');
      addLog({ es: '¡Dobles! Vuelves a tirar.', hy: 'Կրկնակի՛։ Նորից ես գցում։' });
      return;
    }
    let t = turn;
    let r = round;
    do {
      t = (t + 1) % n;
      if (t === 0) r++;
    } while (st.current.ps[t].out);
    if (r > maxRounds) return endGame();
    setRound(r);
    setTurn(t);
    setPhase('roll');
  }

  async function resolve(pi: number, pos: number, doubles: boolean) {
    const sq = BOARD[pos];
    const p = players[pi];
    const ai = p.kind === 'ai';
    const friend = players.find((x, k) => k !== pi && x.kind === 'ai')?.charId ?? 'martina';
    if (sq.type === 'prop') {
      const o = st.current.owner[pos];
      if (o === undefined) {
        if (st.current.ps[pi].money >= sq.price!) {
          if (ai) {
            const keep = st.current.ps[pi].money - sq.price!;
            if (keep >= 120 || Math.random() < 0.35) {
              buy(pi, pos);
              say(p.charId!, 'buy', { chance: 0.6 });
            } else addLog({ es: `${p.name} no compra ${art(sq)} ${sq.es}.`, hy: `${hyN(p)} չի գնում «${sq.hy}»։` });
          } else {
            setPhase('buy');
            return;
          }
        } else addLog({ es: `No tienes dinero suficiente para ${art(sq)} ${sq.es}.`, hy: `Բավարար փող չունես «${sq.hy}»-ի համար։` });
      } else if (o !== pi) {
        const r = rentOf(pos);
        addLog({ es: `${p.name} paga ${numberToSpanish(r)} euros de alquiler a ${players[o].name}.`, hy: `${hyN(p)} ${r} եվրո վարձ է վճարում ${hyD(players[o])}։` });
        pay(pi, o, r);
        sfx('coin');
        if (players[o].kind === 'ai') say(players[o].charId!, 'rent', { chance: 0.6 });
        else if (ai) say(p.charId!, 'badLuck', { chance: 0.5 });
      }
    } else if (sq.type === 'quiz') {
      if (ai) {
        const ok = Math.random() < 0.6;
        if (ok) pay(pi, null, -50);
        addLog(ok ? { es: `${p.name} acierta la pregunta: cobra cincuenta euros.`, hy: `${hyN(p)} ճիշտ է պատասխանում՝ ստանում է հիսուն եվրո։` } : { es: `${p.name} falla la pregunta.`, hy: `${hyN(p)} սխալվում է։` });
      } else {
        const ok = await askQuiz();
        if (ok) {
          pay(pi, null, -50);
          sfx('coin');
          addLog({ es: '¡Respuesta correcta! Cobras cincuenta euros.', hy: 'Ճիշտ պատասխան։ Ստանում ես հիսուն եվրո։' });
          say(friend, 'goodMove', { chance: 0.6 });
        } else say(friend, 'encourage', { chance: 0.6 });
      }
    } else if (sq.type === 'luck') {
      const c = pick(LUCK);
      setCard(c);
      addLog({ es: c.es, hy: c.hy });
      if (c.money) pay(pi, null, -c.money);
      if (c.each) {
        const np = st.current.ps.map((x) => ({ ...x }));
        np.forEach((x, k) => {
          if (k !== pi && !x.out) {
            x.money -= c.each!;
            np[pi].money += c.each!;
          }
        });
        np.forEach((x) => (x.money = Math.max(0, x.money)));
        setPs(np);
        st.current.ps = np;
      }
      if (c.toStart) {
        const np = st.current.ps.map((x) => ({ ...x }));
        np[pi].pos = 0;
        np[pi].money += 200;
        setPs(np);
        st.current.ps = np;
      }
      if (c.move) {
        const np = st.current.ps.map((x) => ({ ...x }));
        np[pi].pos = (np[pi].pos + c.move + 24) % 24;
        setPs(np);
        st.current.ps = np;
        await sleep(ai ? 1600 : 1200);
        setCard(null);
        return resolve(pi, np[pi].pos, doubles);
      }
      await sleep(ai ? 1800 : 600);
      if (ai) setCard(null);
    } else if (sq.type === 'tax') {
      addLog({ es: 'Pagas ochenta euros por la calefacción.', hy: 'Ջեռուցման համար վճարում ես ութսուն եվրո։' });
      pay(pi, null, 80);
    } else if (sq.type === 'market') {
      addLog({ es: 'Vendes galletas en el mercado: cobras treinta euros.', hy: 'Տոնավաճառում թխվածքաբլիթ ես վաճառում՝ ստանում ես երեսուն եվրո։' });
      pay(pi, null, -30);
    } else if (sq.type === 'storm') {
      addLog({ es: '¡Tormenta de nieve! Vas a la pista de patinaje y pierdes un turno.', hy: 'Ձնաբո՜ւք։ Գնում ես չմշկասահքի հրապարակ և բաց ես թողնում մեկ հերթ։' });
      const np = st.current.ps.map((x) => ({ ...x }));
      np[pi].pos = 6;
      np[pi].skip = 1;
      setPs(np);
      st.current.ps = np;
      doubles = false;
    }
    if (ai) {
      aiUpgrade(pi);
      await sleep(700);
      nextTurn(doubles);
    } else {
      dblRef.current = doubles;
      setPhase('end');
    }
  }
  const dblRef = useRef(false);

  function buy(pi: number, pos: number) {
    const sq = BOARD[pos];
    const no = { ...st.current.owner, [pos]: pi };
    setOwner(no);
    st.current.owner = no;
    pay(pi, null, sq.price!);
    sfx('coin');
    addLog({ es: `${players[pi].name} compra ${art(sq)} ${sq.es} por ${numberToSpanish(sq.price!)} euros.`, hy: `${hyN(players[pi])} գնում է «${sq.hy}»-ը ${sq.price} եվրոյով։` });
  }

  const upgradable = (pi: number) =>
    BOARD.map((b, i) => i).filter((i) => {
      const sq = BOARD[i];
      if (sq.type !== 'prop' || st.current.owner[i] !== pi) return false;
      if ((st.current.lvl[i] ?? 0) >= 3) return false;
      return BOARD.every((b, k) => b.group !== sq.group || st.current.owner[k] === pi);
    });

  function upgrade(pi: number, i: number) {
    const cost = Math.round(BOARD[i].price! / 2);
    if (st.current.ps[pi].money < cost) return;
    const nl = { ...st.current.lvl, [i]: (st.current.lvl[i] ?? 0) + 1 };
    setLvl(nl);
    st.current.lvl = nl;
    pay(pi, null, cost);
    sfx('good');
    addLog({ es: `${players[pi].name} mejora ${art(BOARD[i])} ${BOARD[i].es}.`, hy: `${hyN(players[pi])} բարելավում է «${BOARD[i].hy}»-ը։` });
  }

  function aiUpgrade(pi: number) {
    for (const i of upgradable(pi)) {
      const cost = Math.round(BOARD[i].price! / 2);
      if (st.current.ps[pi].money - cost > 250) upgrade(pi, i);
    }
  }

  async function roll() {
    if (phase !== 'roll') return;
    const pi = turn;
    if (st.current.ps[pi].skip > 0) {
      const np = st.current.ps.map((x) => ({ ...x }));
      np[pi].skip--;
      setPs(np);
      st.current.ps = np;
      addLog({ es: `${players[pi].name} pierde este turno.`, hy: `${hyN(players[pi])} բաց է թողնում այս հերթը։` });
      await sleep(900);
      return nextTurn();
    }
    setPhase('moving');
    setRolling(true);
    sfx('dice');
    await sleep(800);
    const d = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
    setDice(d);
    setRolling(false);
    const total = d[0] + d[1];
    addLog({ es: `${players[pi].name} saca un ${numberToSpanish(total)}.`, hy: `${hyN(players[pi])} գցում է ${total}։` });
    for (let k = 0; k < total; k++) {
      await sleep(170);
      const np = st.current.ps.map((x) => ({ ...x }));
      np[pi].pos = (np[pi].pos + 1) % 24;
      if (np[pi].pos === 0) {
        np[pi].money += 200;
        addLog({ es: 'Pasas por la Salida: cobras doscientos euros.', hy: 'Անցնում ես Մեկնարկով՝ ստանում ես երկու հարյուր եվրո։' });
        sfx('coin');
      }
      setPs(np);
      st.current.ps = np;
      sfx('click');
    }
    await resolve(pi, st.current.ps[pi].pos, d[0] === d[1]);
  }

  // AI driver
  useEffect(() => {
    if (phase === 'roll' && cur.kind === 'ai') {
      const t = setTimeout(roll, 900);
      return () => clearTimeout(t);
    }
    if (phase === 'roll' && cur.kind === 'human') {
      const ai = players.find((p) => p.kind === 'ai');
      if (ai) say(ai.charId!, 'yourTurn', { chance: 0.3, replaceName: cur.name });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turn]);

  const sqHere = BOARD[ps[turn].pos];

  return (
    <div className="mono">
      <div className="mono-board">
        {BOARD.map((sq, i) => {
          const [r, c] = cell(i);
          const o = owner[i];
          return (
            <div
              key={i}
              className={`msq ${sq.type} ${i % 6 === 0 ? 'corner' : ''}`}
              style={{ gridRow: r + 1, gridColumn: c + 1, borderTopColor: sq.group !== undefined ? GROUP_COLORS[sq.group] : undefined }}
            >
              <div className="msq-emoji">{sq.emoji}</div>
              <Es t={sq.es} hy={sq.hy} className="msq-name" inline={false} />
              {sq.price && <div className="msq-price">{sq.price} €</div>}
              {o !== undefined && (
                <div className="msq-owner" style={{ background: players[o].color }}>
                  {'★'.repeat(lvl[i] ?? 0)}
                </div>
              )}
              <div className="msq-tokens">
                {ps.map((p, k) =>
                  p.pos === i && !p.out ? (
                    <span key={k} className="token" style={{ background: players[k].color }}>
                      {players[k].name[0]}
                    </span>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
        <div className="mono-center">
          <div className="mono-title">
            <Es t="Ciudad de invierno" hy="Ձմեռային քաղաք" /> · <Es t="Ronda" /> {Math.min(round, maxRounds)}/{maxRounds}
          </div>
          <Dice values={dice} rolling={rolling} />
          <div className="mono-turn">
            <b style={{ color: cur.color }}>{cur.name}</b>
          </div>
          {cur.kind === 'human' && phase === 'roll' && <Btn t="Tirar los dados" className="primary" onClick={roll} icon="🎲" />}
          {cur.kind === 'human' && phase === 'buy' && (
            <div className="mono-buy">
              <p>
                <Es
                  t={`¿Quieres comprar ${art(sqHere)} ${sqHere.es} por ${numberToSpanish(sqHere.price!)} euros?`}
                  hy={`Ուզո՞ւմ ես գնել «${sqHere.hy}»-ը ${sqHere.price} եվրոյով։`}
                />
              </p>
              <div className="row">
                <Btn
                  t="Comprar propiedad"
                  className="primary"
                  onClick={() => {
                    buy(turn, ps[turn].pos);
                    say(players.find((p) => p.kind === 'ai')?.charId ?? 'lucia', 'goodMove', { chance: 0.4 });
                    dblRef.current = dice[0] === dice[1];
                    setPhase('end');
                  }}
                />
                <Btn
                  t="No comprar"
                  onClick={() => {
                    dblRef.current = dice[0] === dice[1];
                    setPhase('end');
                  }}
                />
              </div>
            </div>
          )}
          {cur.kind === 'human' && phase === 'end' && (
            <div className="mono-end">
              {upgradable(turn).map((i) => (
                <Btn
                  key={i}
                  t="Mejorar"
                  icon={BOARD[i].emoji}
                  onClick={() => upgrade(turn, i)}
                  disabled={ps[turn].money < Math.round(BOARD[i].price! / 2)}
                  title={`${BOARD[i].es} (${Math.round(BOARD[i].price! / 2)} €)`}
                />
              ))}
              <Btn
                t="Terminar turno"
                className="primary"
                onClick={() => {
                  setCard(null);
                  nextTurn(dblRef.current);
                }}
              />
            </div>
          )}
          {card && (
            <div className="luck-card" onClick={() => setCard(null)}>
              <div>🍀</div>
              <Es t={card.es} hy={card.hy} />
            </div>
          )}
          <div className="mono-log">
            {log.map((l, i) => (
              <div key={i} style={{ opacity: 1 - i * 0.14 }}>
                <Es t={l.es} hy={l.hy} inline={i === 0} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mono-side">
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className={`pill ${ps[i].out ? 'out' : ''}`}>{ps[i].out ? '✖' : `${ps[i].money} €`}</span>
          </PlayerChip>
        ))}
        <div className="mono-words">
          <Es t={eur(ps[players.findIndex((p) => p.kind === 'human')]?.money ?? 0).es} hy={eur(ps[players.findIndex((p) => p.kind === 'human')]?.money ?? 0).hy} />
        </div>
      </div>
    </div>
  );
}
