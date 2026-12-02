import { CHARS } from '../data/characters';
import type { Player } from './types';

const VOWELS = /[աեէըիոօւa-záéíóúAEIOU]$/i;

/** Armenian base name of a player (Armenian spelling for club characters). */
export function hyName(p: Player) {
  if (p.charId) return CHARS[p.charId].hy;
  if (p.id === 'gayane') return 'Գայանե';
  return p.name;
}

/** Armenian nominative with definite article: Լուսիան, Դիեգոն. */
export function hyN(p: Player) {
  const n = hyName(p);
  if (p.charId === 'profesora') return 'Ուսուցչուհին';
  if (!p.charId && p.id !== 'gayane') return VOWELS.test(n) ? `${n}-ն` : `${n}-ը`;
  return VOWELS.test(n) ? `${n}ն` : `${n}ը`;
}

/** Armenian dative: Լուսիային, Դիեգոյին. */
export function hyD(p: Player) {
  const n = hyName(p);
  if (p.charId === 'profesora') return 'Ուսուցչուհուն';
  if (!p.charId && p.id !== 'gayane') return `${n}-ին`;
  if (/ո$/.test(n)) return `${n}յին`;
  if (/ա$/.test(n)) return `${n}յին`;
  return `${n}ին`;
}

/** Armenian genitive: Լուսիայի, Գայանեի, Դիեգոյի. */
export function hyG(p: Player) {
  const n = hyName(p);
  if (p.charId === 'profesora') return 'Ուսուցչուհու';
  if (!p.charId && p.id !== 'gayane') return `${n}-ի`;
  if (/[աո]$/.test(n)) return `${n}յի`;
  return `${n}ի`;
}
