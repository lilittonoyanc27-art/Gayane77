import { getState } from './store';
import type { CharId } from './types';

let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const all = window.speechSynthesis.getVoices();
  voices = all.filter((v) => v.lang.toLowerCase().startsWith('es'));
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

const FEMALE_HINTS = ['mónica', 'monica', 'paulina', 'marisol', 'helena', 'laura', 'elvira', 'female', 'mujer', 'lucia', 'lucía', 'esperanza', 'sabina', 'google español', 'dalia', 'conchita', 'penélope'];
const MALE_HINTS = ['jorge', 'diego', 'juan', 'carlos', 'pablo', 'alvaro', 'álvaro', 'male', 'enrique', 'miguel', 'raul', 'raúl'];

function pickVoice(gender: 'f' | 'm'): SpeechSynthesisVoice | undefined {
  if (!voices.length) loadVoices();
  if (!voices.length) return undefined;
  const es = voices.filter((v) => v.lang.toLowerCase().startsWith('es-es'));
  const pool = es.length ? es : voices;
  const hints = gender === 'f' ? FEMALE_HINTS : MALE_HINTS;
  const found = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
  return found ?? pool[0];
}

const CHAR_VOICE: Record<CharId, { g: 'f' | 'm'; pitch: number; rate: number }> = {
  gayane: { g: 'f', pitch: 1.15, rate: 1 },
  lucia: { g: 'f', pitch: 1.25, rate: 1.05 },
  martina: { g: 'f', pitch: 1.05, rate: 0.98 },
  diego: { g: 'm', pitch: 0.95, rate: 1.02 },
  pablo: { g: 'm', pitch: 0.8, rate: 0.95 },
  profesora: { g: 'f', pitch: 1, rate: 0.9 },
};

export function speechAvailable() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Speak Spanish text.
 * `force` = user explicitly pressed a 🔊 button: speak even if character voices are off.
 */
export function speak(text: string, opts: { char?: CharId; force?: boolean } = {}) {
  if (!speechAvailable()) return;
  const st = getState().settings;
  if (!opts.force && !st.voices) return;
  const clean = text.replace(/[«»"“”]/g, '').replace(/_{2,}/g, ', ');
  const u = new SpeechSynthesisUtterance(clean);
  const cv = CHAR_VOICE[opts.char ?? 'profesora'];
  const v = pickVoice(cv.g);
  if (v) u.voice = v;
  u.lang = v?.lang ?? 'es-ES';
  // When no male voice exists, lower the pitch more to distinguish characters.
  u.pitch = cv.pitch;
  u.rate = cv.rate * st.voiceRate;
  u.volume = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  if (speechAvailable()) window.speechSynthesis.cancel();
}
