import { getState } from './store';

/**
 * Procedural winter music + sound effects built with the Web Audio API,
 * so the game needs no audio files or paid services.
 */
let ctx: AudioContext | null = null;
let musicGain: GainNode | null = null;
let sfxGain: GainNode | null = null;
let delay: DelayNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nextTime = 0;
let step = 0;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.5;
    delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    delay.connect(lp);
    lp.connect(fb);
    fb.connect(delay);
    lp.connect(musicGain);
    musicGain.connect(ctx.destination);
    sfxGain.connect(ctx.destination);
  }
  return ctx;
}

/** Must be called from a user gesture (browser autoplay policy). */
export function unlockAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume();
  syncMusic();
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// D major – B minor – G major – A major, gentle and wintery
const CHORDS = [
  [50, 57, 62, 66],
  [47, 54, 59, 62],
  [43, 50, 55, 59],
  [45, 52, 57, 61],
  [50, 57, 62, 66],
  [47, 54, 59, 62],
  [43, 50, 55, 62],
  [45, 52, 57, 64],
];
const PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81];

function pad(freq: number, t: number, dur: number) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.035, t + 1.2);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(musicGain!);
  o.start(t);
  o.stop(t + dur + 0.1);
}

function bell(freq: number, t: number, vol = 0.08) {
  const c = ctx!;
  const o = c.createOscillator();
  const o2 = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o2.type = 'sine';
  o.frequency.value = freq;
  o2.frequency.value = freq * 3.01;
  const g2 = c.createGain();
  g2.gain.value = 0.18;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  o.connect(g);
  o2.connect(g2);
  g2.connect(g);
  g.connect(musicGain!);
  g.connect(delay!);
  o.start(t);
  o2.start(t);
  o.stop(t + 2);
  o2.stop(t + 2);
}

const BEAT = 0.42;

function schedule() {
  const c = ctx!;
  while (nextTime < c.currentTime + 0.6) {
    const bar = Math.floor(step / 8) % CHORDS.length;
    const inBar = step % 8;
    const chord = CHORDS[bar];
    if (inBar === 0) chord.forEach((m) => pad(mtof(m), nextTime, BEAT * 8.4));
    // music-box melody: arpeggio with gentle randomness
    if (inBar % 2 === 0 || Math.random() < 0.3) {
      const pool = PENTA.filter((p) => chord.some((cm) => (p - cm) % 12 === 0) || Math.random() < 0.25);
      const note = pool[Math.floor(Math.random() * pool.length)] ?? 74;
      bell(mtof(note + 12), nextTime, inBar === 0 ? 0.07 : 0.045);
    }
    nextTime += BEAT;
    step++;
  }
}

export function syncMusic() {
  const c = ac();
  if (!c || !musicGain) return;
  const st = getState().settings;
  const on = st.music && c.state === 'running';
  musicGain.gain.cancelScheduledValues(c.currentTime);
  musicGain.gain.linearRampToValueAtTime(on ? st.musicVolume : 0, c.currentTime + 0.8);
  if (on && !timer) {
    nextTime = c.currentTime + 0.1;
    timer = setInterval(schedule, 200);
  } else if (!on && timer) {
    setTimeout(() => {
      if (!getState().settings.music && timer) {
        clearInterval(timer);
        timer = null;
      }
    }, 900);
  }
}

type Sfx = 'click' | 'card' | 'dice' | 'win' | 'lose' | 'pop' | 'good' | 'bad' | 'flip' | 'coin' | 'crash' | 'whoosh';

function tone(freq: number, t: number, dur: number, type: OscillatorType, vol: number, slide?: number) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(sfxGain!);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(t: number, dur: number, vol: number, freq = 1200) {
  const c = ctx!;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  s.connect(f);
  f.connect(g);
  g.connect(sfxGain!);
  s.start(t);
}

export function sfx(name: Sfx) {
  if (!getState().settings.sound) return;
  const c = ac();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime;
  switch (name) {
    case 'click':
      tone(880, t, 0.06, 'sine', 0.12);
      break;
    case 'pop':
      tone(600, t, 0.08, 'sine', 0.15, 1200);
      break;
    case 'card':
      noise(t, 0.09, 0.5, 2500);
      break;
    case 'flip':
      noise(t, 0.12, 0.35, 1800);
      tone(500, t, 0.1, 'sine', 0.05, 900);
      break;
    case 'dice':
      for (let i = 0; i < 6; i++) noise(t + i * 0.06, 0.05, 0.4, 900 + Math.random() * 800);
      break;
    case 'coin':
      tone(988, t, 0.1, 'square', 0.05);
      tone(1319, t + 0.08, 0.3, 'square', 0.05);
      break;
    case 'good':
      tone(660, t, 0.15, 'sine', 0.15);
      tone(990, t + 0.1, 0.25, 'sine', 0.15);
      break;
    case 'bad':
      tone(300, t, 0.25, 'triangle', 0.15, 180);
      break;
    case 'whoosh':
      noise(t, 0.3, 0.3, 700);
      break;
    case 'crash':
      for (let i = 0; i < 14; i++) noise(t + i * 0.04 + Math.random() * 0.03, 0.12, 0.6, 300 + Math.random() * 900);
      break;
    case 'win':
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.5, 'triangle', 0.12));
      break;
    case 'lose':
      [392, 349, 311].forEach((f, i) => tone(f, t + i * 0.18, 0.4, 'triangle', 0.1));
      break;
  }
}
