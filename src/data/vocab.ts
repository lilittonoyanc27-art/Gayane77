export interface Word {
  es: string;
  hy: string;
  emoji: string;
  cat: CatId;
}

export type CatId = 'invierno' | 'baile' | 'musica' | 'viajes' | 'comida' | 'ropa' | 'animales' | 'emociones' | 'naturaleza';

export const CATEGORIES: { id: CatId; es: string; hy: string; emoji: string }[] = [
  { id: 'invierno', es: 'Invierno', hy: 'Ձմեռ', emoji: '❄️' },
  { id: 'baile', es: 'Baile', hy: 'Պար', emoji: '💃' },
  { id: 'musica', es: 'Música', hy: 'Երաժշտություն', emoji: '🎵' },
  { id: 'viajes', es: 'Viajes', hy: 'Ճանապարհորդություններ', emoji: '✈️' },
  { id: 'comida', es: 'Comida', hy: 'Ուտելիք', emoji: '🍰' },
  { id: 'ropa', es: 'Ropa', hy: 'Հագուստ', emoji: '🧣' },
  { id: 'animales', es: 'Animales', hy: 'Կենդանիներ', emoji: '🦊' },
  { id: 'emociones', es: 'Emociones', hy: 'Զգացմունքներ', emoji: '😊' },
  { id: 'naturaleza', es: 'Naturaleza', hy: 'Բնություն', emoji: '🌲' },
];

type Raw = [string, string, string];

