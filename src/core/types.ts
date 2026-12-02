export type Level = 'A1' | 'A2' | 'B1' | 'B2';
export type Mode = 'ai' | 'teacher' | 'local' | 'tournament' | 'quick';
export type GameId =
  | 'uno'
  | 'monopoly'
  | 'jenga'
  | 'oca'
  | 'adivina'
  | 'domino'
  | 'parchis'
  | 'palabras'
  | 'memory'
  | 'ajedrez'
  | 'misterio'
  | 'verdad';

export type CharId = 'gayane' | 'lucia' | 'martina' | 'diego' | 'pablo' | 'profesora';

/** A Spanish phrase with its Armenian translation. */
export interface Phrase {
  es: string;
  hy: string;
}

export interface Player {
  id: string;
  name: string;
  kind: 'human' | 'ai';
  color: string;
  charId?: CharId;
}

export interface GameResult {
  /** id of the winner, null for a draw / cooperative game */
  winnerId: string | null;
  scores: Record<string, number>;
  /** points the human "gayane" player earned for the leaderboard */
  gayaneScore: number;
  gayaneWon: boolean;
  /** 1 = first place */
  gayanePlace: number;
  detail?: Phrase;
}

export interface GameProps {
  players: Player[];
  mode: Mode;
  level: Level;
  quick: boolean;
  onFinish: (r: GameResult) => void;
}

export type Quality = 'low' | 'medium' | 'high';
