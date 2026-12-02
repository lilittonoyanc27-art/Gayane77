import type { Level } from '../core/types';

export interface QuizQ {
  level: Level;
  topic: string;
  q: string;
  hy: string;
  options: string[];
  /** index of correct option (options are shuffled at display time) */
  answer: number;
}

export const TOPICS: Record<string, string> = {
  'Presente de indicativo': 'Սահմանական եղանակի ներկա',
  'Pretérito perfecto': 'Վաղակատար անցյալ',
  'Pretérito indefinido': 'Անցյալ կատարյալ',
  'Pretérito imperfecto': 'Անցյալ անկատար',
  'Futuro simple': 'Ապառնի',
  'Condicional simple': 'Պայմանական եղանակ',
  'Vocabulario': 'Բառապաշար',
  'Comprensión lectora': 'Ընթերցանության ըմբռնում',
  'Gramática avanzada': 'Խորացված քերականություն',
};

const q = (level: Level, topic: string, qq: string, hy: string, options: string[], answer = 0): QuizQ => ({ level, topic, q: qq, hy, options, answer });

export const QUIZ: QuizQ[] = [
  // ---------------- A1 ----------------
  q('A1', 'Presente de indicativo', 'Yo ___ en Ereván.', 'Ես ___ Երևանում։', ['vivo', 'vives', 'vive']),
  q('A1', 'Presente de indicativo', 'Gayane ___ salsa todos los sábados.', 'Գայանեն ամեն շաբաթ սալսա է ___։', ['baila', 'bailo', 'bailan']),
  q('A1', 'Presente de indicativo', 'Nosotros ___ chocolate caliente.', 'Մենք տաք շոկոլադ ենք ___։', ['bebemos', 'bebéis', 'beben']),
  q('A1', 'Presente de indicativo', '¿Tú ___ la guitarra?', 'Դու կիթառ ___։', ['tocas', 'toca', 'toco']),
  q('A1', 'Presente de indicativo', 'Las chicas ___ en el club de juegos.', 'Աղջիկները ___ խաղերի ակումբում։', ['están', 'está', 'estoy']),
  q('A1', 'Vocabulario', '¿Cómo se dice «ձյուն» en español?', 'Ինչպե՞ս է իսպաներեն «ձյուն»։', ['nieve', 'lluvia', 'viento']),
  q('A1', 'Vocabulario', '¿Qué ropa llevas cuando hace frío?', 'Ի՞նչ հագուստ ես հագնում, երբ ցուրտ է։', ['un abrigo', 'un bañador', 'unas sandalias']),
  q('A1', 'Presente de indicativo', 'Mi amiga Lucía ___ quince años.', 'Իմ ընկերուհի Լուսիան տասնհինգ տարեկան ___։', ['tiene', 'es', 'está']),
  q('A1', 'Presente de indicativo', 'Yo ___ de Armenia.', 'Ես Հայաստանից ___։', ['soy', 'estoy', 'tengo']),
  q('A1', 'Vocabulario', '¿Cuál es un animal?', 'Ո՞րն է կենդանի։', ['el zorro', 'la nube', 'el tren']),
  q('A1', 'Presente de indicativo', 'Diego y Pablo ___ al fútbol.', 'Դիեգոն և Պաբլոն ֆուտբոլ են ___։', ['juegan', 'juega', 'jugamos']),
  q('A1', 'Presente de indicativo', 'Me ___ mucho la música.', 'Ինձ շատ է ___ երաժշտությունը։', ['gusta', 'gustan', 'gusto']),
  q('A1', 'Presente de indicativo', 'En invierno ___ mucho en las montañas.', 'Ձմռանը լեռներում շատ ձյուն է ___։', ['nieva', 'nievo', 'nievan']),
  q('A1', 'Vocabulario', 'El número 15 es…', '15 թիվը…', ['quince', 'cincuenta', 'cinco']),
  q('A1', 'Comprensión lectora', 'Lee: «Martina tiene un gato blanco. Se llama Copo.» ¿Cómo se llama el gato?', 'Կարդա՛․ «Մարտինան սպիտակ կատու ունի։ Նրա անունը Կոպո է»։ Ինչպե՞ս է կոչվում կատուն։', ['Copo', 'Martina', 'Blanco']),
  q('A1', 'Presente de indicativo', 'Yo ___ los deberes por la tarde.', 'Ես տնային աշխատանքները ___ երեկոյան։', ['hago', 'haco', 'hace']),
  q('A1', 'Vocabulario', '¿Qué bebes en invierno para calentarte?', 'Ի՞նչ ես խմում ձմռանը՝ տաքանալու համար։', ['chocolate caliente', 'helado', 'agua fría']),
  q('A1', 'Comprensión lectora', 'Lee: «Pablo toca el piano y canta en un coro.» ¿Qué instrumento toca Pablo?', 'Կարդա՛․ «Պաբլոն դաշնամուր է նվագում և երգում է երգչախմբում»։ Ի՞նչ գործիք է նվագում Պաբլոն։', ['el piano', 'la guitarra', 'el violín']),

  // ---------------- A2 ----------------
  q('A2', 'Pretérito perfecto', 'Hoy ___ mucho en la clase de baile.', 'Այսօր պարի դասին շատ ___։', ['he bailado', 'bailaba', 'bailaré']),
  q('A2', 'Pretérito indefinido', 'Ayer Gayane ___ una película muy divertida.', 'Երեկ Գայանեն մի շատ զվարճալի ֆիլմ ___։', ['vio', 'ha visto', 've']),
  q('A2', 'Pretérito perfecto', 'Este invierno nosotros ___ a la montaña tres veces.', 'Այս ձմեռ մենք երեք անգամ լեռներ ենք ___։', ['hemos ido', 'íbamos', 'iremos']),
  q('A2', 'Pretérito indefinido', 'El verano pasado ___ a España con mi familia.', 'Անցյալ ամառ ընտանիքիս հետ Իսպանիա ___։', ['viajé', 'he viajado', 'viajo']),
  q('A2', 'Pretérito imperfecto', 'Cuando era pequeña, ___ en el parque todos los días.', 'Երբ փոքր էի, ամեն օր այգում ___։', ['jugaba', 'jugué', 'he jugado']),
  q('A2', 'Pretérito perfecto', '¿___ alguna vez flamenco?', 'Երբևէ ֆլամենկո ___։', ['Has bailado', 'Bailarás', 'Bailabas']),
  q('A2', 'Pretérito indefinido', 'Anoche Lucía y yo ___ hasta las once.', 'Անցյալ գիշեր Լուսիան և ես խոսեցինք մինչև ժամը տասնմեկը։', ['hablamos', 'hablábamos', 'hemos hablado']),
  q('A2', 'Pretérito imperfecto', 'Antes mi abuela ___ churros los domingos.', 'Առաջ տատիկս կիրակի օրերին չուրոս ___։', ['hacía', 'hizo', 'ha hecho']),
  q('A2', 'Pretérito perfecto', 'Esta mañana ___ un chocolate caliente.', 'Այսօր առավոտյան տաք շոկոլադ ___։', ['he tomado', 'tomaba', 'tomaré']),
  q('A2', 'Pretérito indefinido', 'En 2020 Pablo ___ a tocar la guitarra.', '2020 թվականին Պաբլոն ___ կիթառ նվագել։', ['empezó', 'empezaba', 'ha empezado']),
  q('A2', 'Pretérito perfecto', 'El participio de «escribir» es…', '«escribir» բայի դերբայն է…', ['escrito', 'escribido', 'escribiendo']),
  q('A2', 'Pretérito perfecto', 'El participio de «hacer» es…', '«hacer» բայի դերբայն է…', ['hecho', 'hacido', 'haciendo']),
  q('A2', 'Pretérito indefinido', 'Ayer nosotros ___ al cine.', 'Երեկ մենք կինո ___։', ['fuimos', 'íbamos', 'hemos ido']),
  q('A2', 'Pretérito imperfecto', 'De niña, Martina ___ el pelo muy largo.', 'Մանուկ ժամանակ Մարտինան շատ երկար մազեր ___։', ['tenía', 'tuvo', 'ha tenido']),
  q('A2', 'Comprensión lectora', 'Lee: «El sábado pasado Diego fue a una fiesta. Bailó mucho y comió pastel.» ¿Qué comió Diego?', 'Կարդա՛․ «Անցյալ շաբաթ Դիեգոն գնաց խնջույքի։ Շատ պարեց և տորթ կերավ»։ Ի՞նչ կերավ Դիեգոն։', ['pastel', 'pizza', 'sopa']),
  q('A2', 'Pretérito perfecto', 'Ya ___ los deberes. ¿Podemos jugar?', 'Արդեն ___ տնային աշխատանքները։ Կարո՞ղ ենք խաղալ։', ['he terminado', 'terminaba', 'terminaré']),
  q('A2', 'Vocabulario', 'Lo contrario de «ganar» es…', '«Հաղթել»-ի հակառակը…', ['perder', 'jugar', 'empezar']),
  q('A2', 'Pretérito imperfecto', 'Mientras yo ___, mi hermano cantaba.', 'Մինչ ես ___, եղբայրս երգում էր։', ['bailaba', 'bailé', 'he bailado']),

  // ---------------- B1 ----------------
  q('B1', 'Futuro simple', 'Mañana ___ a esquiar con mis amigas.', 'Վաղը ընկերուհիներիս հետ դահուկ քշելու ___։', ['iré', 'fui', 'iba']),
  q('B1', 'Condicional simple', 'Si tuviera dinero, ___ por todo el mundo.', 'Եթե փող ունենայի, ամբողջ աշխարհով ___։', ['viajaría', 'viajaré', 'viajo']),
  q('B1', 'Futuro simple', 'El año que viene Lucía ___ dieciséis años.', 'Հաջորդ տարի Լուսիան տասնվեց տարեկան ___։', ['tendrá', 'tenía', 'tuvo']),
  q('B1', 'Condicional simple', '¿Me ___ pasar la sal, por favor?', 'Աղը կփոխանցե՞ս, խնդրում եմ։', ['podrías', 'podrás', 'pudiste']),
  q('B1', 'Condicional simple', 'Yo en tu lugar ___ más.', 'Քո տեղը լինեի, ավելի շատ ___։', ['practicaría', 'practicaré', 'practiqué']),
  q('B1', 'Pretérito imperfecto', 'Mientras ___, empezó a nevar.', 'Մինչ մենք ___, սկսեց ձյուն գալ։', ['bailábamos', 'bailamos', 'bailaremos']),
  q('B1', 'Pretérito imperfecto', 'Cuando llegué a casa, mi hermano ___ la guitarra.', 'Երբ տուն հասա, եղբայրս կիթառ ___։', ['tocaba', 'tocó', 'tocará']),
  q('B1', 'Futuro simple', 'En el futuro, los robots ___ en casa.', 'Ապագայում ռոբոտները տանը ___։', ['cocinarán', 'cocinaban', 'cocinaron']),
  q('B1', 'Condicional simple', 'Me ___ aprender a bailar tango.', 'Կցանկանայի սովորել տանգո պարել։', ['encantaría', 'encantará', 'encantó']),
  q('B1', 'Pretérito imperfecto', 'Ayer ___ mucho frío y por eso me quedé en casa.', 'Երեկ շատ ցուրտ ___, դրա համար տանը մնացի։', ['hacía', 'hará', 'haría']),
  q('B1', 'Condicional simple', '¿Qué ___ tú en mi situación?', 'Դու ի՞նչ ___ իմ տեղում։', ['harías', 'harás', 'hiciste']),
  q('B1', 'Futuro simple', 'Pronto ___ las vacaciones de invierno.', 'Շուտով ձմեռային արձակուրդները ___։', ['llegarán', 'llegaban', 'llegaron']),
  q('B1', 'Futuro simple', 'Futuro de «salir» (yo):', '«salir» բայի ապառնին (ես)՝', ['saldré', 'saliré', 'salré']),
  q('B1', 'Condicional simple', 'Condicional de «decir» (ella):', '«decir» բայի պայմանականը (նա)՝', ['diría', 'deciría', 'dirá']),
  q('B1', 'Comprensión lectora', 'Lee: «Si no nevara, iríamos a la playa. Pero hoy nieva, así que jugaremos al parchís.» ¿Qué harán hoy?', 'Կարդա՛․ «Եթե ձյուն չգար, լողափ կգնայինք։ Բայց այսօր ձյուն է գալիս, ուստի պարչիս կխաղանք»։ Ի՞նչ կանեն այսօր։', ['Jugarán al parchís', 'Irán a la playa', 'Dormirán todo el día']),
  q('B1', 'Pretérito indefinido', 'Cuando era niña siempre jugaba con muñecas, pero un día ___ el baile.', 'Երբ երեխա էի, միշտ տիկնիկներով էի խաղում, բայց մի օր ___ պարը։', ['descubrí', 'descubría', 'descubro']),
  q('B1', 'Vocabulario', '«Echar una mano» significa…', '«Echar una mano» նշանակում է…', ['ayudar', 'saludar', 'lanzar algo']),
  q('B1', 'Futuro simple', 'Si practicas cada día, ___ muy bien.', 'Եթե ամեն օր պարապես, շատ լավ ___։', ['bailarás', 'bailarías', 'bailaste']),

  // ---------------- B2 ----------------
  q('B2', 'Gramática avanzada', 'Si hubiera practicado más, ___ el concurso.', 'Եթե ավելի շատ պարապած լինեի, մրցույթում ___։', ['habría ganado', 'había ganado', 'habré ganado']),
  q('B2', 'Futuro simple', 'Para el viernes, ya ___ todos los ensayos.', 'Մինչև ուրբաթ արդեն ___ բոլոր փորձերը։', ['habremos terminado', 'terminaríamos', 'terminábamos']),
  q('B2', 'Condicional simple', 'Me dijo que ___ al día siguiente.', 'Նա ինձ ասաց, որ հաջորդ օրը ___։', ['vendría', 'vendrá', 'viene']),
  q('B2', 'Futuro simple', 'No sé dónde está Pablo. ___ en casa.', 'Չգիտեմ՝ որտեղ է Պաբլոն։ Երևի տանն ___։', ['Estará', 'Estaría', 'Estuvo']),
  q('B2', 'Pretérito indefinido', 'Serían las diez cuando ___ el timbre.', 'Մոտավորապես ժամը տասն էր, երբ դռան զանգը ___։', ['sonó', 'sonaba', 'sonará']),
  q('B2', 'Gramática avanzada', 'Llevaba dos años ___ flamenco cuando ganó el premio.', 'Արդեն երկու տարի ֆլամենկո էր ___, երբ մրցանակը շահեց։', ['bailando', 'bailar', 'bailado']),
  q('B2', 'Gramática avanzada', 'No creo que ___ tarde.', 'Չեմ կարծում, որ նրանք ուշ ___։', ['lleguen', 'llegan', 'llegarán']),
  q('B2', 'Gramática avanzada', 'Ojalá ___ mañana.', 'Երանի վաղը ձյուն ___։', ['nieve', 'nieva', 'nevará']),
  q('B2', 'Gramática avanzada', 'Cuando ___ dieciocho años, viajaré sola.', 'Երբ տասնութ տարեկան ___, մենակ կճանապարհորդեմ։', ['tenga', 'tengo', 'tendré']),
  q('B2', 'Gramática avanzada', 'Habló como si lo ___ todo.', 'Նա խոսեց այնպես, կարծես ամեն ինչ ___։', ['supiera', 'sabe', 'sabría']),
  q('B2', 'Vocabulario', 'Un sinónimo de «enfadado» es…', '«Բարկացած»-ի հոմանիշն է…', ['molesto', 'alegre', 'tranquilo']),
  q('B2', 'Vocabulario', '¿Qué significa «estar en las nubes»?', 'Ի՞նչ է նշանակում «ամպերի մեջ լինել»։', ['estar distraída', 'estar en un avión', 'estar contenta']),
  q('B2', 'Vocabulario', '«Echar de menos» significa…', '«Echar de menos» նշանակում է…', ['extrañar a alguien', 'perder un juego', 'tirar algo']),
  q('B2', 'Condicional simple', 'Si ___ tiempo, te ayudaría.', 'Եթե ժամանակ ___, կօգնեի քեզ։', ['tuviera', 'tengo', 'tendría']),
  q('B2', 'Comprensión lectora', 'Lee: «Aunque el concierto se canceló por la tormenta, los músicos tocaron en el vestíbulo del hotel y fue una noche inolvidable.» ¿Qué pasó al final?', 'Կարդա՛․ «Թեև համերգը փոթորկի պատճառով չեղարկվեց, երաժիշտները նվագեցին հյուրանոցի նախասրահում, և դա անմոռանալի գիշեր էր»։ Ի՞նչ եղավ վերջում։', ['Los músicos tocaron en el hotel', 'Nadie tocó', 'El concierto fue en la playa']),
  q('B2', 'Gramática avanzada', 'Te lo ___ si me lo hubieras pedido.', 'Կպատմեի քեզ, եթե խնդրած լինեիր։', ['habría contado', 'contaré', 'contaba']),
  q('B2', 'Pretérito imperfecto', 'Antes de mudarnos, ___ cerca del mar.', 'Մինչև տեղափոխվելը ծովի մոտ ___։', ['vivíamos', 'vivimos', 'viviremos']),
  q('B2', 'Comprensión lectora', 'Lee: «Martina no fue a la fiesta porque tenía que ensayar, aunque le habría encantado ir.» ¿Por qué no fue Martina?', 'Կարդա՛․ «Մարտինան խնջույքի չգնաց, որովհետև պետք է փորձ աներ, թեև շատ կուզեր գնալ»։ Ինչո՞ւ Մարտինան չգնաց։', ['Tenía que ensayar', 'No le gustan las fiestas', 'Estaba enferma']),
];

/** Pick questions for a level (with a few from the level below for variety). */
export function quizFor(level: Level): QuizQ[] {
  const order: Level[] = ['A1', 'A2', 'B1', 'B2'];
  const i = order.indexOf(level);
  return QUIZ.filter((x) => x.level === level || (i > 0 && x.level === order[i - 1] && Math.random() < 0.3));
}