const RAW: Record<CatId, Raw[]> = {
  invierno: [
    ['nieve', 'ձյուն', '❄️'], ['hielo', 'սառույց', '🧊'], ['frío', 'ցուրտ', '🥶'], ['trineo', 'սահնակ', '🛷'],
    ['invierno', 'ձմեռ', '☃️'], ['copo', 'փաթիլ', '❄️'], ['esquí', 'դահուկ', '⛷️'], ['chimenea', 'բուխարի', '🔥'],
    ['diciembre', 'դեկտեմբեր', '📅'], ['tormenta', 'փոթորիկ', '🌨️'], ['regalo', 'նվեր', '🎁'], ['estrella', 'աստղ', '⭐'],
    ['vela', 'մոմ', '🕯️'], ['abeto', 'եղևնի', '🎄'], ['navidad', 'Սուրբ Ծնունդ', '🎄'], ['fiesta', 'տոն', '🎉'],
    ['enero', 'հունվար', '🗓️'], ['muñeco de nieve', 'ձնեմարդ', '⛄'], ['patines', 'չմուշկներ', '⛸️'], ['guirnalda', 'ծաղկեպսակ (գիրլյանդ)', '✨'],
  ],
  baile: [
    ['baile', 'պար', '💃'], ['salsa', 'սալսա', '💃'], ['tango', 'տանգո', '🕺'], ['flamenco', 'ֆլամենկո', '💃'],
    ['ritmo', 'ռիթմ', '🥁'], ['paso', 'քայլ (պարային)', '👣'], ['giro', 'պտույտ', '🌀'], ['pareja', 'զույգ', '👫'],
    ['escenario', 'բեմ', '🎭'], ['ballet', 'բալետ', '🩰'], ['salto', 'ցատկ', '🤸'], ['ensayo', 'փորձ (ռեպետիցիա)', '🗓️'],
    ['estudio', 'ստուդիա', '🏢'], ['clase', 'դաս', '📚'], ['vals', 'վալս', '🎼'], ['hiphop', 'հիփ-հոփ', '🧢'],
    ['espejo', 'հայելի', '🪞'], ['música', 'երաժշտություն', '🎶'], ['bailarina', 'պարուհի', '🩰'], ['coreografía', 'խորեոգրաֆիա', '📝'],
  ],
  musica: [
    ['canción', 'երգ', '🎤'], ['guitarra', 'կիթառ', '🎸'], ['piano', 'դաշնամուր', '🎹'], ['violín', 'ջութակ', '🎻'],
    ['tambor', 'թմբուկ', '🥁'], ['cantante', 'երգիչ', '🎙️'], ['concierto', 'համերգ', '🎶'], ['nota', 'նոտա', '🎵'],
    ['voz', 'ձայն', '🗣️'], ['banda', 'երաժշտական խումբ', '🎸'], ['radio', 'ռադիո', '📻'], ['flauta', 'ֆլեյտա', '🪈'],
    ['trompeta', 'շեփոր', '🎺'], ['auriculares', 'ականջակալներ', '🎧'], ['melodía', 'մեղեդի', '🎼'], ['disco', 'սկավառակ', '💿'],
    ['coro', 'երգչախումբ', '👥'], ['letra', 'երգի բառեր', '📝'], ['micrófono', 'խոսափող', '🎤'], ['artista', 'արտիստ', '🌟'],
  ],
  viajes: [
    ['viaje', 'ճանապարհորդություն', '🧭'], ['avión', 'ինքնաթիռ', '✈️'], ['tren', 'գնացք', '🚆'], ['maleta', 'ճամպրուկ', '🧳'],
    ['mapa', 'քարտեզ', '🗺️'], ['hotel', 'հյուրանոց', '🏨'], ['billete', 'տոմս', '🎫'], ['pasaporte', 'անձնագիր', '🛂'],
    ['aeropuerto', 'օդանավակայան', '🛫'], ['ciudad', 'քաղաք', '🏙️'], ['país', 'երկիր', '🌍'], ['turista', 'զբոսաշրջիկ', '📸'],
    ['museo', 'թանգարան', '🏛️'], ['barco', 'նավ', '🚢'], ['coche', 'մեքենա', '🚗'], ['autobús', 'ավտոբուս', '🚌'],
    ['foto', 'լուսանկար', '📷'], ['recuerdo', 'հուշանվեր', '🎁'], ['vacaciones', 'արձակուրդ', '🏝️'], ['puerto', 'նավահանգիստ', '⚓'],
  ],
  comida: [
    ['pan', 'հաց', '🍞'], ['queso', 'պանիր', '🧀'], ['chocolate', 'շոկոլադ', '🍫'], ['galleta', 'թխվածքաբլիթ', '🍪'],
    ['manzana', 'խնձոր', '🍎'], ['naranja', 'նարինջ', '🍊'], ['pastel', 'տորթ', '🎂'], ['sopa', 'ապուր', '🍲'],
    ['leche', 'կաթ', '🥛'], ['huevo', 'ձու', '🥚'], ['arroz', 'բրինձ', '🍚'], ['pizza', 'պիցցա', '🍕'],
    ['helado', 'պաղպաղակ', '🍦'], ['fresa', 'ելակ', '🍓'], ['uva', 'խաղող', '🍇'], ['té', 'թեյ', '🍵'],
    ['agua', 'ջուր', '💧'], ['plátano', 'բանան', '🍌'], ['tomate', 'լոլիկ', '🍅'], ['miel', 'մեղր', '🍯'],
  ],
  ropa: [
    ['abrigo', 'վերարկու', '🧥'], ['bufanda', 'շարֆ', '🧣'], ['gorro', 'գլխարկ', '🧶'], ['guantes', 'ձեռնոցներ', '🧤'],
    ['botas', 'երկարաճիտ կոշիկներ', '👢'], ['jersey', 'սվիտեր', '🧶'], ['falda', 'կիսաշրջազգեստ', '👗'], ['vestido', 'զգեստ', '👗'],
    ['pantalones', 'տաբատ', '👖'], ['camisa', 'վերնաշապիկ', '👔'], ['zapatos', 'կոշիկներ', '👞'], ['calcetines', 'գուլպաներ', '🧦'],
    ['chaqueta', 'բաճկոն', '🧥'], ['sombrero', 'լայնեզր գլխարկ', '👒'], ['camiseta', 'շապիկ', '👕'], ['pijama', 'գիշերազգեստ', '🛌'],
    ['gafas', 'ակնոց', '👓'], ['bolso', 'պայուսակ', '👜'], ['anillo', 'մատանի', '💍'], ['zapatillas', 'սպորտային կոշիկներ', '👟'],
  ],
  animales: [
    ['gato', 'կատու', '🐱'], ['perro', 'շուն', '🐶'], ['oso', 'արջ', '🐻'], ['zorro', 'աղվես', '🦊'],
    ['lobo', 'գայլ', '🐺'], ['conejo', 'ճագար', '🐰'], ['pingüino', 'պինգվին', '🐧'], ['búho', 'բու', '🦉'],
    ['ciervo', 'եղջերու', '🦌'], ['caballo', 'ձի', '🐴'], ['pájaro', 'թռչուն', '🐦'], ['pez', 'ձուկ', '🐟'],
    ['ratón', 'մուկ', '🐭'], ['ardilla', 'սկյուռ', '🐿️'], ['foca', 'փոկ', '🦭'], ['vaca', 'կով', '🐮'],
    ['león', 'առյուծ', '🦁'], ['tigre', 'վագր', '🐯'], ['mono', 'կապիկ', '🐵'], ['elefante', 'փիղ', '🐘'],
  ],
  emociones: [
    ['alegría', 'ուրախություն', '😊'], ['tristeza', 'տխրություն', '😢'], ['miedo', 'վախ', '😨'], ['amor', 'սեր', '❤️'],
    ['sorpresa', 'զարմանք', '😮'], ['enfado', 'զայրույթ', '😠'], ['calma', 'հանգստություն', '😌'], ['feliz', 'երջանիկ', '😄'],
    ['triste', 'տխուր', '😔'], ['nervioso', 'նյարդային', '😬'], ['cansado', 'հոգնած', '😴'], ['orgulloso', 'հպարտ', '😤'],
    ['celos', 'խանդ', '😒'], ['vergüenza', 'ամոթ', '😳'], ['ilusión', 'ոգևորություն', '✨'], ['risa', 'ծիծաղ', '😂'],
    ['sonrisa', 'ժպիտ', '🙂'], ['aburrido', 'ձանձրացած', '🥱'], ['tranquilo', 'հանգիստ', '😌'], ['contento', 'գոհ', '😊'],
  ],
  naturaleza: [
    ['árbol', 'ծառ', '🌳'], ['flor', 'ծաղիկ', '🌸'], ['río', 'գետ', '🏞️'], ['lago', 'լիճ', '🏞️'],
    ['montaña', 'լեռ', '🏔️'], ['mar', 'ծով', '🌊'], ['bosque', 'անտառ', '🌲'], ['sol', 'արև', '☀️'],
    ['luna', 'լուսին', '🌙'], ['cielo', 'երկինք', '🌌'], ['nube', 'ամպ', '☁️'], ['lluvia', 'անձրև', '🌧️'],
    ['viento', 'քամի', '💨'], ['piedra', 'քար', '🪨'], ['hoja', 'տերև', '🍃'], ['playa', 'լողափ', '🏖️'],
    ['isla', 'կղզի', '🏝️'], ['campo', 'դաշտ', '🌾'], ['volcán', 'հրաբուխ', '🌋'], ['arcoíris', 'ծիածան', '🌈'],
  ],
};

