import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType } from 'react';
import type { GameId, GameProps, GameResult, Mode, Player } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { gameInfo, GAMES } from '../data/content';
import { CHARS, FRIENDS } from '../data/characters';
import { getState, setState, updateSettings, useApp, useSettings } from '../core/store';
import { recordResult, medalById, bumpStat, type RewardSummary } from '../core/rewards';
import { Celebration, Modal } from '../ui/common';
import { clearChat, say } from '../core/chat';
import { fmtTime, shuffle } from '../core/util';
import { syncMusic, sfx } from '../core/audio';

const LOADERS: Record<GameId, () => Promise<{ default: ComponentType<GameProps> }>> = {
  uno: () => import('../games/Uno'),
  monopoly: () => import('../games/Monopoly'),
  jenga: () => import('../games/Jenga'),
  oca: () => import('../games/Oca'),
  adivina: () => import('../games/Adivina'),
  domino: () => import('../games/Domino'),
  parchis: () => import('../games/Parchis'),
  palabras: () => import('../games/Palabras'),
  memory: () => import('../games/Memory'),
  ajedrez: () => import('../games/Ajedrez'),
  misterio: () => import('../games/Misterio'),
  verdad: () => import('../games/Verdad'),
};
const LAZY = Object.fromEntries(Object.entries(LOADERS).map(([k, v]) => [k, lazy(v)])) as unknown as Record<GameId, ComponentType<GameProps>>;

export const PLAYER_COLORS: Record<string, string> = {
  gayane: '#e3649f',
  lucia: '#9a6fe0',
  martina: '#3fa9c9',
  diego: '#e8913a',
  pablo: '#4fa86a',
  profesora: '#c99a2e',
};
const LOCAL_COLORS = ['#e3649f', '#9a6fe0', '#3fa9c9', '#e8913a', '#4fa86a'];

export interface Setup {
  game: GameId;
  mode: Mode;
  opponents: number; // for AI modes
  names: string[]; // local mode (index 0 = Gayane)
}

export function buildPlayers(s: Setup): Player[] {
  const g = gameInfo(s.game);
  const gayane: Player = { id: 'gayane', name: 'Gayane', kind: 'human', color: PLAYER_COLORS.gayane, charId: 'gayane' };
  if (s.game === 'misterio' && s.mode !== 'local' && s.mode !== 'teacher') return [gayane];
  if (s.mode === 'teacher') return [gayane, { id: 'profesora', name: 'Profesora', kind: 'human', color: PLAYER_COLORS.profesora, charId: 'profesora' }];
  if (s.mode === 'local')
    return s.names.slice(0, g.maxPlayers).map((n, i) => (i === 0 ? { ...gayane, name: n || 'Gayane' } : { id: `p${i}`, name: n || `Jugador ${i + 1}`, kind: 'human', color: LOCAL_COLORS[i % LOCAL_COLORS.length] }));
  const max = Math.max(0, g.maxPlayers - 1);
  const k = s.mode === 'quick' ? Math.min(1, max) : Math.max(Math.min(s.opponents, max), Math.max(0, g.minPlayers - 1));
  const friends = s.game === 'ajedrez' ? ['pablo' as const] : shuffle(FRIENDS).slice(0, k);
  return [gayane, ...friends.slice(0, k).map((f) => ({ id: f, name: CHARS[f].name, kind: 'ai' as const, color: PLAYER_COLORS[f], charId: f }))];
}

export const MODE_INFO: { id: Mode; es: string; emoji: string }[] = [
  { id: 'ai', es: 'Jugar contra la inteligencia artificial', emoji: '🤖' },
  { id: 'teacher', es: 'Jugar con la profesora', emoji: '👩‍🏫' },
  { id: 'local', es: 'Jugar con amigos en el mismo dispositivo', emoji: '👯' },
  { id: 'quick', es: 'Partida rápida', emoji: '⚡' },
];

