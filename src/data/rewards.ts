import type { Phrase } from '../core/types';

export interface ShopItem {
  id: string; // "sweater:rosa"
  slot: 'sweater' | 'hat' | 'scarf' | 'deco';
  value: string;
  es: string;
  hy: string;
  price: number;
  color?: string;
  emoji: string;
}

export const SHOP: ShopItem[] = [
  { id: 'sweater:rosa', slot: 'sweater', value: 'rosa', es: 'Jersey rosa', hy: 'Վարդագույն սվիտեր', price: 0, color: '#f2a7c8', emoji: '🩷' },
  { id: 'sweater:lila', slot: 'sweater', value: 'lila', es: 'Jersey lila', hy: 'Յասամանագույն սվիտեր', price: 60, color: '#c3a2ef', emoji: '💜' },
  { id: 'sweater:blanco', slot: 'sweater', value: 'blanco', es: 'Jersey blanco de lana', hy: 'Սպիտակ բրդյա սվիտեր', price: 80, color: '#f5f1f7', emoji: '🤍' },
  { id: 'sweater:plata', slot: 'sweater', value: 'plata', es: 'Jersey plateado brillante', hy: 'Փայլուն արծաթագույն սվիտեր', price: 120, color: '#c9ccd6', emoji: '🩶' },
  { id: 'sweater:hielo', slot: 'sweater', value: 'hielo', es: 'Jersey azul hielo', hy: 'Սառցե կապույտ սվիտեր', price: 100, color: '#a9d8f0', emoji: '🩵' },
  { id: 'sweater:frambuesa', slot: 'sweater', value: 'frambuesa', es: 'Jersey de frambuesa', hy: 'Մորագույն սվիտեր', price: 140, color: '#d9467a', emoji: '❤️' },
  { id: 'hat:none', slot: 'hat', value: 'none', es: 'Sin gorro', hy: 'Առանց գլխարկի', price: 0, emoji: '🚫' },
  { id: 'hat:pompon', slot: 'hat', value: 'pompon', es: 'Gorro con pompón', hy: 'Փնջիկով գլխարկ', price: 70, emoji: '🧶' },
  { id: 'hat:boina', slot: 'hat', value: 'boina', es: 'Boina francesa', hy: 'Ֆրանսիական բերետ', price: 90, emoji: '🎨' },
  { id: 'hat:orejeras', slot: 'hat', value: 'orejeras', es: 'Orejeras de peluche', hy: 'Փափուկ ականջակալներ', price: 80, emoji: '🎧' },
  { id: 'hat:tiara', slot: 'hat', value: 'tiara', es: 'Tiara de copos de nieve', hy: 'Ձյան փաթիլներով թագ', price: 200, emoji: '👑' },
  { id: 'scarf:none', slot: 'scarf', value: 'none', es: 'Sin bufanda', hy: 'Առանց շարֆի', price: 0, emoji: '🚫' },
  { id: 'scarf:rosa', slot: 'scarf', value: 'rosa', es: 'Bufanda rosa', hy: 'Վարդագույն շարֆ', price: 50, color: '#ee7fb0', emoji: '🧣' },
  { id: 'scarf:lila', slot: 'scarf', value: 'lila', es: 'Bufanda lila', hy: 'Յասամանագույն շարֆ', price: 50, color: '#a77ee0', emoji: '🧣' },
  { id: 'scarf:blanco', slot: 'scarf', value: 'blanco', es: 'Bufanda blanca', hy: 'Սպիտակ շարֆ', price: 60, color: '#ffffff', emoji: '🧣' },
  { id: 'scarf:plata', slot: 'scarf', value: 'plata', es: 'Bufanda plateada', hy: 'Արծաթագույն շարֆ', price: 90, color: '#b9bcc8', emoji: '🧣' },
  { id: 'deco:munieco', slot: 'deco', value: 'munieco', es: 'Muñeco de nieve', hy: 'Ձնեմարդ', price: 120, emoji: '⛄' },
  { id: 'deco:gato', slot: 'deco', value: 'gato', es: 'Gato Copo junto al fuego', hy: 'Կոպո կատուն կրակի մոտ', price: 150, emoji: '🐈' },
  { id: 'deco:estrella', slot: 'deco', value: 'estrella', es: 'Estrella dorada en el árbol', hy: 'Ոսկե աստղ եղևնու վրա', price: 80, emoji: '⭐' },
  { id: 'deco:regalos', slot: 'deco', value: 'regalos', es: 'Montaña de regalos', hy: 'Նվերների կույտ', price: 100, emoji: '🎁' },
  { id: 'deco:alfombra', slot: 'deco', value: 'alfombra', es: 'Alfombra de pelo rosa', hy: 'Վարդագույն փափուկ գորգ', price: 90, emoji: '🟪' },
  { id: 'deco:luces', slot: 'deco', value: 'luces', es: 'Luces de colores', hy: 'Գունավոր լույսեր', price: 110, emoji: '💡' },
  { id: 'deco:flores', slot: 'deco', value: 'flores', es: 'Flores de Pascua', hy: 'Սուրբ Ծննդյան ծաղիկներ', price: 70, emoji: '🌺' },
  { id: 'deco:globos', slot: 'deco', value: 'globos', es: 'Globos plateados', hy: 'Արծաթագույն փուչիկներ', price: 60, emoji: '🎈' },
];