export const WORDS: Word[] = (Object.keys(RAW) as CatId[]).flatMap((cat) =>
  RAW[cat].map(([es, hy, emoji]) => ({ es, hy, emoji, cat })),
);

// --------- verbs -------------
export interface Verb {
  inf: string;
  hy: string;
  /** yo-forms: presente, perfecto, indefinido, imperfecto, futuro, condicional */
  forms: [string, string, string, string, string, string];
  hyForms: [string, string, string, string, string, string];
}

export const TENSES = [
  { es: 'Presente', hy: 'Ներկա' },
  { es: 'Pretérito perfecto', hy: 'Վաղակատար անցյալ' },
  { es: 'Pretérito indefinido', hy: 'Անցյալ կատարյալ' },
  { es: 'Pretérito imperfecto', hy: 'Անցյալ անկատար' },
  { es: 'Futuro simple', hy: 'Ապառնի' },
  { es: 'Condicional simple', hy: 'Ըղձական (պայմանական)' },
];

/** Armenian 1st-person forms built from the infinitive (regular -ել / -ալ verbs). */
function hyRegular(inf: string): Verb['hyForms'] {
  const stem = inf.slice(0, -2);
  if (inf.endsWith('ալ')) {
    return [`${stem}ում եմ`, `${stem}ացել եմ`, `${stem}ացի`, `${stem}ում էի`, `կ${stem}ամ`, `կ${stem}այի`];
  }
  return [`${stem}ում եմ`, `${inf} եմ`, `${stem}եցի`, `${stem}ում էի`, `կ${stem}եմ`, `կ${stem}եի`];
}

