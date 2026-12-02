import type { Phrase } from '../core/types';

export type ChatCat =
  | 'yourTurn'
  | 'goodMove'
  | 'surprise'
  | 'winning'
  | 'badLuck'
  | 'almost'
  | 'help'
  | 'myTurn'
  | 'interesting'
  | 'thinking'
  | 'encourage'
  | 'lastGame'
  | 'playAgain'
  | 'youWin'
  | 'iWin'
  | 'oneCard'
  | 'chooseColor'
  | 'drawTwo'
  | 'drawFour'
  | 'careful'
  | 'joke'
  | 'question'
  | 'greeting'
  | 'capture'
  | 'captured'
  | 'check'
  | 'skip'
  | 'reverse'
  | 'buy'
  | 'rent'
  | 'start';

export const CHAT: Record<ChatCat, Phrase[]> = {
  yourTurn: [
    { es: '¡Gayane, te toca!', hy: 'Գայանե՛, քո հերթն է։' },
    { es: 'Venga, Gayane, es tu turno.', hy: 'Դե, Գայանե, քո հերթն է։' },
    { es: 'Te toca a ti. ¡Sorpréndenos!', hy: 'Քո հերթն է։ Զարմացրո՛ւ մեզ։' },
  ],
  goodMove: [
    { es: '¡Qué buena jugada!', hy: 'Ի՜նչ լավ քայլ էր։' },
    { es: '¡Muy bien hecho!', hy: 'Շատ լավ է արված։' },
    { es: '¡Eres una crack!', hy: 'Դու հրաշալի ես։' },
    { es: '¡Impresionante!', hy: 'Տպավորիչ է։' },
    { es: '¡Esa jugada ha sido genial!', hy: 'Այդ քայլը հիանալի էր։' },
  ],
  surprise: [
    { es: '¡No me lo esperaba!', hy: 'Չէի սպասում։' },
    { es: '¡Madre mía!', hy: 'Վա՜յ, աստված իմ։' },
    { es: '¡Qué sorpresa!', hy: 'Ի՜նչ անակնկալ է։' },
  ],
  winning: [
    { es: 'Creo que vas a ganar.', hy: 'Կարծում եմ՝ դու կհաղթես։' },
    { es: 'Hoy tienes mucha suerte.', hy: 'Այսօր քո բախտը շատ է բերում։' },
    { es: 'Vas muy bien, Gayane.', hy: 'Շատ լավ ես խաղում, Գայանե։' },
  ],
  badLuck: [
    { es: 'Esta vez he tenido mala suerte.', hy: 'Այս անգամ բախտս չբերեց։' },
    { es: '¡Uf, qué mala suerte!', hy: 'Ուֆ, ի՜նչ անհաջողություն։' },
    { es: 'Bueno, la próxima vez será mejor.', hy: 'Լավ, հաջորդ անգամ ավելի լավ կլինի։' },
  ],
  almost: [
    { es: '¡Casi lo consigues!', hy: 'Քիչ էր մնացել, որ ստացվեր։' },
    { es: '¡Por muy poco!', hy: 'Շատ քիչ էր մնացել։' },
  ],
  help: [
    { es: '¿Quieres que te ayude?', hy: 'Ուզո՞ւմ ես՝ օգնեմ։' },
    { es: 'Si necesitas una pista, dímelo.', hy: 'Եթե հուշում պետք լինի, ասա ինձ։' },
  ],
  myTurn: [
    { es: 'Ahora es mi turno.', hy: 'Հիմա իմ հերթն է։' },
    { es: 'Me toca a mí.', hy: 'Իմ հերթն է։' },
    { es: 'A ver qué hago…', hy: 'Տեսնենք՝ ինչ կանեմ…' },
  ],
  interesting: [
    { es: '¡Esta partida está muy interesante!', hy: 'Այս խաղը շատ հետաքրքիր է։' },
    { es: '¡Qué emoción!', hy: 'Ի՜նչ հուզիչ է։' },
  ],
  thinking: [
    { es: 'Necesito pensar un poco.', hy: 'Պետք է մի քիչ մտածեմ։' },
    { es: 'Mmm… déjame pensar.', hy: 'Մմմ… թույլ տուր մտածեմ։' },
  ],
  encourage: [
    { es: '¡No te rindas!', hy: 'Մի՛ հանձնվիր։' },
    { es: '¡Tú puedes, Gayane!', hy: 'Դու կարող ես, Գայանե՛։' },
    { es: '¡Ánimo! Todavía puedes ganar.', hy: 'Առա՛ջ։ Դու դեռ կարող ես հաղթել։' },
  ],
  lastGame: [{ es: '¿Jugamos una última partida?', hy: 'Մի վերջին խաղ էլ խաղա՞նք։' }],
  playAgain: [{ es: '¡Vamos a jugar otra vez!', hy: 'Եկ նորից խաղանք։' }],
  youWin: [
    { es: '¡Has ganado!', hy: 'Դու հաղթեցիր։' },
    { es: '¡Enhorabuena, Gayane!', hy: 'Շնորհավորում եմ, Գայանե՛։' },
    { es: '¡Eres la campeona!', hy: 'Դու չեմպիոնն ես։' },
  ],
  iWin: [
    { es: '¡He ganado!', hy: 'Ես հաղթեցի։' },
    { es: '¡Sí! ¡Victoria!', hy: 'Այո՜, հաղթանակ։' },
  ],
  oneCard: [{ es: '¡Solo me queda una carta!', hy: 'Ինձ միայն մեկ քարտ է մնացել։' }],
  chooseColor: [{ es: 'Elige un color.', hy: 'Ընտրիր գույնը։' }],
  drawTwo: [{ es: 'Tienes que robar dos cartas.', hy: 'Դու պետք է երկու քարտ վերցնես։' }],
  drawFour: [{ es: 'Tienes que robar cuatro cartas.', hy: 'Դու պետք է չորս քարտ վերցնես։' }],
  careful: [{ es: '¡Cuidado! Estás a punto de perder.', hy: 'Զգո՛ւյշ։ Դու ուր որ է կպարտվես։' }],
  joke: [
    { es: '¡Hace tanto frío que hasta el chocolate quiere una bufanda!', hy: 'Այնքան ցուրտ է, որ նույնիսկ շոկոլադն է շարֆ ուզում։' },
    { es: 'Diego siempre pierde… ¡pero nunca pierde la sonrisa!', hy: 'Դիեգոն միշտ պարտվում է… բայց երբեք չի կորցնում ժպիտը։' },
    { es: 'Si gano, invito a todos a chocolate caliente.', hy: 'Եթե հաղթեմ, բոլորին տաք շոկոլադ կհյուրասիրեմ։' },
    { es: 'El muñeco de nieve dice que juega mejor que yo.', hy: 'Ձնեմարդն ասում է, որ ինձնից լավ է խաղում։' },
  ],
  question: [
    { es: '¿Qué te gusta hacer en invierno?', hy: 'Ի՞նչ ես սիրում անել ձմռանը։' },
    { es: '¿Cuál es tu canción favorita?', hy: 'Ո՞րն է քո սիրած երգը։' },
    { es: '¿Has bailado salsa alguna vez?', hy: 'Երբևէ սալսա պարե՞լ ես։' },
    { es: '¿Adónde te gustaría viajar?', hy: 'Ո՞ւր կցանկանայիր ճանապարհորդել։' },
    { es: '¿Qué hiciste el fin de semana?', hy: 'Ի՞նչ արեցիր հանգստյան օրերին։' },
  ],
  greeting: [
    { es: '¡Hola, Gayane! ¡Bienvenida al club!', hy: 'Բարև, Գայանե՛։ Բարի գալուստ ակումբ։' },
    { es: '¡Qué bien que estés aquí!', hy: 'Ինչ լավ է, որ այստեղ ես։' },
    { es: '¿Quieres un chocolate caliente?', hy: 'Տաք շոկոլադ ուզո՞ւմ ես։' },
    { es: '¡Mira cómo nieva fuera!', hy: 'Նայի՛ր, թե ինչպես է դրսում ձյուն գալիս։' },
  ],
  capture: [
    { es: '¡Te he comido!', hy: 'Ես քեզ կերա։' },
    { es: '¡Lo siento, vuelves a casa!', hy: 'Ներիր, տուն ես վերադառնում։' },
  ],
  captured: [
    { es: '¡Ay, me han comido!', hy: 'Վա՜յ, ինձ կերան։' },
    { es: '¡Oh, no! ¡Mi ficha!', hy: 'Օ՜, ո՛չ։ Իմ խաղաքարը։' },
  ],
  check: [
    { es: '¡Jaque!', hy: 'Շախ։' },
    { es: '¡Cuidado con tu rey!', hy: 'Զգույշ եղիր թագավորիդ հետ։' },
  ],
  skip: [{ es: '¡Pierdes el turno!', hy: 'Բաց ես թողնում հերթդ։' }],
  reverse: [{ es: '¡Cambio de dirección!', hy: 'Ուղղության փոփոխություն։' }],
  buy: [
    { es: '¡Lo compro!', hy: 'Գնում եմ։' },
    { es: 'Es una buena inversión.', hy: 'Լավ ներդրում է։' },
  ],
  rent: [
    { es: 'Tienes que pagar el alquiler.', hy: 'Պետք է վճարես վարձը։' },
    { es: '¡Gracias por el dinero!', hy: 'Շնորհակալություն փողի համար։' },
  ],
  start: [
    { es: '¡Que empiece la partida!', hy: 'Թող սկսվի խաղը։' },
    { es: '¡Buena suerte a todos!', hy: 'Հաջողություն բոլորին։' },
  ],
};
