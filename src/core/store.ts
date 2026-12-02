import { useSyncExternalStore } from 'react';
import type { GameId, Level, Mode, Quality } from './types';

export interface Settings {
  music: boolean;
  sound: boolean;
  voices: boolean;
  showTranslations: boolean;
  quality: Quality;
  level: Level;
  musicVolume: number;
  voiceRate: number;
}

export interface Outfit {
  sweater: string;
  hat: string;
  scarf: string;
}

export interface GameStat {
  played: number;
  won: number;
  best: number;
}

export interface ResultEntry {
  game: GameId;
  player: string;
  score: number;
  won: boolean;
  date: number;
  mode: Mode;
  time: number;
}

export interface TournamentState {
  games: GameId[];
  index: number;
  scores: number[];
  placements: number[];
  active: boolean;
}

export interface Profile {
  coins: number;
  xp: number;
  trophies: { gold: number; silver: number; bronze: number };
  medals: string[];
  outfit: Outfit;
  owned: string[];
  decorations: string[];
  gifts: number;
  stats: {
    games: number;
    wins: number;
    perGame: Partial<Record<GameId, GameStat>>;
    quizCorrect: number;
    quizTotal: number;
    retos: number;
    mysteries: number;
    chessWinsLevel: number;
    memoryHard: number;
    tournamentsWon: number;
  };
}

export interface AppState {
  settings: Settings;
  profile: Profile;
  results: ResultEntry[];
  tournament: TournamentState | null;
  lastGame: GameId | null;
  lastMode: Mode;
  seenIntro: boolean;
}

const KEY = 'gayane-winter-club-v1';

export const defaultState: AppState = {
  settings: {
    music: true,
    sound: true,
    voices: true,
    showTranslations: false,
    quality: 'medium',
    level: 'A2',
    musicVolume: 0.35,
    voiceRate: 0.95,
  },
  profile: {
    coins: 100,
    xp: 0,
    trophies: { gold: 0, silver: 0, bronze: 0 },
    medals: [],
    outfit: { sweater: 'rosa', hat: 'none', scarf: 'none' },
    owned: ['sweater:rosa', 'hat:none', 'scarf:none'],
    decorations: [],
    gifts: 1,
    stats: {
      games: 0,
      wins: 0,
      perGame: {},
      quizCorrect: 0,
      quizTotal: 0,
      retos: 0,
      mysteries: 0,
      chessWinsLevel: 0,
      memoryHard: 0,
      tournamentsWon: 0,
    },
  },
  results: [],
  tournament: null,
  lastGame: null,
  lastMode: 'ai',
  seenIntro: false,
};

function deepMerge<T>(base: T, over: unknown): T {
  if (typeof base !== 'object' || base === null || Array.isArray(base)) {
    return (over === undefined ? base : (over as T));
  }
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  if (over && typeof over === 'object') {
    for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
      const b = (base as Record<string, unknown>)[k];
      out[k] = b !== undefined && typeof b === 'object' && b !== null && !Array.isArray(b) ? deepMerge(b, v) : v;
    }
  }
  return out as T;
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    return deepMerge(defaultState, JSON.parse(raw));
  } catch {
    return defaultState;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage might be unavailable (private mode) */
    }
  }, 150);
}

export function getState() {
  return state;
}

export function setState(fn: (s: AppState) => AppState) {
  state = fn(state);
  persist();
  listeners.forEach((l) => l());
}

export function updateSettings(p: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));
}

export function updateProfile(fn: (p: Profile) => Profile) {
  setState((s) => ({ ...s, profile: fn(s.profile) }));
}

export function resetProgress() {
  const settings = state.settings;
  state = { ...defaultState, settings };
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useApp<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state));
}

export function useSettings() {
  return useApp((s) => s.settings);
}

export function useProfile() {
  return useApp((s) => s.profile);
}

// ---------- player level -------------
export function levelFromXp(xp: number) {
  return Math.floor(Math.sqrt(xp / 60)) + 1;
}
export function xpForLevel(l: number) {
  return (l - 1) * (l - 1) * 60;
}