type VRaw = [string, string, string, Verb['hyForms']?];
const VRAW: VRaw[] = [
  ['bailar', 'պարել', 'bailo,he bailado,bailé,bailaba,bailaré,bailaría'],
  ['cantar', 'երգել', 'canto,he cantado,canté,cantaba,cantaré,cantaría'],
  ['hablar', 'խոսել', 'hablo,he hablado,hablé,hablaba,hablaré,hablaría'],
  ['comer', 'ուտել', 'como,he comido,comí,comía,comeré,comería', ['ուտում եմ', 'կերել եմ', 'կերա', 'ուտում էի', 'կուտեմ', 'կուտեի']],
  ['beber', 'խմել', 'bebo,he bebido,bebí,bebía,beberé,bebería'],
  ['vivir', 'ապրել', 'vivo,he vivido,viví,vivía,viviré,viviría'],
  ['escribir', 'գրել', 'escribo,he escrito,escribí,escribía,escribiré,escribiría'],
  ['leer', 'կարդալ', 'leo,he leído,leí,leía,leeré,leería'],
  ['jugar', 'խաղալ', 'juego,he jugado,jugué,jugaba,jugaré,jugaría'],
  ['viajar', 'ճանապարհորդել', 'viajo,he viajado,viajé,viajaba,viajaré,viajaría'],
  ['ir', 'գնալ', 'voy,he ido,fui,iba,iré,iría'],
  ['tener', 'ունենալ', 'tengo,he tenido,tuve,tenía,tendré,tendría', ['ունեմ', 'ունեցել եմ', 'ունեցա', 'ունեի', 'կունենամ', 'կունենայի']],
  ['hacer', 'անել', 'hago,he hecho,hice,hacía,haré,haría', ['անում եմ', 'արել եմ', 'արեցի', 'անում էի', 'կանեմ', 'կանեի']],
  ['ser', 'լինել', 'soy,he sido,fui,era,seré,sería', ['եմ', 'եղել եմ', 'եղա', 'էի', 'կլինեմ', 'կլինեի']],
  ['poder', 'կարողանալ', 'puedo,he podido,pude,podía,podré,podría', ['կարողանում եմ', 'կարողացել եմ', 'կարողացա', 'կարողանում էի', 'կկարողանամ', 'կկարողանայի']],
  ['querer', 'ուզել', 'quiero,he querido,quise,quería,querré,querría'],
  ['ver', 'տեսնել', 'veo,he visto,vi,veía,veré,vería', ['տեսնում եմ', 'տեսել եմ', 'տեսա', 'տեսնում էի', 'կտեսնեմ', 'կտեսնեի']],
  ['dormir', 'քնել', 'duermo,he dormido,dormí,dormía,dormiré,dormiría'],
  ['salir', 'դուրս գալ', 'salgo,he salido,salí,salía,saldré,saldría', ['դուրս եմ գալիս', 'դուրս եմ եկել', 'դուրս եկա', 'դուրս էի գալիս', 'դուրս կգամ', 'դուրս կգայի']],
  ['venir', 'գալ', 'vengo,he venido,vine,venía,vendré,vendría', ['գալիս եմ', 'եկել եմ', 'եկա', 'գալիս էի', 'կգամ', 'կգայի']],
  ['decir', 'ասել', 'digo,he dicho,dije,decía,diré,diría'],
  ['escuchar', 'լսել', 'escucho,he escuchado,escuché,escuchaba,escucharé,escucharía'],
  ['aprender', 'սովորել', 'aprendo,he aprendido,aprendí,aprendía,aprenderé,aprendería'],
  ['patinar', 'չմշկել', 'patino,he patinado,patiné,patinaba,patinaré,patinaría'],
  ['nadar', 'լողալ', 'nado,he nadado,nadé,nadaba,nadaré,nadaría'],
  ['cocinar', 'եփել', 'cocino,he cocinado,cociné,cocinaba,cocinaré,cocinaría'],
  ['ganar', 'հաղթել', 'gano,he ganado,gané,ganaba,ganaré,ganaría'],
  ['perder', 'պարտվել', 'pierdo,he perdido,perdí,perdía,perderé,perdería'],
];

