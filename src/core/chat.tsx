import { useEffect, useState } from 'react';
import { CHAT, type ChatCat } from '../data/phrases';
import { CHARS } from '../data/characters';
import { speak } from './speech';
import { Es } from './i18n';
import { shuffle } from './util';
import type { CharId, Phrase } from './types';

interface Bubble {
  id: number;
  char: CharId;
  p: Phrase;
}

let bubbles: Bubble[] = [];
let idc = 0;
const ls = new Set<(b: Bubble[]) => void>();
const emit = () => ls.forEach((l) => l(bubbles));

// "bag" randomisation so phrases don't repeat constantly
const bags = new Map<ChatCat, Phrase[]>();
let lastPhrase = '';
function draw(cat: ChatCat): Phrase {
  let bag = bags.get(cat);
  if (!bag || bag.length === 0) {
    bag = shuffle(CHAT[cat]);
    if (bag.length > 1 && bag[bag.length - 1].es === lastPhrase) bag.unshift(bag.pop()!);
    bags.set(cat, bag);
  }
  const p = bag.pop()!;
  lastPhrase = p.es;
  return p;
}

let lastSayAt = 0;

/**
 * A character says something (bubble + optional voice).
 * `opts.chance` lets callers make chatter occasional rather than constant.
 */
export function say(char: CharId, what: ChatCat | Phrase, opts: { chance?: number; silent?: boolean; replaceName?: string } = {}) {
  if (opts.chance !== undefined && Math.random() > opts.chance) return;
  let p = typeof what === 'string' ? draw(what) : what;
  if (opts.replaceName && p.es.includes('Gayane')) {
    p = { es: p.es.replace(/Gayane/g, opts.replaceName), hy: p.hy.replace(/Գայանե/g, opts.replaceName) };
  }
  const b: Bubble = { id: idc++, char, p };
  bubbles = [...bubbles.slice(-2), b];
  emit();
  const now = Date.now();
  if (!opts.silent && now - lastSayAt > 700) speak(p.es, { char });
  lastSayAt = now;
  setTimeout(() => {
    bubbles = bubbles.filter((x) => x.id !== b.id);
    emit();
  }, 5200);
}

/** Subscribe to the id of the character currently speaking (for 3D animation). */
export function onSpeaker(fn: (c: CharId | null) => void) {
  const l = (b: Bubble[]) => fn(b.length ? b[b.length - 1].char : null);
  ls.add(l);
  return () => {
    ls.delete(l);
  };
}

export function clearChat() {
  bubbles = [];
  emit();
}

export function ChatBubbles() {
  const [list, setList] = useState<Bubble[]>(bubbles);
  useEffect(() => {
    ls.add(setList);
    return () => {
      ls.delete(setList);
    };
  }, []);
  return (
    <div className="chat-stack" aria-live="polite">
      {list.map((b) => {
        const c = CHARS[b.char];
        return (
          <div key={b.id} className="chat-bubble" style={{ borderColor: c.color }}>
            <span className="chat-avatar" style={{ background: c.color }}>
              {c.emoji}
            </span>
            <div>
              <div className="chat-name" style={{ color: c.color }}>
                {c.name}
              </div>
              <Es t={b.p.es} hy={b.p.hy} char={b.char} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
