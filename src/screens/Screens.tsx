import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Btn, Es, closeTranslation } from '../core/i18n';
import { GAMES, gameInfo } from '../data/content';
import { CHARS, FRIENDS } from '../data/characters';
import { SHOP, MEDALS, PLAYER_TITLES, SWEATER_COLORS, SCARF_COLORS } from '../data/rewards';
import { WORDS, CATEGORIES, VERBS, TENSES, SYNONYMS, ANTONYMS, type CatId } from '../data/vocab';
import { setState, useApp, useProfile, useSettings, updateSettings, updateProfile, levelFromXp, xpForLevel, resetProgress } from '../core/store';
import { openGift } from '../core/rewards';
import { speak, speechAvailable } from '../core/speech';
import { sfx, syncMusic } from '../core/audio';
import { normalize } from '../core/util';
import { askQuiz } from '../ui/Quiz';
import { Character } from '../scene/Character';
import { Modal, Celebration } from '../ui/common';
import { MenuItem, RulesModal, startTournament, finishTournament } from './GameHost';
import type { GameId, Level } from '../core/types';
import { say } from '../core/chat';

export type Screen = 'menu' | 'select' | 'achievements' | 'tournament' | 'character' | 'level' | 'dictionary' | 'rules' | 'settings';

function Head({ t, onBack, icon }: { t: string; onBack: () => void; icon: string }) {
  return (
    <div className="screen-head">
      <Btn t="Volver" icon="←" onClick={onBack} />
      <h2>
        {icon} <Es t={t} />
      </h2>
    </div>
  );
}

export function playerTitle(level: number) {
  return PLAYER_TITLES[Math.min(PLAYER_TITLES.length - 1, Math.floor((level - 1) / 2))];
}

// ---------------- MENU ----------------
export function MainMenu({ go, playGame, restartLast }: { go: (s: Screen) => void; playGame: (g: GameId) => void; restartLast: () => void }) {
  const st = useSettings();
  const p = useProfile();
  const last = useApp((s) => s.lastGame);
  const tour = useApp((s) => s.tournament);
  const lvl = levelFromXp(p.xp);
  const next = xpForLevel(lvl + 1);
  const prev = xpForLevel(lvl);
  const title = playerTitle(lvl);
  return (
    <div className="panel menu">
      <div className="brand">
        <div className="brand-flake">❄</div>
        <div>
          <h1>Gayane</h1>
          <div className="brand-sub">Winter Game Club</div>
          <Es t="Club de juegos de invierno" className="muted" />
        </div>
      </div>
      <div className="profile-strip">
        <span className="pill">
          <Es t="Nivel" inline={false} /> {lvl} · <Es t={title.es} hy={title.hy} inline={false} />
        </span>
        <span className="pill gold">🪙 {p.coins}</span>
        <span className="pill">🏆 {p.trophies.gold}</span>
        <span className="pill">🎁 {p.gifts}</span>
        <span className="pill">{st.level}</span>
        <div className="xpbar">
          <div style={{ width: `${Math.min(100, ((p.xp - prev) / Math.max(1, next - prev)) * 100)}%` }} />
        </div>
      </div>
      <div className="menu-list">
        <MenuItem t="Jugar" icon="▶️" onClick={() => playGame(last ?? 'uno')} />
        <MenuItem t="Elegir juego" icon="🎲" onClick={() => go('select')} />
        <MenuItem t="Mis logros" icon="🏅" onClick={() => go('achievements')} />
        <MenuItem t="Torneo de invierno" icon="🏆" onClick={() => go('tournament')} hy={tour?.active ? 'Ձմեռային մրցաշար (ընթացքի մեջ է)' : undefined} />
        <MenuItem t="Mi personaje" icon="💃" onClick={() => go('character')} />
        <MenuItem t="Nivel de español" icon="📈" onClick={() => go('level')} />
        <MenuItem t="Diccionario" icon="📖" onClick={() => go('dictionary')} />
        <MenuItem t="Reglas del juego" icon="📜" onClick={() => go('rules')} />
        <MenuItem t="Configuración" icon="⚙️" onClick={() => go('settings')} />
        <MenuItem t="Música" icon={st.music ? '🎵' : '🔇'} state={st.music} onClick={() => (updateSettings({ music: !st.music }), syncMusic())} />
        <MenuItem t="Sonido" icon={st.sound ? '🔔' : '🔕'} state={st.sound} onClick={() => updateSettings({ sound: !st.sound })} />
        {last && <MenuItem t="Reiniciar partida" icon="🔄" onClick={restartLast} />}
      </div>
      <div className="row">
        <Btn
          t={st.showTranslations ? 'Ocultar traducciones' : 'Mostrar traducción'}
          icon="Հ"
          onClick={() => {
            updateSettings({ showTranslations: !st.showTranslations });
            closeTranslation();
          }}
        />
      </div>
      <p className="muted small">
        <Es t="Toca cualquier texto en español para ver la traducción al armenio." />
      </p>
    </div>
  );
}