export const VERBS: Verb[] = VRAW.map(([inf, hy, f, hyF]) => ({
  inf,
  hy,
  forms: f.split(',') as Verb['forms'],
  hyForms: hyF ?? hyRegular(hy),
}));

// --------- synonyms & antonyms -------------
export interface Pair {
  a: string;
  b: string;
  aHy: string;
  bHy: string;
}

const pr = (a: string, aHy: string, b: string, bHy: string): Pair => ({ a, b, aHy, bHy });

export const SYNONYMS: Pair[] = [
  pr('bonito', 'գեղեցիկ', 'lindo', 'սիրուն'),
  pr('contento', 'գոհ', 'feliz', 'երջանիկ'),
  pr('rápido', 'արագ', 'veloz', 'սրընթաց'),
  pr('empezar', 'սկսել', 'comenzar', 'սկսել'),
  pr('terminar', 'ավարտել', 'acabar', 'վերջացնել'),
  pr('coche', 'մեքենա', 'automóvil', 'ավտոմեքենա'),
  pr('alumno', 'աշակերտ', 'estudiante', 'ուսանող'),
  pr('cara', 'դեմք', 'rostro', 'դեմք (դիմագիծ)'),
  pr('enorme', 'հսկայական', 'gigante', 'վիթխարի'),
  pr('mirar', 'նայել', 'observar', 'դիտել'),
  pr('hablar', 'խոսել', 'conversar', 'զրուցել'),
  pr('regalo', 'նվեր', 'obsequio', 'ընծա'),
  pr('tranquilo', 'հանգիստ', 'sereno', 'անդորր'),
  pr('divertido', 'զվարճալի', 'entretenido', 'ժամանցային'),
  pr('casa', 'տուն', 'hogar', 'օջախ'),
  pr('elegir', 'ընտրել', 'escoger', 'ընտրել'),
];

export const ANTONYMS: Pair[] = [
  pr('alto', 'բարձր', 'bajo', 'ցածր'),
  pr('frío', 'ցուրտ', 'caliente', 'տաք'),
  pr('grande', 'մեծ', 'pequeño', 'փոքր'),
  pr('rápido', 'արագ', 'lento', 'դանդաղ'),
  pr('feliz', 'երջանիկ', 'triste', 'տխուր'),
  pr('día', 'ցերեկ', 'noche', 'գիշեր'),
  pr('abrir', 'բացել', 'cerrar', 'փակել'),
  pr('ganar', 'հաղթել', 'perder', 'պարտվել'),
  pr('empezar', 'սկսել', 'terminar', 'ավարտել'),
  pr('fácil', 'հեշտ', 'difícil', 'դժվար'),
  pr('nuevo', 'նոր', 'viejo', 'հին'),
  pr('subir', 'բարձրանալ', 'bajar', 'իջնել'),
  pr('entrar', 'մտնել', 'salir', 'դուրս գալ'),
  pr('blanco', 'սպիտակ', 'negro', 'սև'),
  pr('cerca', 'մոտ', 'lejos', 'հեռու'),
  pr('siempre', 'միշտ', 'nunca', 'երբեք'),
];
