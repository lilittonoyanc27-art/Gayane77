import { useMemo, useState } from 'react';
import type { CharId, GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { pick, shuffle } from '../core/util';
import { CHARS } from '../data/characters';
import { bumpStat } from '../core/rewards';

type S = 'lucia' | 'martina' | 'diego' | 'pablo';
const SUSPECTS: S[] = ['lucia', 'martina', 'diego', 'pablo'];
const FEM: Record<S, boolean> = { lucia: true, martina: true, diego: false, pablo: false };
const HYG: Record<S, string> = { lucia: 'Լուսիայի', martina: 'Մարտինայի', diego: 'Դիեգոյի', pablo: 'Պաբլոյի' };
const HYN: Record<S, string> = { lucia: 'Լուսիան', martina: 'Մարտինան', diego: 'Դիեգոն', pablo: 'Պաբլոն' };

const TRACE: Record<S, Phrase> = {
  lucia: { es: 'purpurina rosa', hy: 'վարդագույն փայլեր' },
  martina: { es: 'una horquilla plateada', hy: 'արծաթագույն մազակալ' },
  diego: { es: 'migas de galleta', hy: 'թխվածքաբլիթի փշրանքներ' },
  pablo: { es: 'una púa de guitarra', hy: 'կիթառի մեդիատոր' },
};

interface Place {
  id: string;
  es: string;
  to: string;
  inn: string;
  de: string;
  hy: string;
  hyTo: string;
  hyIn: string;
  hyGen: string;
}
const PLACES: Place[] = [
  { id: 'atico', es: 'el ático', to: 'al ático', inn: 'en el ático', de: 'del ático', hy: 'ձեղնահարկ', hyTo: 'դեպի ձեղնահարկ', hyIn: 'ձեղնահարկում', hyGen: 'ձեղնահարկի' },
  { id: 'garaje', es: 'el garaje', to: 'al garaje', inn: 'en el garaje', de: 'del garaje', hy: 'ավտոտնակ', hyTo: 'դեպի ավտոտնակ', hyIn: 'ավտոտնակում', hyGen: 'ավտոտնակի' },
  { id: 'casita', es: 'la casita del jardín', to: 'a la casita del jardín', inn: 'en la casita del jardín', de: 'de la casita del jardín', hy: 'այգու տնակ', hyTo: 'դեպի այգու տնակ', hyIn: 'այգու տնակում', hyGen: 'այգու տնակի' },
  { id: 'biblioteca', es: 'la biblioteca', to: 'a la biblioteca', inn: 'en la biblioteca', de: 'de la biblioteca', hy: 'գրադարան', hyTo: 'դեպի գրադարան', hyIn: 'գրադարանում', hyGen: 'գրադարանի' },
  { id: 'sotano', es: 'el sótano', to: 'al sótano', inn: 'en el sótano', de: 'del sótano', hy: 'նկուղ', hyTo: 'դեպի նկուղ', hyIn: 'նկուղում', hyGen: 'նկուղի' },
];

const ALIBI_ROOMS = [
  { inn: 'en el salón pequeño', name: 'el salón pequeño', hyIn: 'փոքր սրահում', hyGen: 'փոքր սրահի' },
  { inn: 'en el despacho', name: 'el despacho', hyIn: 'աշխատասենյակում', hyGen: 'աշխատասենյակի' },
  { inn: 'en la sala de música', name: 'la sala de música', hyIn: 'երաժշտական սենյակում', hyGen: 'երաժշտական սենյակի' },
];

const STORIES: { title: Phrase; intro: Phrase; pron: string }[] = [
  {
    title: { es: 'La caja de música', hy: 'Երաժշտական տուփը' },
    intro: {
      es: 'Es Nochevieja en la casa de invierno. La caja de música de la abuela, que iba a ser su regalo, ha desaparecido de debajo del árbol entre las ocho y las ocho y media.',
      hy: 'Ամանորի գիշեր է ձմեռային տանը։ Տատիկի երաժշտական տուփը, որը նրա նվերն էր լինելու, ժամը ութից ութն անց կեսն անհետացել է եղևնու տակից։',
    },
    pron: 'la',
  },
  {
    title: { es: 'El lazo plateado', hy: 'Արծաթագույն ժապավենը' },
    intro: {
      es: 'El regalo con lazo plateado para Gayane ha desaparecido de debajo del árbol entre las ocho y las ocho y media. ¡Nadie sabe qué hay dentro!',
      hy: 'Գայանեի համար նախատեսված արծաթագույն ժապավենով նվերը ժամը ութից ութն անց կեսն անհետացել է եղևնու տակից։ Ոչ ոք չգիտի, թե ինչ կա ներսում։',
    },
    pron: 'lo',
  },
  {
    title: { es: 'El colgante de copo de nieve', hy: 'Ձյան փաթիլով կախազարդը' },
    intro: {
      es: 'El colgante de copo de nieve que el club compró para la profesora ha desaparecido de debajo del árbol entre las ocho y las ocho y media.',
      hy: 'Ձյան փաթիլով կախազարդը, որը ակումբը գնել էր ուսուցչուհու համար, ժամը ութից ութն անց կեսն անհետացել է եղևնու տակից։',
    },
    pron: 'lo',
  },
  {
    title: { es: 'Las entradas del concierto', hy: 'Համերգի տոմսերը' },
    intro: {
      es: 'Las entradas para el concierto de Año Nuevo han desaparecido de debajo del árbol entre las ocho y las ocho y media. ¡El concierto es mañana!',
      hy: 'Ամանորյա համերգի տոմսերը ժամը ութից ութն անց կեսն անհետացել են եղևնու տակից։ Համերգը վաղն է։',
    },
    pron: 'las',
  },
];

const ROOMS = [
  { id: 'salon', es: 'El salón', hy: 'Հյուրասրահ', emoji: '🎄' },
  { id: 'pasillo', es: 'El pasillo', hy: 'Միջանցք', emoji: '🚪' },
  { id: 'cocina', es: 'La cocina', hy: 'Խոհանոց', emoji: '🍪' },
  { id: 'abuela', es: 'El cuarto de la abuela', hy: 'Տատիկի սենյակ', emoji: '👵' },
  { id: 'entrada', es: 'La entrada', hy: 'Մուտք', emoji: '🧥' },
];

const QUESTIONS: Phrase[] = [
  { es: '¿Dónde estabas a las ocho?', hy: 'Որտե՞ղ էիր ժամը ութին։' },
  { es: '¿Estuviste cerca del árbol?', hy: 'Եղևնու մոտ եղե՞լ ես։' },
  { es: '¿Has visto algo raro?', hy: 'Ինչ-որ տարօրինակ բան տեսե՞լ ես։' },
];

let storyCounter = Math.floor(Math.random() * 4);

function generate() {
  const story = STORIES[storyCounter++ % STORIES.length];
  const order = shuffle(SUSPECTS);
  const [culprit, a, b, d] = order; // a & b together, d alone
  const red = pick([a, b, d]); // innocent with a trace at the scene
  const place = pick(PLACES);
  const alibi = pick(ALIBI_ROOMS);
  const n = (s: S) => CHARS[s].name;

  const rooms: Record<string, Phrase> = {
    salon: {
      es: `Junto al árbol encuentras ${TRACE[culprit].es} y ${TRACE[red].es}.`,
      hy: `Եղևնու մոտ գտնում ես ${TRACE[culprit].hy} և ${TRACE[red].hy}։`,
    },
    pasillo: {
      es: `En el pasillo hay pequeñas huellas de nieve que van ${place.to}.`,
      hy: `Միջանցքում ձյան փոքրիկ հետքեր կան, որոնք տանում են ${place.hyTo}։`,
    },
    cocina: {
      es: `Encuentras una nota arrugada: «Esconder${story.pron} ${place.inn} hasta medianoche. ¡Será una sorpresa!»`,
      hy: `Գտնում ես ճմրթված գրություն՝ «Թաքցնել ${place.hyIn} մինչև կեսգիշեր։ Անակնկալ կլինի»։`,
    },
    abuela: {
      es: `La abuela dice: «A las ocho y cuarto pasé por ${alibi.name} y no había nadie. Estaba a oscuras.»`,
      hy: `Տատիկն ասում է՝ «Ժամը ութն անց քառորդին անցա ${alibi.hyGen} մոտով, և այնտեղ ոչ ոք չկար։ Մութ էր»։`,
    },
    entrada: {
      es: `En el móvil de ${n(d)} hay una foto de un muñeco de nieve en el jardín. Hora: 20:10.`,
      hy: `${HYG[d]} հեռախոսում ձնեմարդու լուսանկար կա այգում։ Ժամը՝ 20:10։`,
    },
  };

  const talk: Record<S, Phrase[]> = {} as Record<S, Phrase[]>;
  const seen = pick([
    { es: 'Oí pasos rápidos en el pasillo hacia las ocho y diez.', hy: 'Ժամը ութն անց տասի կողմերը միջանցքում արագ քայլեր լսեցի։' },
    { es: 'Alguien apagó la luz del salón un momento.', hy: 'Ինչ-որ մեկը մի պահ անջատեց հյուրասրահի լույսը։' },
  ]);
  const cat = { es: 'Copo, el gato, estaba muy nervioso y maullaba sin parar.', hy: 'Կոպո կատուն շատ անհանգիստ էր և անդադար մլավում էր։' };
  const nothing = { es: 'No, nada especial. Estaba muy ocupado con lo mío.', hy: 'Ոչ, ոչինչ առանձնահատուկ։ Շատ զբաղված էի իմ գործերով։' };
  const nothingF = { es: 'No, nada especial. Estaba muy ocupada con lo mío.', hy: 'Ոչ, ոչինչ առանձնահատուկ։ Շատ զբաղված էի իմ գործերով։' };

  const near = (s: S): Phrase =>
    s === red
      ? { es: `Sí, por la tarde puse mis regalos debajo del árbol. Por eso hay ${TRACE[s].es} allí.`, hy: `Այո, կեսօրից հետո նվերներս դրեցի եղևնու տակ։ Դրա համար այնտեղ ${TRACE[s].hy} կա։` }
      : s === culprit
        ? { es: '¿Yo? No, no me he acercado al árbol en toda la tarde.', hy: 'Ե՞ս։ Ոչ, ամբողջ կեսօրը եղևնուն չեմ մոտեցել։' }
        : { es: 'No, no he estado cerca del árbol.', hy: 'Ոչ, եղևնու մոտ չեմ եղել։' };

  talk[a] = [
    { es: `Estaba en la cocina con ${n(b)}. Hicimos galletas de jengibre.`, hy: `Խոհանոցում էի ${HYG[b]} հետ։ Կոճապղպեղով թխվածքաբլիթներ էինք թխում։` },
    near(a),
    seen,
  ];
  talk[b] = [
    { es: `Estaba con ${n(a)} en la cocina. ¡Las galletas nos salieron riquísimas!`, hy: `${HYG[a]} հետ էի խոհանոցում։ Թխվածքաբլիթները շատ համեղ ստացվեցին։` },
    near(b),
    cat,
  ];
  talk[d] = [
    { es: 'Estaba en el jardín haciendo un muñeco de nieve. Hice una foto con mi móvil.', hy: 'Այգում էի, ձնեմարդ էի սարքում։ Հեռախոսով լուսանկար արեցի։' },
    near(d),
    FEM[d] ? nothingF : nothing,
  ];
  talk[culprit] = [
    { es: `Estaba ${alibi.inn} leyendo un libro. ${FEM[culprit] ? 'Sola' : 'Solo'}, muy ${FEM[culprit] ? 'tranquila' : 'tranquilo'}.`, hy: `${alibi.hyIn} էի, գիրք էի կարդում։ Մենակ էի, շատ հանգիստ։` },
    near(culprit),
    { es: 'No, nada. Bueno… ¿alguien quiere más chocolate?', hy: 'Ոչ, ոչինչ։ Դե… ինչ-որ մեկը էլի շոկոլադ ուզո՞ւմ է։' },
  ];

  const reveal: Phrase = {
    es: `¡${n(culprit)} ${story.pron} escondió ${place.inn} para envolver${story.pron} con un lazo nuevo y sorprender a todos a medianoche!`,
    hy: `${HYN[culprit]} դա թաքցրել էր ${place.hyIn}, որպեսզի նոր ժապավենով փաթեթավորեր և կեսգիշերին բոլորին անակնկալ աներ։`,
  };
  return { story, culprit, place, rooms, talk, reveal };
}

export default function Misterio({ players, onFinish }: GameProps) {
  const m = useMemo(generate, []);
  const [notes, setNotes] = useState<Phrase[]>([]);
  const [view, setView] = useState<{ title: Phrase; text: Phrase; who?: CharId } | null>(null);
  const [talking, setTalking] = useState<S | null>(null);
  const [accuse, setAccuse] = useState(false);
  const [who, setWho] = useState<S | null>(null);
  const [where, setWhere] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState<null | boolean>(null);
  const [fb, setFb] = useState<Phrase | null>(null);
  const team = players.filter((p) => p.kind === 'human').map((p) => p.name).join(', ');

  const addNote = (p: Phrase) => setNotes((n) => (n.some((x) => x.es === p.es) ? n : [...n, p]));

  function visit(r: (typeof ROOMS)[number]) {
    sfx('flip');
    const text = m.rooms[r.id];
    setTalking(null);
    setView({ title: { es: r.es, hy: r.hy }, text });
    addNote(text);
  }

  function ask(s: S, qi: number) {
    const ans = m.talk[s][qi];
    setView({ title: QUESTIONS[qi], text: ans, who: s });
    say(s, ans, { silent: false });
    addNote({ es: `${CHARS[s].name}: «${ans.es}»`, hy: `${CHARS[s].hy}․ «${ans.hy}»` });
  }

  function solve() {
    if (!who || !where) return;
    const ok = who === m.culprit && where === m.place.id;
    if (ok) {
      sfx('win');
      setDone(true);
      bumpStat('mysteries');
      say(m.culprit, { es: '¡Me has pillado! Solo quería preparar una sorpresa.', hy: 'Բռնեցիր ինձ։ Ուղղակի ուզում էի անակնկալ պատրաստել։' });
      const score = Math.max(30, 150 - tries * 50 - Math.max(0, notes.length - 6) * 5);
      const scores: Record<string, number> = {};
      players.forEach((p) => (scores[p.id] = score));
      setTimeout(() => onFinish({ winnerId: players[0].id, scores, gayaneScore: score, gayaneWon: true, gayanePlace: 1, detail: m.reveal }), 4200);
    } else {
      sfx('bad');
      const nt = tries + 1;
      setTries(nt);
      if (nt >= 2) {
        setDone(false);
        say('profesora', { es: 'Esta vez no lo has resuelto. ¡La próxima vez será!', hy: 'Այս անգամ չլուծեցիր։ Հաջորդ անգամ կստացվի։' });
        const scores: Record<string, number> = {};
        players.forEach((p) => (scores[p.id] = 10));
        setTimeout(() => onFinish({ winnerId: null, scores, gayaneScore: 10, gayaneWon: false, gayanePlace: 2, detail: m.reveal }), 4200);
      } else {
        setFb(
          who !== m.culprit
            ? { es: 'No es esa persona. Revisa las coartadas.', hy: 'Այդ մարդը չէ։ Վերստուգիր ալիբիները։' }
            : { es: 'La persona es correcta, pero el lugar no. Lee las pistas otra vez.', hy: 'Մարդը ճիշտ է, բայց վայրը՝ ոչ։ Նորից կարդա հուշումները։' },
        );
        say(pick(SUSPECTS), 'almost');
      }
    }
  }

  return (
    <div className="mystery">
      <div className="mys-intro">
        <h3>
          🔎 <Es t={m.story.title.es} hy={m.story.title.hy} />
        </h3>
        <p>
          <Es t={m.story.intro.es} hy={m.story.intro.hy} />
        </p>
        {players.length > 1 && <p className="muted small">👥 {team}</p>}
      </div>
      <div className="mys-cols">
        <div className="mys-col">
          <h4>
            <Es t="Lugares" />
          </h4>
          {ROOMS.map((r) => (
            <button key={r.id} className="mys-btn" onClick={() => visit(r)}>
              <span>{r.emoji}</span> {r.es}
            </button>
          ))}
          <h4>
            <Es t="Sospechosos" />
          </h4>
          {SUSPECTS.map((s) => (
            <button key={s} className={`mys-btn ${talking === s ? 'on' : ''}`} onClick={() => setTalking(talking === s ? null : s)} style={{ borderColor: CHARS[s].color }}>
              <span>{CHARS[s].emoji}</span> {CHARS[s].name}
            </button>
          ))}
        </div>
        <div className="mys-main">
          {talking && (
            <div className="mys-ask">
              <div className="muted">
                <Es t="Hablar con" /> <b style={{ color: CHARS[talking].color }}>{CHARS[talking].name}</b>
              </div>
              {QUESTIONS.map((q, i) => (
                <button key={i} className="chipbtn" onClick={() => ask(talking, i)}>
                  {q.es}
                </button>
              ))}
            </div>
          )}
          {view ? (
            <div className="mys-view">
              <div className="muted">
                <Es t={view.title.es} hy={view.title.hy} />
              </div>
              <p className="mys-text">
                {view.who && <b style={{ color: CHARS[view.who].color }}>{CHARS[view.who].name}: </b>}
                <Es t={view.text.es} hy={view.text.hy} char={view.who} />
              </p>
            </div>
          ) : (
            <div className="mys-view muted">
              <Es t="Visita los lugares y habla con los sospechosos." hy="Այցելիր վայրերը և խոսիր կասկածյալների հետ։" />
            </div>
          )}
          {done === null && (
            <Btn t="Resolver el misterio" icon="⚖️" className="primary" onClick={() => setAccuse(true)} disabled={notes.length < 3} />
          )}
          {done !== null && (
            <div className={`quiz-fb ${done ? 'ok' : 'ko'}`}>
              <Es t={m.reveal.es} hy={m.reveal.hy} />
            </div>
          )}
        </div>
        <div className="mys-col notebook">
          <h4>
            📓 <Es t="Cuaderno de pistas" />
          </h4>
          {notes.map((n, i) => (
            <div key={i} className="note">
              <Es t={n.es} hy={n.hy} />
            </div>
          ))}
        </div>
      </div>
      {accuse && done === null && (
        <div className="modal-back" onClick={() => setAccuse(false)}>
          <div className="modal wide" onClick={(e) => e.stopPropagation()}>
            <h3>
              <Es t="¿Quién lo hizo?" />
            </h3>
            <div className="row wrap">
              {SUSPECTS.map((s) => (
                <button key={s} className={`mode-card small ${who === s ? 'on' : ''}`} onClick={() => setWho(s)}>
                  {CHARS[s].emoji} {CHARS[s].name}
                </button>
              ))}
            </div>
            <h3>
              <Es t="¿Dónde está el regalo?" />
            </h3>
            <div className="row wrap">
              {PLACES.map((p) => (
                <button key={p.id} className={`mode-card small ${where === p.id ? 'on' : ''}`} onClick={() => setWhere(p.id)}>
                  <Es t={p.es} hy={p.hy} inline={false} />
                </button>
              ))}
            </div>
            {fb && (
              <div className="quiz-fb ko">
                <Es t={fb.es} hy={fb.hy} />
              </div>
            )}
            <div className="row">
              <Btn t="Acusar" className="primary" onClick={solve} disabled={!who || !where} />
              <Btn t="Cancelar" onClick={() => setAccuse(false)} />
            </div>
            <p className="muted small">
              <Es t={`Intentos: ${2 - tries}`} hy={`Փորձեր՝ ${2 - tries}`} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
