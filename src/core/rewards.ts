import { getState, setState, levelFromXp, type Profile } from './store';
import { MEDALS, SHOP } from '../data/rewards';
import { GAMES } from '../data/content';
import type { GameId, GameResult, Mode } from './types';
import { pick } from './util';

export interface RewardSummary {
  coins: number;
  xp: number;
  levelUp: number | null;
  newMedals: string[];
  giftEarned: boolean;
}

function checkMedals(p: Profile): string[] {
  const s = p.stats;
  const have = new Set(p.medals);
  const out: string[] = [];
  const give = (id: string, cond: boolean) => {
    if (cond && !have.has(id)) out.push(id);
  };
  give('first', s.wins >= 1);
  give('five', s.wins >= 5);
  give('ten', s.games >= 10);
  give('cards', (s.perGame.uno?.won ?? 0) >= 3);
  give('chess', s.chessWinsLevel >= 1);
  give('detective', s.mysteries >= 1);
  give('quiz10', s.quizCorrect >= 10);
  give('quiz30', s.quizCorrect >= 30);
  give('retos', s.retos >= 5);
  give('memory', s.memoryHard >= 1);
  give('tower', (s.perGame.jenga?.won ?? 0) >= 1);
  give('tournament', s.tournamentsWon >= 1);
  give('collector', p.owned.filter((o) => !o.endsWith(':none') && o !== 'sweater:rosa').length >= 8);
  give('allgames', GAMES.every((g) => (s.perGame[g.id]?.played ?? 0) > 0));
  return out;
}

export function recordResult(game: GameId, mode: Mode, r: GameResult, time: number): RewardSummary {
  const before = getState().profile;
  const coins = (r.gayaneWon ? 40 : 12) + Math.min(40, Math.round(Math.max(0, r.gayaneScore) / 10)) + (mode === 'tournament' ? 10 : 0);
  const xp = (r.gayaneWon ? 50 : 20) + (mode === 'quick' ? 0 : 10);
  let summary: RewardSummary = { coins, xp, levelUp: null, newMedals: [], giftEarned: false };

  setState((s) => {
    const p = s.profile;
    const pg = p.stats.perGame[game] ?? { played: 0, won: 0, best: 0 };
    const stats = {
      ...p.stats,
      games: p.stats.games + 1,
      wins: p.stats.wins + (r.gayaneWon ? 1 : 0),
      perGame: {
        ...p.stats.perGame,
        [game]: { played: pg.played + 1, won: pg.won + (r.gayaneWon ? 1 : 0), best: Math.max(pg.best, r.gayaneScore) },
      },
    };
    const newXp = p.xp + xp;
    const lvBefore = levelFromXp(p.xp);
    const lvAfter = levelFromXp(newXp);
    let np: Profile = { ...p, coins: p.coins + coins, xp: newXp, stats };
    if (lvAfter > lvBefore) {
      np.gifts += 1;
      summary.levelUp = lvAfter;
      summary.giftEarned = true;
    }
    // every 3rd win → gift box
    if (r.gayaneWon && stats.wins % 3 === 0) {
      np.gifts += 1;
      summary.giftEarned = true;
    }
    const medals = checkMedals(np);
    if (medals.length) {
      np = { ...np, medals: [...np.medals, ...medals], coins: np.coins + medals.length * 25 };
      summary.newMedals = medals;
    }
    const entry = { game, player: 'Gayane', score: Math.round(r.gayaneScore), won: r.gayaneWon, date: Date.now(), mode, time };
    return { ...s, profile: np, results: [entry, ...s.results].slice(0, 200), lastGame: game, lastMode: mode };
  });
  summary = { ...summary };
  void before;
  return summary;
}

export function bumpStat(k: 'quizCorrect' | 'quizTotal' | 'retos' | 'mysteries' | 'chessWinsLevel' | 'memoryHard' | 'tournamentsWon', by = 1) {
  setState((s) => {
    const stats = { ...s.profile.stats, [k]: s.profile.stats[k] + by };
    let np = { ...s.profile, stats };
    const medals = checkMedals(np);
    if (medals.length) np = { ...np, medals: [...np.medals, ...medals], coins: np.coins + medals.length * 25 };
    return { ...s, profile: np };
  });
}

/** Opens a gift box: an unowned item, or coins if everything is owned. */
export function openGift(): { item?: (typeof SHOP)[number]; coins?: number } | null {
  const p = getState().profile;
  if (p.gifts <= 0) return null;
  const pool = SHOP.filter((s) => s.price > 0 && !p.owned.includes(s.id) && s.price <= 160);
  if (pool.length && Math.random() < 0.75) {
    const item = pick(pool);
    setState((s) => {
      const owned = [...s.profile.owned, item.id];
      let np = { ...s.profile, gifts: s.profile.gifts - 1, owned };
      const medals = checkMedals(np);
      if (medals.length) np = { ...np, medals: [...np.medals, ...medals] };
      return { ...s, profile: np };
    });
    return { item };
  }
  const coins = 50 + Math.floor(Math.random() * 6) * 10;
  setState((s) => ({ ...s, profile: { ...s.profile, gifts: s.profile.gifts - 1, coins: s.profile.coins + coins } }));
  return { coins };
}

export const medalById = (id: string) => MEDALS.find((m) => m.id === id);
