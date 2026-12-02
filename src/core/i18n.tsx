import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { UI } from '../data/ui';
import { WORDS, VERBS, SYNONYMS, ANTONYMS, CATEGORIES, TENSES } from '../data/vocab';
import { CHAT } from '../data/phrases';
import { GAMES, JENGA_QUESTIONS, VERDADES, RETOS } from '../data/content';
import { SHOP, MEDALS, PLAYER_TITLES } from '../data/rewards';
import { QUIZ, TOPICS } from '../data/quiz';
import { useSettings } from './store';
import { speak } from './speech';
import { sfx } from './audio';
import type { CharId, Phrase } from './types';

const DICT = new Map<string, string>();

function add(es: string, hy: string) {
  if (!DICT.has(es)) DICT.set(es, hy);
}

Object.entries(UI).forEach(([k, v]) => add(k, v));
WORDS.forEach((w) => add(w.es, w.hy));
CATEGORIES.forEach((c) => add(c.es, c.hy));
TENSES.forEach((t) => add(t.es, t.hy));
VERBS.forEach((v) => {
  add(v.inf, v.hy);
  v.forms.forEach((f, i) => add(f, v.hyForms[i]));
});
[...SYNONYMS, ...ANTONYMS].forEach((p) => {
  add(p.a, p.aHy);
  add(p.b, p.bHy);
});
Object.values(CHAT).forEach((arr) => arr.forEach((p) => add(p.es, p.hy)));
GAMES.forEach((g) => {
  add(g.es, g.hy);
  [g.desc, g.skills, ...g.rules].forEach((p) => add(p.es, p.hy));
});
[...JENGA_QUESTIONS, ...VERDADES, ...RETOS, ...PLAYER_TITLES].forEach((p) => add(p.es, p.hy));
SHOP.forEach((s) => add(s.es, s.hy));
MEDALS.forEach((m) => {
  add(m.name.es, m.name.hy);
  add(m.desc.es, m.desc.hy);
});
QUIZ.forEach((q) => add(q.q, q.hy));
Object.entries(TOPICS).forEach(([k, v]) => add(k, v));

export function registerPhrases(list: Phrase[]) {
  list.forEach((p) => add(p.es, p.hy));
}

export function hyOf(es: string): string | undefined {
  return DICT.get(es) ?? DICT.get(es.trim()) ?? DICT.get(es.toLowerCase());
}

// ---------- translation popup layer -------------
interface PopupState {
  es: string;
  hy: string;
  x: number;
  y: number;
  key: string;
  char?: CharId;
}
let popup: PopupState | null = null;
const popupListeners = new Set<(p: PopupState | null) => void>();
function setPopup(p: PopupState | null) {
  popup = p;
  popupListeners.forEach((l) => l(p));
}
export function closeTranslation() {
  setPopup(null);
}

let keyCounter = 0;

export function TranslationLayer() {
  const [p, setP] = useState<PopupState | null>(popup);
  useEffect(() => {
    popupListeners.add(setP);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPopup(null);
    window.addEventListener('keydown', onKey);
    return () => {
      popupListeners.delete(setP);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  if (!p) return null;
  const w = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(p.x - w / 2, window.innerWidth - w - 12));
  const below = p.y < window.innerHeight * 0.55;
  const style: CSSProperties = below ? { left, top: p.y + 14, width: w } : { left, bottom: window.innerHeight - p.y + 14, width: w };
  return (
    <div className="tr-popup" style={style} role="dialog" onPointerDown={(e) => e.stopPropagation()}>
      <div className="tr-es">{p.es}</div>
      <div className="tr-hy">{p.hy}</div>
      <div className="tr-actions">
        <button className="mini" onClick={() => speak(p.es, { force: true, char: p.char })} aria-label="Escuchar">
          🔊 <span>Escuchar</span>
        </button>
        <button className="mini ghost" onClick={() => setPopup(null)} aria-label="Cerrar">
          ✕
        </button>
      </div>
    </div>
  );
}

function openAt(es: string, hy: string, target: HTMLElement, key: string, char?: CharId) {
  if (popup && popup.key === key) {
    setPopup(null);
    return;
  }
  const r = target.getBoundingClientRect();
  sfx('pop');
  setPopup({ es, hy, x: r.left + r.width / 2, y: below(r), key, char });
}
/** Open the translation popup programmatically next to an element. */
export function popTranslation(es: string, hy: string, target: HTMLElement) {
  openAt(es, hy, target, `pop:${es}`);
}

function below(r: DOMRect) {
  return r.top < window.innerHeight * 0.55 ? r.bottom : r.top;
}

/**
 * A Spanish text. Tap → Armenian translation popup (tap again → close).
 * When "Mostrar traducción" is on, the Armenian line is shown inline.
 */
export function Es({
  t,
  hy,
  className,
  style,
  char,
  inline = true,
  children,
}: {
  t: string;
  hy?: string;
  className?: string;
  style?: CSSProperties;
  char?: CharId;
  inline?: boolean;
  children?: ReactNode;
}) {
  const show = useSettings().showTranslations;
  const [key] = useState(() => `es${keyCounter++}`);
  const tr = hy ?? hyOf(t);
  if (!tr && import.meta.env.DEV) console.warn('[i18n] missing Armenian translation:', t);
  return (
    <span
      className={`es ${className ?? ''}`}
      style={style}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (tr) openAt(t, tr, e.currentTarget, key, char);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && tr) openAt(t, tr, e.currentTarget, key, char);
      }}
    >
      {children ?? t}
      {show && tr && inline && <span className="hy-inline">{tr}</span>}
    </span>
  );
}

/** Phrase helper */
export function P({ p, className, char }: { p: Phrase; className?: string; char?: CharId }) {
  return <Es t={p.es} hy={p.hy} className={className} char={char} />;
}

/**
 * Button with a Spanish label. Pressing the button performs the action;
 * the small "Հ" badge opens the translation without triggering the action.
 */
export function Btn({
  t,
  hy,
  onClick,
  className,
  disabled,
  icon,
  title,
}: {
  t: string;
  hy?: string;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  icon?: ReactNode;
  title?: string;
}) {
  const show = useSettings().showTranslations;
  const [key] = useState(() => `b${keyCounter++}`);
  const tr = hy ?? hyOf(t);
  if (!tr && import.meta.env.DEV) console.warn('[i18n] missing Armenian translation:', t);
  return (
    <span className={`btn-wrap ${className ?? ''}`}>
      <button
        className="btn"
        disabled={disabled}
        title={title}
        onClick={() => {
          sfx('click');
          onClick?.();
        }}
      >
        {icon && <span className="btn-icon">{icon}</span>}
        <span className="btn-label">
          {t}
          {show && tr && <span className="hy-inline">{tr}</span>}
        </span>
      </button>
      {tr && (
        <span
          className="tr-badge"
          role="button"
          tabIndex={0}
          aria-label="Traducción"
          onClick={(e) => {
            e.stopPropagation();
            openAt(t, tr, e.currentTarget, key);
          }}
        >
          Հ
        </span>
      )}
    </span>
  );
}
