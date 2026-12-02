import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Physics, RigidBody, CuboidCollider, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { GameProps, Phrase } from '../core/types';
import { Btn, Es } from '../core/i18n';
import { say } from '../core/chat';
import { sfx } from '../core/audio';
import { speak } from '../core/speech';
import { pick, shuffle } from '../core/util';
import { useSettings } from '../core/store';
import { JENGA_QUESTIONS } from '../data/content';
import { PlayerChip } from '../ui/common';
import { hyName } from '../core/names';

const L = 1.5;
const W = 0.5;
const H = 0.3;

interface Block {
  id: number;
  level: number;
  slot: number;
  q: Phrase;
  color: string;
}

function slotTransform(level: number, slot: number): { pos: [number, number, number]; rotY: number } {
  const y = H / 2 + level * H + 0.001 * level;
  const off = (slot - 1) * (W + 0.004);
  return level % 2 === 0 ? { pos: [0, y, off], rotY: 0 } : { pos: [off, y, 0], rotY: Math.PI / 2 };
}

const WOODS = ['#e9c9a6', '#e3bf98', '#efd3b4', '#dcb58c', '#f1dac0'];

type Phase = 'choose' | 'aim' | 'pull' | 'settle' | 'question' | 'fallen' | 'ai';

export default function Jenga({ players, quick, onFinish }: GameProps) {
  const levels = quick ? 10 : 14;
  const quality = useSettings().quality;
  const initial = useMemo(() => {
    const qs = shuffle(JENGA_QUESTIONS);
    const arr: Block[] = [];
    let id = 0;
    for (let l = 0; l < levels; l++) for (let s = 0; s < 3; s++) arr.push({ id: id++, level: l, slot: s, q: qs[id % qs.length], color: pick(WOODS) });
    return arr;
  }, [levels]);
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<Phase>('choose');
  const [selected, setSelected] = useState<number | null>(null);
  const [pulls, setPulls] = useState<number[]>(players.map(() => 0));
  const [question, setQuestion] = useState<Phrase | null>(null);
  const [answer, setAnswer] = useState('');
  const [msg, setMsg] = useState<Phrase | null>(null);
  const bodies = useRef(new Map<number, RapierRigidBody>());
  const pullState = useRef<{ id: number; t: number; dir: THREE.Vector3; start: THREE.Vector3; quality: number } | null>(null);
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const [needle, setNeedle] = useState(0);
  const needleRef = useRef(0);
  const cur = players[turn];
  const friend = (ex?: number) => players.find((p, i) => p.kind === 'ai' && i !== ex)?.charId ?? 'lucia';

  const levelCounts = () => {
    const c: number[] = [];
    blocksRef.current.forEach((b) => (c[b.level] = (c[b.level] ?? 0) + 1));
    return c;
  };
  const topLevel = () => Math.max(...blocksRef.current.map((b) => b.level));
  /** The highest complete level and anything above it is off-limits. */
  const allowed = (b: Block) => {
    const c = levelCounts();
    const top = topLevel();
    const highestComplete = c[top] === 3 ? top : top - 1;
    return b.level < highestComplete;
  };

  // pulse meter animation
  useEffect(() => {
    if (phase !== 'aim') return;
    let raf = 0;
    const t0 = performance.now();
    const speed = 1.3 + topLevel() * 0.02;
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      const v = 0.5 + 0.5 * Math.sin(t * Math.PI * speed);
      needleRef.current = v;
      setNeedle(v);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function select(id: number) {
    if (phase !== 'choose' || cur.kind !== 'human') return;
    const b = blocks.find((x) => x.id === id);
    if (!b) return;
    if (!allowed(b)) {
      sfx('bad');
      setMsg({ es: 'No puedes sacar bloques de los pisos de arriba.', hy: 'Չես կարող բլոկներ հանել վերին հարկերից։' });
      return;
    }
    sfx('click');
    setSelected(id);
    setPhase('aim');
  }

  function startPull(id: number, q: number) {
    const body = bodies.current.get(id);
    const b = blocksRef.current.find((x) => x.id === id);
    if (!body || !b) return;
    const p = body.translation();
    const dir = b.level % 2 === 0 ? new THREE.Vector3(Math.random() < 0.5 ? 1 : -1, 0, 0) : new THREE.Vector3(0, 0, Math.random() < 0.5 ? 1 : -1);
    body.setBodyType(2 as never, true); // kinematic position based
    // a careful pull: the moving block barely drags its neighbours
    for (let i = 0; i < body.numColliders(); i++) body.collider(i).setFriction(0.04);
    pullState.current = { id, t: 0, dir, start: new THREE.Vector3(p.x, p.y, p.z), quality: q };
    sfx('whoosh');
    setPhase('pull');
    // shaky hand: nudge the tower
    if (q < 0.62) {
      const force = (0.62 - q) * 2.4;
      blocksRef.current
        .filter((x) => x.level > b.level && x.id !== id)
        .forEach((x) => {
          const bb = bodies.current.get(x.id);
          bb?.applyImpulse({ x: (Math.random() - 0.5) * force * 0.25, y: 0, z: (Math.random() - 0.5) * force * 0.25 }, true);
          bb?.applyTorqueImpulse({ x: (Math.random() - 0.5) * force * 0.05, y: 0, z: (Math.random() - 0.5) * force * 0.05 }, true);
        });
      if (q < 0.35) setMsg({ es: '¡Cuidado! ¡La torre se mueve!', hy: 'Զգույշ։ Աշտարակը շարժվում է։' });
    }
  }

  function pressNow() {
    if (phase !== 'aim' || selected === null) return;
    const q = 1 - Math.abs(needleRef.current - 0.5) * 2;
    startPull(selected, q);
  }

  // after the pull: place the block on top
  function placeOnTop(id: number) {
    const c = levelCounts();
    const top = topLevel();
    const b = blocksRef.current.find((x) => x.id === id)!;
    let level = top;
    let slot = [0, 1, 2].find((s) => !blocksRef.current.some((x) => x.level === top && x.slot === s && x.id !== id));
    if (c[top] >= 3 || slot === undefined) {
      level = top + 1;
      slot = 1;
    }
    const tr = slotTransform(level, slot);
    const body = bodies.current.get(id)!;
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, tr.rotY, 0));
    body.setNextKinematicTranslation({ x: tr.pos[0], y: tr.pos[1] + 0.08, z: tr.pos[2] });
    body.setNextKinematicRotation(quat);
    setTimeout(() => {
      body.setBodyType(0 as never, true);
      for (let i = 0; i < body.numColliders(); i++) body.collider(i).setFriction(0.75);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }, 80);
    setBlocks((bs) => bs.map((x) => (x.id === id ? { ...x, level, slot } : x)));
    setPhase('settle');
    setTimeout(() => {
      if (phaseRef.current === 'fallen') return;
      const pi = turnRef.current;
      setPulls((p) => p.map((v, i) => (i === pi ? v + 1 : v)));
      sfx('good');
      if (players[pi].kind === 'human') {
        setQuestion(b.q);
        setAnswer('');
        speak(b.q.es, { char: friend() });
        setPhase('question');
      } else {
        if (Math.random() < 0.5) say(players[pi].charId!, { es: `Gayane, ${b.q.es.charAt(0).toLowerCase()}${b.q.es.slice(1)}`, hy: `Գայանե, ${b.q.hy}` });
        else say(players[pi].charId!, 'goodMove', { chance: 0.3 });
        nextTurn();
      }
    }, 1700);
  }

  function nextTurn() {
    setSelected(null);
    setMsg(null);
    const total = players.length;
    if (quick && pulls.reduce((a, b) => a + b, 0) + 1 >= 6 * Math.max(1, total)) return endGame(null);
    setTurn((t) => (t + 1) % total);
    setPhase('choose');
  }

  function endGame(loser: number | null) {
    const g = players.findIndex((p) => p.id === 'gayane');
    const scores: Record<string, number> = {};
    players.forEach((p, i) => (scores[p.id] = i === loser ? 0 : pulls[i] * 10 + 10));
    const ranking = [...players.keys()].sort((a, b) => scores[players[b].id] - scores[players[a].id]);
    const won = players.length === 1 ? pulls[0] >= 6 : loser === null ? ranking[0] === g : loser !== g && (players.length === 2 || ranking[0] === g);
    const winner = players.length === 1 ? (won ? g : null) : ranking[0];
    sfx(won ? 'win' : 'lose');
    say(friend(loser ?? undefined), won ? 'youWin' : 'badLuck');
    setTimeout(
      () =>
        onFinish({
          winnerId: winner === null ? null : players[winner].id,
          scores,
          gayaneScore: scores.gayane ?? 0,
          gayaneWon: won,
          gayanePlace: ranking.indexOf(g) + 1,
        }),
      2500,
    );
  }

  function onCollapse() {
    if (phaseRef.current === 'fallen') return;
    setPhase('fallen');
    sfx('crash');
    const pi = turnRef.current;
    const p = players[pi];
    setMsg({ es: `¡La torre se ha caído! Pierde ${p.name}.`, hy: `Աշտարակը փլվեց։ Պարտվում է ${hyName(p)}։` });
    if (p.kind === 'ai') say(p.charId!, 'badLuck');
    else say(friend(), 'surprise');
    endGame(pi);
  }

  // AI turn
  useEffect(() => {
    if (cur.kind !== 'ai' || phase !== 'choose') return;
    const t = setTimeout(() => {
      setPhase('ai');
      const c = levelCounts();
      const options = blocksRef.current.filter((b) => allowed(b));
      // prefer side blocks on full levels (stable choices)
      const safe = options.filter((b) => c[b.level] === 3 && b.slot !== 1);
      const middle = options.filter((b) => c[b.level] === 3 && b.slot === 1);
      const pool = safe.length ? safe : middle.length ? middle : options;
      const choice = pick(pool);
      if (!choice) return endGame(null);
      say(cur.charId!, 'thinking', { chance: 0.35 });
      setSelected(choice.id);
      setTimeout(() => startPull(choice.id, 0.55 + Math.random() * 0.45), 900);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, phase]);

  useEffect(() => {
    if (cur.kind === 'human' && phase === 'choose') say(friend(), 'yourTurn', { chance: 0.3, replaceName: cur.name });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  const inGreen = needle > 0.38 && needle < 0.62;

  return (
    <div className="jenga">
      <div className="jenga-top">
        {players.map((p, i) => (
          <PlayerChip key={p.id} p={p} active={i === turn}>
            <span className="pill">{pulls[i]}</span>
          </PlayerChip>
        ))}
      </div>
      <div className="jenga-canvas">
        <Canvas shadows={quality !== 'low'} dpr={quality === 'high' ? [1, 2] : [1, 1.25]} camera={{ position: [4.5, 4.5, 5.5], fov: 45 }}>
          <color attach="background" args={['#2f2547']} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 8, 5]} intensity={1.2} castShadow={quality !== 'low'} shadow-mapSize={[1024, 1024]} />
          <pointLight position={[-3, 3, -2]} color="#ffb3e0" intensity={1.5} />
          <Suspense fallback={null}>
            <Physics gravity={[0, -9.81, 0]} timeStep={1 / 90}>
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[6, 0.1, 6]} position={[0, -0.1, 0]} friction={1} />
                <mesh position={[0, -0.1, 0]} receiveShadow>
                  <cylinderGeometry args={[4, 4, 0.2, 48]} />
                  <meshStandardMaterial color="#f1e6ef" />
                </mesh>
              </RigidBody>
              {initial.map((b0) => {
                const tr = slotTransform(b0.level, b0.slot);
                const b = blocks.find((x) => x.id === b0.id)!;
                const isSel = selected === b.id;
                const can = phase === 'choose' && cur.kind === 'human' && allowed(b);
                return (
                  <RigidBody
                    key={b0.id}
                    ref={(r) => {
                      if (r) bodies.current.set(b0.id, r);
                    }}
                    position={tr.pos}
                    rotation={[0, tr.rotY, 0]}
                    colliders="cuboid"
                    friction={0.75}
                    restitution={0}
                    linearDamping={0.25}
                    angularDamping={0.4}
                  >
                    <mesh
                      castShadow
                      receiveShadow
                      onClick={(e) => {
                        e.stopPropagation();
                        select(b.id);
                      }}
                    >
                      <boxGeometry args={[L - 0.01, H - 0.008, W - 0.006]} />
                      <meshStandardMaterial color={isSel ? '#f7a8cc' : b.color} emissive={can ? '#3a2a10' : '#000000'} emissiveIntensity={0.15} roughness={0.8} />
                    </mesh>
                  </RigidBody>
                );
              })}
              <PullDriver pullState={pullState} bodies={bodies} onDone={placeOnTop} />
              <CollapseWatch blocks={blocks} bodies={bodies} pulling={pullState} active={phase !== 'fallen' && phase !== 'pull'} onCollapse={onCollapse} />
            </Physics>
          </Suspense>
          <OrbitControls target={[0, levels * H * 0.45, 0]} enablePan={false} minDistance={3} maxDistance={12} maxPolarAngle={1.45} />
        </Canvas>
      </div>
      <div className="jenga-ui">
        {msg && (
          <div className="hint">
            <Es t={msg.es} hy={msg.hy} />
          </div>
        )}
        {phase === 'choose' && cur.kind === 'human' && (
          <div className="hint">
            <Es t="Toca un bloque para sacarlo" /> — <b style={{ color: cur.color }}>{cur.name}</b>
          </div>
        )}
        {(phase === 'ai' || (cur.kind === 'ai' && phase === 'pull')) && (
          <div className="hint">
            {cur.name}: <Es t="Piensa…" />
          </div>
        )}
        {phase === 'aim' && (
          <div className="pulse">
            <Es t="Pulso" />
            <div className="pulse-bar">
              <div className="pulse-green" />
              <div className="pulse-needle" style={{ left: `${needle * 100}%` }} />
            </div>
            <Btn t="¡Ahora!" className={`primary ${inGreen ? 'glow' : ''}`} onClick={pressNow} />
          </div>
        )}
      </div>
      {phase === 'question' && question && (
        <div className="modal-back">
          <div className="modal">
            <h3>🧱 <Es t="Pregunta" /></h3>
            <p className="quiz-q">
              <Es t={question.es} hy={question.hy} />
            </p>
            <textarea className="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Escribe tu respuesta (opcional)" rows={3} />
            <p className="muted small">
              <Es t="Escribe tu respuesta (opcional)" />
            </p>
            <Btn
              t="Respondí"
              className="primary"
              onClick={() => {
                setQuestion(null);
                if (answer.trim().length > 15) say(friend(), 'goodMove', { chance: 0.7 });
                else say(friend(), pick(['interesting', 'question'] as const), { chance: 0.5 });
                nextTurn();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function PullDriver({ pullState, bodies, onDone }: {
  pullState: React.MutableRefObject<{ id: number; t: number; dir: THREE.Vector3; start: THREE.Vector3; quality: number } | null>;
  bodies: React.MutableRefObject<Map<number, RapierRigidBody>>;
  onDone: (id: number) => void;
}) {
  useFrame((_, dt) => {
    const ps = pullState.current;
    if (!ps) return;
    const body = bodies.current.get(ps.id);
    if (!body) return;
    ps.t += Math.min(dt, 0.05) / 1.3;
    const k = Math.min(1, ps.t);
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const p = ps.start.clone().addScaledVector(ps.dir, ease * (L + 0.45));
    if (k > 0.85) p.y += (k - 0.85) * 4;
    body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
    if (k >= 1) {
      const id = ps.id;
      pullState.current = null;
      onDone(id);
    }
  });
  return null;
}

function CollapseWatch({ blocks, bodies, pulling, active, onCollapse }: {
  blocks: Block[];
  bodies: React.MutableRefObject<Map<number, RapierRigidBody>>;
  pulling: React.MutableRefObject<unknown>;
  active: boolean;
  onCollapse: () => void;
}) {
  const acc = useRef(0);
  const up = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    acc.current += dt;
    if (acc.current < 0.25 || !active || pulling.current) return;
    acc.current = 0;
    for (const b of blocks) {
      const body = bodies.current.get(b.id);
      if (!body || body.bodyType() !== 0) continue;
      const p = body.translation();
      const expected = slotTransform(b.level, b.slot).pos[1];
      const r = body.rotation();
      up.set(0, 1, 0).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w));
      if (p.y < expected - H * 0.75 || up.y < 0.82 || Math.hypot(p.x, p.z) > 2.2) {
        onCollapse();
        return;
      }
    }
  });
  return null;
}
