import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Btn, Es } from '../core/i18n';
import { CHARS } from '../data/characters';
import type { Player } from '../core/types';

export function Modal({ children, onClose, wide }: { children: ReactNode; onClose?: () => void; wide?: boolean }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        {onClose && (
          <button className="modal-x" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

/** "Pass the device" screen for hot-seat games with hidden hands. */
export function PassDevice({ player, onReady }: { player: Player; onReady: () => void }) {
  return (
    <div className="modal-back solid">
      <div className="modal center">
        <div className="big-emoji">🔄</div>
        <h2>
          <Es t="Pasa el dispositivo a" /> <span style={{ color: player.color }}>{player.name}</span>
        </h2>
        <Btn t="Estoy lista" onClick={onReady} className="primary" />
      </div>
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

export function DieFace({ v, size = 44, color = '#fff' }: { v: number; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" className="die-face">
      <rect x="1" y="1" width="28" height="28" rx="6" fill={color} stroke="#b9a6d6" />
      {(PIPS[v] ?? []).map(([r, c], i) => (
        <circle key={i} cx={7 + c * 8} cy={7 + r * 8} r="2.6" fill="#4b3a6b" />
      ))}
    </svg>
  );
}

/** Animated dice (CSS 3D tumble). */
export function Dice({ values, rolling }: { values: number[]; rolling: boolean }) {
  const [shown, setShown] = useState(values);
  useEffect(() => {
    if (!rolling) {
      setShown(values);
      return;
    }
    const id = setInterval(() => setShown(values.map(() => 1 + Math.floor(Math.random() * 6))), 70);
    return () => clearInterval(id);
  }, [rolling, values]);
  return (
    <div className="dice-row">
      {shown.map((v, i) => (
        <div key={i} className={`die ${rolling ? 'rolling' : ''}`}>
          <DieFace v={v} />
        </div>
      ))}
    </div>
  );
}

export function PlayerChip({ p, active, children }: { p: Player; active?: boolean; children?: ReactNode }) {
  const c = p.charId ? CHARS[p.charId] : null;
  return (
    <div className={`pchip ${active ? 'active' : ''}`} style={{ borderColor: p.color }}>
      <span className="pchip-av" style={{ background: p.color }}>
        {c?.emoji ?? p.name[0]}
      </span>
      <span className="pchip-name">{p.name}</span>
      {children}
    </div>
  );
}

/** Confetti + snowflakes celebration */
export function Celebration() {
  const bits = useMemo(
    () =>
      [...Array(70)].map((_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 1.5,
        dur: 2.5 + Math.random() * 2,
        snow: i % 3 === 0,
        color: ['#f3b6d2', '#c9b2ef', '#ffffff', '#ffd54a', '#9fd8e6'][i % 5],
        rot: Math.random() * 360,
        size: 6 + Math.random() * 8,
      })),
    [],
  );
  return (
    <div className="celebrate" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className={b.snow ? 'snowbit' : 'confetti'}
          style={{
            left: `${b.left}%`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            background: b.snow ? undefined : b.color,
            width: b.snow ? undefined : b.size,
            height: b.snow ? undefined : b.size * 0.5,
            fontSize: b.snow ? b.size * 1.8 : undefined,
            transform: `rotate(${b.rot}deg)`,
          }}
        >
          {b.snow ? '❄' : ''}
        </span>
      ))}
    </div>
  );
}

/** Ranks players by score (desc), returns place of the given id (1-based). */
export function placeOf(scores: Record<string, number>, id: string) {
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const mine = scores[id];
  return sorted.findIndex(([, v]) => v === mine) + 1;
}