export const SWEATER_COLORS: Record<string, string> = Object.fromEntries(
  SHOP.filter((s) => s.slot === 'sweater').map((s) => [s.value, s.color!]),
);
export const SCARF_COLORS: Record<string, string> = Object.fromEntries(
  SHOP.filter((s) => s.slot === 'scarf' && s.color).map((s) => [s.value, s.color!]),
);

export interface Medal {
  id: string;
  emoji: string;
  name: Phrase;
  desc: Phrase;
}

export const MEDALS: Medal[] = [
  { id: 'first', emoji: '🥇', name: { es: 'Primera victoria', hy: 'Առաջին հաղթանակ' }, desc: { es: 'Gana tu primera partida.', hy: 'Հաղթիր քո առաջին խաղում։' } },
  { id: 'five', emoji: '❄️', name: { es: 'Copo de oro', hy: 'Ոսկե փաթիլ' }, desc: { es: 'Gana cinco partidas.', hy: 'Հաղթիր հինգ խաղում։' } },
  { id: 'ten', emoji: '🎿', name: { es: 'Constancia', hy: 'Հաստատակամություն' }, desc: { es: 'Juega diez partidas.', hy: 'Խաղա տասը խաղ։' } },
  { id: 'cards', emoji: '🃏', name: { es: 'Reina de las cartas', hy: 'Քարտերի թագուհի' }, desc: { es: 'Gana tres partidas de cartas.', hy: 'Հաղթիր երեք քարտային խաղում։' } },
  { id: 'chess', emoji: '♛', name: { es: 'Maestra del tablero', hy: 'Տախտակի վարպետ' }, desc: { es: 'Gana al ajedrez o a las damas en nivel medio o difícil.', hy: 'Հաղթիր շախմատում կամ շաշկիում միջին կամ դժվար մակարդակում։' } },
  { id: 'detective', emoji: '🔎', name: { es: 'Detective de invierno', hy: 'Ձմեռային խուզարկու' }, desc: { es: 'Resuelve un misterio.', hy: 'Բացահայտիր մեկ առեղծված։' } },
  { id: 'quiz10', emoji: '📚', name: { es: 'Estudiante brillante', hy: 'Փայլուն աշակերտ' }, desc: { es: 'Responde bien diez preguntas de español.', hy: 'Ճիշտ պատասխանիր իսպաներենի տասը հարցի։' } },
  { id: 'quiz30', emoji: '🎓', name: { es: 'Políglota', hy: 'Բազմալեզու' }, desc: { es: 'Responde bien treinta preguntas.', hy: 'Ճիշտ պատասխանիր երեսուն հարցի։' } },
  { id: 'retos', emoji: '🎤', name: { es: 'Sin miedo', hy: 'Առանց վախի' }, desc: { es: 'Completa cinco retos.', hy: 'Կատարիր հինգ մարտահրավեր։' } },
  { id: 'memory', emoji: '🧠', name: { es: 'Memoria de hielo', hy: 'Սառցե հիշողություն' }, desc: { es: 'Termina el Memory en nivel difícil.', hy: 'Ավարտիր հիշողության խաղը դժվար մակարդակում։' } },
  { id: 'tower', emoji: '🧱', name: { es: 'Pulso de acero', hy: 'Պողպատե ձեռք' }, desc: { es: 'Gana una partida de la torre de bloques.', hy: 'Հաղթիր բլոկների աշտարակի խաղում։' } },
  { id: 'tournament', emoji: '🏆', name: { es: 'Campeona del torneo', hy: 'Մրցաշարի չեմպիոն' }, desc: { es: 'Gana el torneo de invierno.', hy: 'Հաղթիր ձմեռային մրցաշարում։' } },
  { id: 'collector', emoji: '🎁', name: { es: 'Coleccionista', hy: 'Հավաքորդ' }, desc: { es: 'Consigue ocho objetos.', hy: 'Ձեռք բեր ութ առարկա։' } },
  { id: 'allgames', emoji: '🌟', name: { es: 'Exploradora del club', hy: 'Ակումբի հետազոտող' }, desc: { es: 'Juega a los doce juegos.', hy: 'Խաղա բոլոր տասներկու խաղերը։' } },
];

export const PLAYER_TITLES: { es: string; hy: string }[] = [
  { es: 'Copo de nieve', hy: 'Ձյան փաթիլ' },
  { es: 'Patinadora', hy: 'Չմշկորդուհի' },
  { es: 'Bailarina de hielo', hy: 'Սառցե պարուհի' },
  { es: 'Estrella del club', hy: 'Ակումբի աստղ' },
  { es: 'Reina del invierno', hy: 'Ձմռան թագուհի' },
  { es: 'Leyenda de la nieve', hy: 'Ձյան լեգենդ' },
];