export function SetupScreen({ game, onStart, onBack }: { game: GameId; onStart: (s: Setup) => void; onBack: () => void }) {
  const g = gameInfo(game);
  const lastMode = useApp((s) => s.lastMode);
  const [mode, setMode] = useState<Mode>(lastMode === 'tournament' ? 'ai' : lastMode);
  const [opp, setOpp] = useState(Math.min(3, g.maxPlayers - 1));
  const [count, setCount] = useState(Math.min(2, g.maxPlayers));
  const [names, setNames] = useState(['Gayane', 'Ana', 'Mariam', 'Nare', 'Lilit']);
  const [rules, setRules] = useState(false);
  const allowedModes = MODE_INFO.filter((m) => !(m.id === 'local' && g.maxPlayers < 2));
  return (
    <div className="panel screen">
      <div className="screen-head">
        <Btn t="Volver" icon="←" onClick={onBack} />
        <h2>
          {g.emoji} <Es t={g.es} hy={g.hy} />
        </h2>
      </div>
      <p>
        <Es t={g.desc.es} hy={g.desc.hy} />
      </p>
      <p className="muted">
        📚 <Es t={g.skills.es} hy={g.skills.hy} />
      </p>
      <Btn t="Ver reglas" icon="📜" onClick={() => setRules(true)} />
      <h3>
        <Es t="Modo de juego" />
      </h3>
      <div className="mode-list">
        {allowedModes.map((m) => (
          <div key={m.id} className={`mode-row ${mode === m.id ? 'on' : ''}`} onClick={() => setMode(m.id)}>
            <span className="big-emoji">{m.emoji}</span>
            <Es t={m.es} />
            <span className="radio">{mode === m.id ? '●' : '○'}</span>
          </div>
        ))}
      </div>
      {mode === 'teacher' && (
        <p className="muted">
          <Es t="Gayane y la profesora juegan por turnos en este dispositivo." />
        </p>
      )}
      {mode === 'ai' && g.maxPlayers > 2 && game !== 'misterio' && (
        <div className="row">
          <Es t="Rivales" />:
          {[...Array(g.maxPlayers - 1)].map((_, i) => (
            <button key={i} className={`num ${opp === i + 1 ? 'on' : ''}`} onClick={() => setOpp(i + 1)}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
      {mode === 'local' && (
        <>
          <div className="row">
            <Es t="Número de jugadores" />:
            {[...Array(g.maxPlayers - 1)].map((_, i) => (
              <button key={i} className={`num ${count === i + 2 ? 'on' : ''}`} onClick={() => setCount(i + 2)}>
                {i + 2}
              </button>
            ))}
          </div>
          <div className="names">
            {names.slice(0, count).map((n, i) => (
              <input key={i} value={n} maxLength={12} onChange={(e) => setNames(names.map((x, k) => (k === i ? e.target.value : x)))} aria-label={`Jugador ${i + 1}`} />
            ))}
          </div>
        </>
      )}
      <Btn t="Empezar" icon="▶" className="primary big" onClick={() => onStart({ game, mode, opponents: opp, names: names.slice(0, count) })} />
      {rules && <RulesModal game={game} onClose={() => setRules(false)} />}
    </div>
  );
}

export function RulesModal({ game, onClose }: { game: GameId; onClose: () => void }) {
  const g = gameInfo(game);
  return (
    <Modal onClose={onClose}>
      <h3>
        {g.emoji} <Es t="Reglas del juego" />: <Es t={g.es} hy={g.hy} />
      </h3>
      <ol className="rules">
        {g.rules.map((r) => (
          <li key={r.es}>
            <Es t={r.es} hy={r.hy} />
          </li>
        ))}
      </ol>
    </Modal>
  );
}

interface Finished {
  r: GameResult;
  reward: RewardSummary;
  time: number;
}

const PLACE_POINTS = [10, 6, 3, 1];

export function GameHost({ setup, onExit, onNextTournament }: { setup: Setup; onExit: () => void; onNextTournament?: () => void }) {
  const [key, setKey] = useState(0);
  const players = useMemo(() => buildPlayers(setup), [setup, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [time, setTime] = useState(0);
  const [done, setDone] = useState<Finished | null>(null);
  const [rules, setRules] = useState(false);
  const [pause, setPause] = useState(false);
  const st = useSettings();
  const g = gameInfo(setup.game);
  const Game = LAZY[setup.game];

  useEffect(() => {
    setTime(0);
    setDone(null);
    clearChat();
    const t = setInterval(() => setTime((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [key]);

  useEffect(() => () => clearChat(), []);

  function onFinish(r: GameResult) {
    const reward = recordResult(setup.game, setup.mode, r, time);
    if (setup.mode === 'tournament') {
      setState((s) => {
        if (!s.tournament) return s;
        const ranking = Object.entries(r.scores).sort((a, b) => b[1] - a[1]);
        const ids = ['gayane', ...FRIENDS];
        const scores = s.tournament.scores.slice();
        ids.forEach((id, k) => {
          const place = ranking.findIndex(([pid]) => pid === id);
          if (place >= 0) scores[k] += PLACE_POINTS[place] ?? 0;
        });
        scores[0] += Math.round(Math.max(0, r.gayaneScore) / 25);
        return { ...s, tournament: { ...s.tournament, scores, placements: [...s.tournament.placements, r.gayanePlace], index: s.tournament.index + 1 } };
      });
    }
    setDone({ r, reward, time });
  }

  const restart = () => {
    setKey((k) => k + 1);
    setPause(false);
  };
  const isTournament = setup.mode === 'tournament';
  const tour = useApp((s) => s.tournament);

  return (
    <div className="game-host">
      <div className="game-bar">
        <button className="icon-btn" onClick={() => setPause(true)} aria-label="Menú">
          ☰
        </button>
        <div className="game-title">
          {g.emoji} <Es t={g.es} hy={g.hy} inline={false} />
          {isTournament && tour && (
            <span className="pill">
              🏆 {Math.min(tour.index + 1, tour.games.length)}/{tour.games.length}
            </span>
          )}
        </div>
        <span className="pill timer">⏱ {fmtTime(time)}</span>
        <button className={`icon-btn ${st.showTranslations ? 'on' : ''}`} onClick={() => updateSettings({ showTranslations: !st.showTranslations })} title="Mostrar traducción">
          Հ
        </button>
        <button className="icon-btn" onClick={() => setRules(true)} title="Reglas del juego">
          📜
        </button>
        <button
          className={`icon-btn ${st.music ? 'on' : ''}`}
          onClick={() => {
            updateSettings({ music: !st.music });
            syncMusic();
          }}
          title="Música"
        >
          {st.music ? '🎵' : '🔇'}
        </button>
      </div>
      <div className="game-body">
        <Suspense fallback={<div className="loading">❄</div>}>
          <Game key={key} players={players} mode={setup.mode} level={st.level} quick={setup.mode === 'quick' || setup.mode === 'tournament'} onFinish={onFinish} />
        </Suspense>
      </div>
      {rules && <RulesModal game={setup.game} onClose={() => setRules(false)} />}
      {pause && (
        <Modal onClose={() => setPause(false)}>
          <h3>
            <Es t="Configuración" />
          </h3>
          <div className="menu-list">
            <MenuItem t="Continuar" icon="▶" onClick={() => setPause(false)} />
            <MenuItem t="Reiniciar partida" icon="🔄" onClick={restart} />
            <MenuItem t="Reglas del juego" icon="📜" onClick={() => (setPause(false), setRules(true))} />
            <MenuItem t="Música" icon={st.music ? '🎵' : '🔇'} state={st.music} onClick={() => (updateSettings({ music: !st.music }), syncMusic())} />
            <MenuItem t="Sonido" icon={st.sound ? '🔔' : '🔕'} state={st.sound} onClick={() => updateSettings({ sound: !st.sound })} />
            <MenuItem t="Voces" icon={st.voices ? '🗣️' : '🤐'} state={st.voices} onClick={() => updateSettings({ voices: !st.voices })} />
            <MenuItem t="Mostrar traducción" icon="Հ" state={st.showTranslations} onClick={() => updateSettings({ showTranslations: !st.showTranslations })} />
            <MenuItem t="Salir al menú" icon="🏠" onClick={onExit} />
          </div>
        </Modal>
      )}
      {done && (
        <ResultOverlay
          done={done}
          players={players}
          tournament={isTournament}
          onAgain={restart}
          onMenu={onExit}
          onNext={onNextTournament}
        />
      )}
    </div>
  );
}

export function MenuItem({ t, icon, onClick, state, hy, disabled }: { t: string; icon: string; onClick: () => void; state?: boolean; hy?: string; disabled?: boolean }) {
  return (
    <div className={`menu-item ${disabled ? 'disabled' : ''}`}>
      <span className="menu-icon">{icon}</span>
      <Es t={t} hy={hy} className="menu-text" />
      {state !== undefined && (
        <span className={`state ${state ? 'on' : ''}`}>
          <Es t={state ? 'Activado' : 'Desactivado'} inline={false} />
        </span>
      )}
      <button
        className="go"
        disabled={disabled}
        onClick={() => {
          sfx('click');
          onClick();
        }}
        aria-label={t}
      >
        {state !== undefined ? '⇄' : '▶'}
      </button>
    </div>
  );
}

function ResultOverlay({ done, players, tournament, onAgain, onMenu, onNext }: { done: Finished; players: Player[]; tournament: boolean; onAgain: () => void; onMenu: () => void; onNext?: () => void }) {
  const { r, reward } = done;
  const ranking = Object.entries(r.scores).sort((a, b) => b[1] - a[1]);
  const tour = getState().tournament;
  const tourOver = tournament && tour && tour.index >= tour.games.length;
  useEffect(() => {
    if (r.gayaneWon) say(players.find((p) => p.kind === 'ai')?.charId ?? 'lucia', 'playAgain', { chance: 0.6, silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="modal-back">
      {r.gayaneWon && <Celebration />}
      <div className="modal result">
        <div className="result-trophy">{r.gayaneWon ? '🏆' : r.winnerId === null ? '🤝' : '❄️'}</div>
        <h2>{r.gayaneWon ? <Es t="¡Has ganado!" /> : r.winnerId === null ? <Es t="Fin de la partida" /> : <Es t="Fin de la partida" />}</h2>
        {r.detail && (
          <p>
            <Es t={r.detail.es} hy={r.detail.hy} />
          </p>
        )}
        {players.length > 1 && (
          <table className="table">
            <thead>
              <tr>
                <th>
                  <Es t="Puesto" />
                </th>
                <th>
                  <Es t="Jugador" />
                </th>
                <th>
                  <Es t="Puntos" />
                </th>
              </tr>
            </thead>
            <tbody>
              {ranking.map(([id, sc], i) => {
                const p = players.find((x) => x.id === id);
                return (
                  <tr key={id} className={id === 'gayane' ? 'me' : ''}>
                    <td>{i + 1}</td>
                    <td style={{ color: p?.color }}>{p?.name ?? id}</td>
                    <td>{Math.round(sc)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <div className="reward-row">
          <span className="pill gold">
            🪙 +{reward.coins} <Es t="Monedas" inline={false} />
          </span>
          <span className="pill">
            ✨ +{reward.xp} <Es t="Experiencia" inline={false} />
          </span>
          <span className="pill">⏱ {fmtTime(done.time)}</span>
        </div>
        {reward.levelUp && (
          <div className="quiz-fb ok">
            ⬆️ <Es t="Subes de nivel" /> {reward.levelUp}! 🎁
          </div>
        )}
        {reward.giftEarned && !reward.levelUp && (
          <div className="quiz-fb ok">
            🎁 <Es t="Has conseguido" /> <Es t="Cajas de regalo" />
          </div>
        )}
        {reward.newMedals.map((m) => {
          const md = medalById(m)!;
          return (
            <div key={m} className="quiz-fb ok">
              {md.emoji} <Es t="Nueva medalla" />: <Es t={md.name.es} hy={md.name.hy} />
            </div>
          );
        })}
        <div className="row center">
          {tournament ? (
            tourOver ? (
              <Btn t="Resultado del torneo" icon="🏆" className="primary" onClick={onNext} />
            ) : (
              <Btn t="Siguiente juego" icon="▶" className="primary" onClick={onNext} />
            )
          ) : (
            <Btn t="Jugar otra vez" icon="🔄" className="primary" onClick={onAgain} />
          )}
          <Btn t="Salir al menú" icon="🏠" onClick={onMenu} />
        </div>
      </div>
    </div>
  );
}

export const TOURNAMENT_POOL: GameId[] = ['uno', 'oca', 'memory', 'domino', 'parchis', 'adivina', 'palabras', 'jenga', 'monopoly'];

export function startTournament() {
  const games = shuffle(TOURNAMENT_POOL).slice(0, 4);
  setState((s) => ({ ...s, tournament: { games, index: 0, scores: [0, 0, 0, 0, 0], placements: [], active: true } }));
}

export function finishTournament(): 'gold' | 'silver' | 'bronze' | null {
  const t = getState().tournament;
  if (!t) return null;
  const order = t.scores.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
  const place = order.findIndex(([, i]) => i === 0) + 1;
  const trophy = place === 1 ? 'gold' : place === 2 ? 'silver' : place === 3 ? 'bronze' : null;
  setState((s) => ({
    ...s,
    tournament: s.tournament ? { ...s.tournament, active: false } : null,
    profile: {
      ...s.profile,
      coins: s.profile.coins + (trophy === 'gold' ? 150 : trophy === 'silver' ? 80 : trophy === 'bronze' ? 40 : 10),
      gifts: s.profile.gifts + (trophy === 'gold' ? 1 : 0),
      trophies: trophy ? { ...s.profile.trophies, [trophy]: s.profile.trophies[trophy] + 1 } : s.profile.trophies,
    },
  }));
  if (trophy === 'gold') bumpStat('tournamentsWon');
  return trophy;
}

export { GAMES };
