import { lazy, Suspense, useEffect, useState } from 'react';
import { TranslationLayer, Es, Btn } from './core/i18n';
import { ChatBubbles, say } from './core/chat';
import { QuizLayer } from './ui/Quiz';
import { getState, setState, useApp } from './core/store';
import { unlockAudio } from './core/audio';
import { GameHost, SetupScreen, type Setup } from './screens/GameHost';
import { MainMenu, SelectGame, Achievements, Tournament, CharacterScreen, LevelScreen, Dictionary, RulesScreen, Settings, type Screen } from './screens/Screens';
import { Modal } from './ui/common';
import type { GameId } from './core/types';
import { pick } from './core/util';

const Room = lazy(() => import('./scene/Room'));

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [setupFor, setSetupFor] = useState<GameId | null>(null);
  const [playing, setPlaying] = useState<Setup | null>(null);
  const seenIntro = useApp((s) => s.seenIntro);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (seenIntro) {
      const t = setTimeout(() => say(pick(['lucia', 'martina', 'diego', 'pablo'] as const), 'greeting', { silent: true }), 1500);
      return () => clearTimeout(t);
    }
  }, [seenIntro]);

  const go = (s: Screen) => {
    setSetupFor(null);
    setScreen(s);
  };

  function playTournamentGame() {
    const t = getState().tournament;
    if (!t) return;
    if (t.index >= t.games.length) {
      setPlaying(null);
      go('tournament');
      return;
    }
    setPlaying({ game: t.games[t.index], mode: 'tournament', opponents: 3, names: [] });
  }

  function restartLast() {
    const s = getState();
    if (!s.lastGame) return;
    setPlaying({ game: s.lastGame, mode: s.lastMode === 'tournament' ? 'ai' : s.lastMode, opponents: 3, names: ['Gayane', 'Ana', 'Mariam', 'Nare'] });
  }

  const inGame = playing !== null;

  return (
    <div className="app">
      <Suspense fallback={<div className="room-fallback" />}>
        <Room paused={inGame || screen === 'character'} />
      </Suspense>

      {!inGame && (
        <div className={`ui-layer ${screen === 'menu' && !setupFor ? 'side' : 'center'}`}>
          {setupFor ? (
            <SetupScreen
              game={setupFor}
              onBack={() => setSetupFor(null)}
              onStart={(s) => {
                setSetupFor(null);
                setPlaying(s);
              }}
            />
          ) : screen === 'menu' ? (
            <MainMenu go={go} playGame={(g) => setSetupFor(g)} restartLast={restartLast} />
          ) : screen === 'select' ? (
            <SelectGame onBack={() => go('menu')} onPick={(g) => setSetupFor(g)} />
          ) : screen === 'achievements' ? (
            <Achievements onBack={() => go('menu')} />
          ) : screen === 'tournament' ? (
            <Tournament onBack={() => go('menu')} onPlay={playTournamentGame} />
          ) : screen === 'character' ? (
            <CharacterScreen onBack={() => go('menu')} />
          ) : screen === 'level' ? (
            <LevelScreen onBack={() => go('menu')} />
          ) : screen === 'dictionary' ? (
            <Dictionary onBack={() => go('menu')} />
          ) : screen === 'rules' ? (
            <RulesScreen onBack={() => go('menu')} />
          ) : (
            <Settings onBack={() => go('menu')} />
          )}
        </div>
      )}

      {inGame && (
        <GameHost
          key={`${playing.game}-${playing.mode}-${getState().tournament?.index ?? 0}`}
          setup={playing}
          onExit={() => {
            setPlaying(null);
            setScreen(playing.mode === 'tournament' ? 'tournament' : 'menu');
          }}
          onNextTournament={playTournamentGame}
        />
      )}

      <ChatBubbles />
      <QuizLayer />
      <TranslationLayer />

      {!seenIntro && (
        <Modal>
          <div className="center intro">
            <div className="brand-flake big">❄</div>
            <h2>Gayane — Winter Game Club</h2>
            <p>
              <Es t="¡Bienvenida, Gayane!" />
            </p>
            <p>
              <Es t="Toca cualquier texto en español para ver la traducción al armenio." />
            </p>
            <p className="muted small">
              <Es t="Haz clic en un personaje para charlar." />
            </p>
            <Btn
              t="Empezar"
              icon="▶"
              className="primary big"
              onClick={() => {
                unlockAudio();
                setState((s) => ({ ...s, seenIntro: true }));
                say('lucia', { es: '¡Hola, Gayane! ¡Bienvenida al club!', hy: 'Բարև, Գայանե՛։ Բարի գալուստ ակումբ։' });
              }}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