// ---------------- SELECT GAME ----------------
export function SelectGame({ onBack, onPick }: { onBack: () => void; onPick: (g: GameId) => void }) {
  const stats = useProfile().stats.perGame;
  return (
    <div className="panel screen wide">
      <Head t="Elegir juego" icon="🎲" onBack={onBack} />
      <div className="game-grid">
        {GAMES.map((g) => (
          <div key={g.id} className="game-card">
            <div className="game-emoji">{g.emoji}</div>
            <div className="game-name">
              <Es t={g.es} hy={g.hy} />
            </div>
            <div className="game-desc">
              <Es t={g.desc.es} hy={g.desc.hy} />
            </div>
            <div className="game-foot">
              <span className="muted small">
                👥 {g.minPlayers}–{g.maxPlayers} {stats[g.id]?.won ? `· 🏆 ${stats[g.id]!.won}` : ''}
              </span>
              <Btn t="Jugar" icon="▶" className="primary" onClick={() => onPick(g.id)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------- ACHIEVEMENTS ----------------
export function Achievements({ onBack }: { onBack: () => void }) {
  const p = useProfile();
  const results = useApp((s) => s.results);
  const [gift, setGift] = useState<ReturnType<typeof openGift>>(null);
  const lvl = levelFromXp(p.xp);
  const title = playerTitle(lvl);
  const sorted = useMemo(() => results.slice().sort((a, b) => b.score - a.score).slice(0, 15), [results]);
  return (
    <div className="panel screen wide">
      <Head t="Mis logros" icon="🏅" onBack={onBack} />
      <div className="ach-top">
        <div className="ach-box">
          <div className="big">🥇 {p.trophies.gold}</div>
          <Es t="Copas de oro" />
        </div>
        <div className="ach-box">
          <div className="big">🥈 {p.trophies.silver}</div>
          <Es t="Copas de plata" />
        </div>
        <div className="ach-box">
          <div className="big">🥉 {p.trophies.bronze}</div>
          <Es t="Copas de bronce" />
        </div>
        <div className="ach-box">
          <div className="big">🪙 {p.coins}</div>
          <Es t="Monedas" />
        </div>
        <div className="ach-box">
          <div className="big">⭐ {lvl}</div>
          <Es t={title.es} hy={title.hy} />
        </div>
        <div className="ach-box">
          <div className="big">🎁 {p.gifts}</div>
          <Btn
            t="Abrir regalo"
            disabled={p.gifts <= 0}
            onClick={() => {
              const r = openGift();
              if (r) {
                sfx('win');
                setGift(r);
              }
            }}
          />
        </div>
      </div>
      <h3>
        <Es t="Medallas de invierno" />
      </h3>
      <div className="medals">
        {MEDALS.map((m) => {
          const have = p.medals.includes(m.id);
          return (
            <div key={m.id} className={`medal ${have ? 'have' : ''}`}>
              <div className="medal-emoji">{m.emoji}</div>
              <Es t={m.name.es} hy={m.name.hy} className="medal-name" />
              <Es t={m.desc.es} hy={m.desc.hy} className="muted small" />
              <span className="small">{have ? <Es t="Conseguida" /> : <Es t="Bloqueada" />}</span>
            </div>
          );
        })}
      </div>
      <h3>
        <Es t="Estadísticas" />
      </h3>
      <div className="row wrap">
        <span className="pill">
          <Es t="Partidas jugadas" />: {p.stats.games}
        </span>
        <span className="pill">
          <Es t="Victorias" />: {p.stats.wins}
        </span>
        <span className="pill">
          <Es t="Respuestas correctas" />: {p.stats.quizCorrect}/{p.stats.quizTotal}
        </span>
      </div>
      <h3>
        <Es t="Tabla de resultados" />
      </h3>
      {sorted.length === 0 ? (
        <p className="muted">
          <Es t="Todavía no hay resultados." /> <Es t="Juega a cualquier juego para conseguir puntos." />
        </p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>#</th>
              <th>
                <Es t="Juego" />
              </th>
              <th>
                <Es t="Puntos" />
              </th>
              <th>
                <Es t="Tiempo" />
              </th>
              <th>
                <Es t="Fecha" />
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>
                  {gameInfo(r.game).emoji} {r.won ? '🏆' : ''} <Es t={gameInfo(r.game).es} hy={gameInfo(r.game).hy} inline={false} />
                </td>
                <td>{r.score}</td>
                <td>{Math.floor(r.time / 60)}:{String(r.time % 60).padStart(2, '0')}</td>
                <td>{new Date(r.date).toLocaleDateString('es-ES')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {gift && (
        <Modal onClose={() => setGift(null)}>
          <Celebration />
          <div className="center">
            <div className="result-trophy">{gift.item ? gift.item.emoji : '🪙'}</div>
            <h3>
              <Es t="Has conseguido" />:
            </h3>
            {gift.item ? <Es t={gift.item.es} hy={gift.item.hy} /> : <b>+{gift.coins} 🪙</b>}
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------- TOURNAMENT ----------------
export function Tournament({ onBack, onPlay }: { onBack: () => void; onPlay: () => void }) {
  const t = useApp((s) => s.tournament);
  const [trophy, setTrophy] = useState<string | null | undefined>(undefined);
  const ids = ['gayane', ...FRIENDS] as const;
  const finished = t && t.index >= t.games.length;
  return (
    <div className="panel screen">
      <Head t="Torneo de invierno" icon="🏆" onBack={onBack} />
      <p>
        <Es t="Juega cuatro juegos seguidos y consigue el máximo de puntos." />
      </p>
      {t && (
        <>
          <div className="tour-games">
            {t.games.map((g, i) => (
              <div key={i} className={`tour-game ${i < t.index ? 'done' : i === t.index ? 'now' : ''}`}>
                <span className="big-emoji">{gameInfo(g).emoji}</span>
                <Es t={gameInfo(g).es} hy={gameInfo(g).hy} inline={false} />
                {i < t.index && <span className="pill">#{t.placements[i]}</span>}
              </div>
            ))}
          </div>
          <h3>
            <Es t="Puntos del torneo" />
          </h3>
          <table className="table">
            <tbody>
              {ids
                .map((id, k) => ({ id, v: t.scores[k] }))
                .sort((a, b) => b.v - a.v)
                .map((x, i) => (
                  <tr key={x.id} className={x.id === 'gayane' ? 'me' : ''}>
                    <td>{i + 1}</td>
                    <td>
                      {CHARS[x.id].emoji} {CHARS[x.id].name}
                    </td>
                    <td>{x.v}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </>
      )}
      <div className="row">
        {(!t || !t.active) && (
          <Btn
            t="Empezar torneo"
            icon="▶"
            className="primary big"
            onClick={() => {
              startTournament();
              setTrophy(undefined);
              onPlay();
            }}
          />
        )}
        {t && t.active && !finished && <Btn t="Continuar torneo" icon="▶" className="primary big" onClick={onPlay} />}
        {t && t.active && finished && (
          <Btn
            t="Resultado del torneo"
            icon="🏆"
            className="primary big"
            onClick={() => {
              const tr = finishTournament();
              setTrophy(tr);
              sfx(tr === 'gold' ? 'win' : 'good');
              say('lucia', tr === 'gold' ? 'youWin' : 'encourage');
            }}
          />
        )}
        {t && t.active && !finished && (
          <Btn t="Abandonar torneo" onClick={() => updateTournamentInactive()} />
        )}
      </div>
      {trophy !== undefined && (
        <Modal onClose={() => setTrophy(undefined)}>
          {trophy === 'gold' && <Celebration />}
          <div className="center">
            <div className="result-trophy">{trophy === 'gold' ? '🥇' : trophy === 'silver' ? '🥈' : trophy === 'bronze' ? '🥉' : '❄️'}</div>
            <h3>
              <Es t="Resultado del torneo" />
            </h3>
            {trophy === 'gold' && <Es t="¡Eres la campeona!" />}
            {trophy === 'silver' && <Es t="Copas de plata" />}
            {trophy === 'bronze' && <Es t="Copas de bronce" />}
            {trophy === null && <Es t="¡Ánimo! Todavía puedes ganar." />}
          </div>
        </Modal>
      )}
    </div>
  );
}

function updateTournamentInactive() {
  setState((s) => ({ ...s, tournament: s.tournament ? { ...s.tournament, active: false } : null }));
}

// ---------------- CHARACTER ----------------
export function CharacterScreen({ onBack }: { onBack: () => void }) {
  const p = useProfile();
  const q = useSettings().quality;
  const [tab, setTab] = useState<'sweater' | 'hat' | 'scarf' | 'deco'>('sweater');
  const [err, setErr] = useState(false);
  const look = { sweater: SWEATER_COLORS[p.outfit.sweater], hat: p.outfit.hat, scarfColor: SCARF_COLORS[p.outfit.scarf] };
  const tabs = [
    { id: 'sweater' as const, es: 'Jersey' },
    { id: 'hat' as const, es: 'Gorro' },
    { id: 'scarf' as const, es: 'Bufanda' },
    { id: 'deco' as const, es: 'Decoración de la sala' },
  ];
  function act(item: (typeof SHOP)[number]) {
    const owned = p.owned.includes(item.id);
    if (!owned) {
      if (p.coins < item.price) {
        setErr(true);
        sfx('bad');
        return;
      }
      sfx('coin');
      updateProfile((pp) => ({ ...pp, coins: pp.coins - item.price, owned: [...pp.owned, item.id] }));
      setErr(false);
      return;
    }
    sfx('click');
    if (item.slot === 'deco') {
      updateProfile((pp) => ({ ...pp, decorations: pp.decorations.includes(item.value) ? pp.decorations.filter((d) => d !== item.value) : [...pp.decorations, item.value] }));
    } else updateProfile((pp) => ({ ...pp, outfit: { ...pp.outfit, [item.slot]: item.value } }));
  }
  return (
    <div className="panel screen wide">
      <Head t="Mi personaje" icon="💃" onBack={onBack} />
      <div className="char-wrap">
        <div className="char-preview">
          <Canvas camera={{ position: [0, 1.3, 2.6], fov: 40 }} dpr={[1, 1.5]}>
            <color attach="background" args={['#3a2d55']} />
            <ambientLight intensity={0.8} />
            <directionalLight position={[2, 3, 2]} intensity={1.2} />
            <pointLight position={[-2, 1, 1]} color="#ffb3e0" intensity={1.5} />
            <Character info={CHARS.gayane} look={look} position={[0, 0, 0]} quality={q} />
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.8, 32]} />
              <meshStandardMaterial color="#f3b6d2" />
            </mesh>
            <OrbitControls target={[0, 1, 0]} enablePan={false} enableZoom={false} />
          </Canvas>
          <p className="center">
            <Es t={CHARS.gayane.bio.es} hy={CHARS.gayane.bio.hy} />
          </p>
        </div>
        <div className="shop">
          <div className="tabs">
            {tabs.map((t) => (
              <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
                {t.es}
              </button>
            ))}
          </div>
          <div className="pill gold">🪙 {p.coins}</div>
          {err && (
            <div className="quiz-fb ko">
              <Es t="No tienes suficientes monedas." />
            </div>
          )}
          <div className="shop-grid">
            {SHOP.filter((s) => s.slot === tab).map((s) => {
              const owned = p.owned.includes(s.id);
              const wearing = s.slot === 'deco' ? p.decorations.includes(s.value) : p.outfit[s.slot] === s.value;
              return (
                <div key={s.id} className={`shop-item ${wearing ? 'on' : ''}`}>
                  <div className="shop-emoji" style={{ background: s.color }}>
                    {s.emoji}
                  </div>
                  <Es t={s.es} hy={s.hy} />
                  {owned ? (
                    s.slot === 'deco' ? (
                      <Btn t={wearing ? 'Quitar' : 'Colocar'} onClick={() => act(s)} />
                    ) : wearing ? (
                      <span className="pill">
                        <Es t="Puesto ahora" />
                      </span>
                    ) : (
                      <Btn t="Ponerse" onClick={() => act(s)} />
                    )
                  ) : (
                    <Btn t="Comprar" icon={`🪙${s.price}`} onClick={() => act(s)} />
                  )}
                </div>
              );
            })}
          </div>
          <h3>
            <Es t="Amigas y amigos del club" />
          </h3>
          <div className="friends">
            {FRIENDS.map((f) => (
              <div key={f} className="friend" onClick={() => say(f, 'greeting')}>
                <span className="pchip-av" style={{ background: CHARS[f].color }}>
                  {CHARS[f].emoji}
                </span>
                <div>
                  <b>{CHARS[f].name}</b>
                  <div className="small">
                    <Es t={CHARS[f].bio.es} hy={CHARS[f].bio.hy} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------- LEVEL ----------------
const LEVELS: { id: Level; es: string; desc: { es: string; hy: string } }[] = [
  { id: 'A1', es: 'Principiante', desc: { es: 'Presente, vocabulario básico y frases sencillas.', hy: 'Ներկա ժամանակ, հիմնական բառապաշար և պարզ նախադասություններ։' } },
  { id: 'A2', es: 'Elemental', desc: { es: 'Pretérito perfecto, indefinido e imperfecto.', hy: 'Վաղակատար, անցյալ կատարյալ և անցյալ անկատար ժամանակներ։' } },
  { id: 'B1', es: 'Intermedio', desc: { es: 'Futuro simple, condicional y contraste de pasados.', hy: 'Ապառնի, պայմանական եղանակ և անցյալ ժամանակների համեմատություն։' } },
  { id: 'B2', es: 'Intermedio alto', desc: { es: 'Gramática avanzada, expresiones y textos más largos.', hy: 'Խորացված քերականություն, դարձվածքներ և ավելի երկար տեքստեր։' } },
];

export function LevelScreen({ onBack }: { onBack: () => void }) {
  const st = useSettings();
  const p = useProfile();
  const [last, setLast] = useState<boolean | null>(null);
  return (
    <div className="panel screen">
      <Head t="Nivel de español" icon="📈" onBack={onBack} />
      <h3>
        <Es t="Elige tu nivel" />
      </h3>
      <div className="level-grid">
        {LEVELS.map((l) => (
          <div key={l.id} className={`level-card ${st.level === l.id ? 'on' : ''}`} onClick={() => (updateSettings({ level: l.id }), sfx('click'))}>
            <div className="level-id">{l.id}</div>
            <Es t={l.es} />
            <Es t={l.desc.es} hy={l.desc.hy} className="small muted" />
          </div>
        ))}
      </div>
      <p className="muted">
        <Es t="Para todos los juegos" />: <b>{st.level}</b> · <Es t="Respuestas correctas" />: {p.stats.quizCorrect}/{p.stats.quizTotal}
      </p>
      <Btn
        t="Practicar ahora"
        icon="✏️"
        className="primary"
        onClick={async () => {
          const ok = await askQuiz(st.level);
          setLast(ok);
          if (ok) updateProfile((pp) => ({ ...pp, coins: pp.coins + 5 }));
        }}
      />
      {last !== null && <div className={`quiz-fb ${last ? 'ok' : 'ko'}`}>{last ? <>+5 🪙 <Es t="¡Correcto!" /></> : <Es t="¡No te rindas!" />}</div>}
    </div>
  );
}

// ---------------- DICTIONARY ----------------
export function Dictionary({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<'words' | 'verbs' | 'syn' | 'ant'>('words');
  const [cat, setCat] = useState<CatId | 'all'>('all');
  const [q, setQ] = useState('');
  const nq = normalize(q.trim());
  const words = WORDS.filter((w) => (cat === 'all' || w.cat === cat) && (!nq || normalize(w.es).includes(nq) || w.hy.includes(q.trim())));
  return (
    <div className="panel screen wide">
      <Head t="Diccionario" icon="📖" onBack={onBack} />
      <div className="tabs">
        {[
          ['words', 'Palabras'],
          ['verbs', 'Verbos'],
          ['syn', 'Sinónimos'],
          ['ant', 'Antónimos'],
        ].map(([id, es]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id as typeof tab)}>
            {es}
          </button>
        ))}
      </div>
      {tab === 'words' && (
        <>
          <input className="search" placeholder="🔍 Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips">
            <button className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>
              Todas
            </button>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>
                {c.emoji} {c.es}
              </button>
            ))}
          </div>
          <div className="dict-grid">
            {words.map((w) => (
              <div key={w.es + w.cat} className="dict-item">
                <span className="dict-emoji">{w.emoji}</span>
                <div>
                  <Es t={w.es} hy={w.hy} inline={false} className="dict-es" />
                  <div className="dict-hy">{w.hy}</div>
                </div>
                <button className="mini" onClick={() => speak(w.es, { force: true })} aria-label="Escuchar">
                  🔊
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      {tab === 'verbs' && (
        <div className="verb-table">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <Es t="Verbos" />
                </th>
                {TENSES.map((t) => (
                  <th key={t.es}>
                    <Es t={t.es} hy={t.hy} inline={false} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VERBS.map((v) => (
                <tr key={v.inf}>
                  <td>
                    <Es t={v.inf} hy={v.hy} inline={false} /> <button className="mini" onClick={() => speak(v.inf, { force: true })}>🔊</button>
                    <div className="dict-hy">{v.hy}</div>
                  </td>
                  {v.forms.map((f, i) => (
                    <td key={i}>
                      <Es t={f} hy={v.hyForms[i]} inline={false} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(tab === 'syn' || tab === 'ant') && (
        <div className="dict-grid">
          {(tab === 'syn' ? SYNONYMS : ANTONYMS).map((p) => (
            <div key={p.a + p.b} className="dict-item">
              <div>
                <Es t={p.a} hy={p.aHy} inline={false} className="dict-es" /> {tab === 'syn' ? '=' : '↔'} <Es t={p.b} hy={p.bHy} inline={false} className="dict-es" />
                <div className="dict-hy">
                  {p.aHy} {tab === 'syn' ? '=' : '↔'} {p.bHy}
                </div>
              </div>
              <button className="mini" onClick={() => speak(`${p.a}, ${p.b}`, { force: true })}>
                🔊
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- RULES ----------------
export function RulesScreen({ onBack }: { onBack: () => void }) {
  const [g, setG] = useState<GameId | null>(null);
  return (
    <div className="panel screen">
      <Head t="Reglas del juego" icon="📜" onBack={onBack} />
      <div className="menu-list">
        {GAMES.map((x) => (
          <MenuItem key={x.id} t={x.es} hy={x.hy} icon={x.emoji} onClick={() => setG(x.id)} />
        ))}
      </div>
      {g && <RulesModal game={g} onClose={() => setG(null)} />}
    </div>
  );
}

// ---------------- SETTINGS ----------------
export function Settings({ onBack }: { onBack: () => void }) {
  const st = useSettings();
  const [confirm, setConfirm] = useState(false);
  const Toggle = ({ t, k }: { t: string; k: 'music' | 'sound' | 'voices' | 'showTranslations' }) => (
    <MenuItem
      t={t}
      icon={st[k] ? '✅' : '⬜'}
      state={st[k]}
      onClick={() => {
        updateSettings({ [k]: !st[k] });
        if (k === 'music') syncMusic();
        if (k === 'showTranslations') closeTranslation();
      }}
    />
  );
  return (
    <div className="panel screen">
      <Head t="Configuración" icon="⚙️" onBack={onBack} />
      <div className="menu-list">
        <Toggle t="Música" k="music" />
        <Toggle t="Sonido" k="sound" />
        <Toggle t="Voces" k="voices" />
        <Toggle t="Mostrar traducción" k="showTranslations" />
      </div>
      <h3>
        <Es t="Calidad gráfica" />
      </h3>
      <div className="row">
        {(['low', 'medium', 'high'] as const).map((q, i) => (
          <button key={q} className={`num wide ${st.quality === q ? 'on' : ''}`} onClick={() => updateSettings({ quality: q })}>
            {['Baja', 'Media', 'Alta'][i]}
          </button>
        ))}
        <Es t={['Baja', 'Media', 'Alta'][['low', 'medium', 'high'].indexOf(st.quality)]} className="muted" />
      </div>
      <h3>
        <Es t="Volumen de la música" />
      </h3>
      <input
        type="range"
        min={0}
        max={0.8}
        step={0.05}
        value={st.musicVolume}
        onChange={(e) => {
          updateSettings({ musicVolume: +e.target.value });
          syncMusic();
        }}
      />
      <h3>
        <Es t="Velocidad de la voz" />
      </h3>
      <input type="range" min={0.6} max={1.3} step={0.05} value={st.voiceRate} onChange={(e) => updateSettings({ voiceRate: +e.target.value })} />
      <div className="row">
        <Btn t="Probar la voz" icon="🔊" onClick={() => speak('¡Hola, Gayane! ¡Bienvenida al club!', { force: true, char: 'lucia' })} />
      </div>
      {!speechAvailable() && (
        <p className="quiz-fb ko">
          <Es t="Tu navegador no tiene voces en español." />
        </p>
      )}
      <h3>
        <Es t="Borrar todo el progreso" />
      </h3>
      {!confirm ? (
        <Btn t="Borrar todo el progreso" icon="🗑️" onClick={() => setConfirm(true)} />
      ) : (
        <div className="quiz-fb ko">
          <Es t="¿Seguro? Se perderán las monedas, los logros y los resultados." />
          <div className="row">
            <Btn
              t="Sí"
              onClick={() => {
                resetProgress();
                setConfirm(false);
              }}
            />
            <Btn t="Cancelar" onClick={() => setConfirm(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
