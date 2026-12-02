import type { CharId } from '../core/types';

export interface CharInfo {
  id: CharId;
  name: string;
  hy: string;
  color: string;
  sweater: string;
  hair: string;
  hairStyle: 'long' | 'short' | 'bun' | 'curly' | 'ponytail';
  skin: string;
  emoji: string;
  bio: { es: string; hy: string };
}

export const CHARS: Record<CharId, CharInfo> = {
  gayane: {
    id: 'gayane',
    name: 'Gayane',
    hy: 'Գայանե',
    color: '#e889b5',
    sweater: '#f2a7c8',
    hair: '#2b1b17',
    hairStyle: 'long',
    skin: '#f1cdb5',
    emoji: '💃',
    bio: { es: 'Tiene quince años, le encanta bailar y aprende español.', hy: 'Տասնհինգ տարեկան է, շատ է սիրում պարել և իսպաներեն է սովորում։' },
  },
  lucia: {
    id: 'lucia',
    name: 'Lucía',
    hy: 'Լուսիա',
    color: '#b58cf0',
    sweater: '#c7a6f5',
    hair: '#c98c4a',
    hairStyle: 'ponytail',
    skin: '#f4d6c0',
    emoji: '🎨',
    bio: { es: 'Es de Sevilla. Le gustan las manualidades y el flamenco.', hy: 'Սևիլիայից է։ Սիրում է ձեռքի աշխատանքներ և ֆլամենկո։' },
  },
  martina: {
    id: 'martina',
    name: 'Martina',
    hy: 'Մարտինա',
    color: '#6fc3d9',
    sweater: '#9fd8e6',
    hair: '#5a3424',
    hairStyle: 'bun',
    skin: '#e9bf9f',
    emoji: '🧁',
    bio: { es: 'Es de Madrid. Hace los mejores pasteles del club.', hy: 'Մադրիդից է։ Ակումբի ամենահամեղ տորթերն է պատրաստում։' },
  },
  diego: {
    id: 'diego',
    name: 'Diego',
    hy: 'Դիեգո',
    color: '#f0a050',
    sweater: '#f5bd7a',
    hair: '#1d1d1d',
    hairStyle: 'curly',
    skin: '#d9a57f',
    emoji: '🍪',
    bio: { es: 'Es de México. Siempre tiene galletas y cuenta chistes.', hy: 'Մեքսիկայից է։ Միշտ թխվածքաբլիթ ունի և անեկդոտներ է պատմում։' },
  },
  pablo: {
    id: 'pablo',
    name: 'Pablo',
    hy: 'Պաբլո',
    color: '#7fbf8a',
    sweater: '#a5d6ad',
    hair: '#8a5a2b',
    hairStyle: 'short',
    skin: '#f0cfb2',
    emoji: '🎸',
    bio: { es: 'Es de Valencia. Toca la guitarra y le encanta el ajedrez.', hy: 'Վալենսիայից է։ Կիթառ է նվագում և շատ է սիրում շախմատ։' },
  },
  profesora: {
    id: 'profesora',
    name: 'Profesora',
    hy: 'Ուսուցչուհի',
    color: '#d8b04a',
    sweater: '#e6cf8a',
    hair: '#6b4a3a',
    hairStyle: 'bun',
    skin: '#efcdb0',
    emoji: '👩‍🏫',
    bio: { es: 'La profesora de español. Juega con Gayane en el mismo dispositivo.', hy: 'Իսպաներենի ուսուցչուհին։ Խաղում է Գայանեի հետ նույն սարքի վրա։' },
  },
};

export const FRIENDS: CharId[] = ['lucia', 'martina', 'diego', 'pablo'];
