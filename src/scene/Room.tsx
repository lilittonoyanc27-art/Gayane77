import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { Character } from './Character';
import { CHARS } from '../data/characters';
import { SWEATER_COLORS, SCARF_COLORS } from '../data/rewards';
import { useProfile, useSettings } from '../core/store';
import { onSpeaker, say } from '../core/chat';
import type { CharId, Quality } from '../core/types';
import { pick } from '../core/util';

const PINK = '#f3b6d2';
const LILAC = '#c9b2ef';
const SILVER = '#d7dae3';

function Snow({ count, area, onlyOutside }: { count: number; area: [number, number, number, number, number, number]; onlyOutside?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const [x0, x1, y0, y1, z0, z1] = area;
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = x0 + Math.random() * (x1 - x0);
      positions[i * 3 + 1] = y0 + Math.random() * (y1 - y0);
      positions[i * 3 + 2] = z0 + Math.random() * (z1 - z0);
      speeds[i] = 0.3 + Math.random() * 0.6;
    }
    return { positions, speeds };
  }, [count, x0, x1, y0, y1, z0, z1]);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.4, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }, []);
  useFrame(({ clock }, dt) => {
    const p = ref.current;
    if (!p) return;
    const arr = p.geometry.attributes.position.array as Float32Array;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= speeds[i] * dt;
      arr[i * 3] += Math.sin(t * 0.7 + i) * 0.003;
      if (arr[i * 3 + 1] < y0) arr[i * 3 + 1] = y1;
    }
    p.geometry.attributes.position.needsUpdate = true;
  });
  void onlyOutside;
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={tex} size={0.09} transparent depthWrite={false} color="#ffffff" sizeAttenuation />
    </points>
  );
}

function Fire({ quality }: { quality: Quality }) {
  const light = useRef<THREE.PointLight>(null);
  const flames = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (light.current) light.current.intensity = 6 + Math.sin(t * 13) * 0.8 + Math.sin(t * 7.3) * 1.1 + Math.random() * 0.6;
    flames.current?.children.forEach((m, i) => {
      const s = 1 + Math.sin(t * (8 + i * 1.7) + i) * 0.18;
      m.scale.set(1 - (s - 1) * 0.5, s, 1 - (s - 1) * 0.5);
      m.position.x = ((i % 3) - 1) * 0.14 + Math.sin(t * 5 + i) * 0.02;
    });
  });
  return (
    <group>
      <pointLight ref={light} position={[0, 0.5, 0.4]} color="#ff9a4a" distance={7} decay={1.6} castShadow={quality === 'high'} />
      {/* logs */}
      {[-0.15, 0.15].map((x, i) => (
        <mesh key={x} position={[x, 0.08, 0]} rotation={[0, i ? 0.4 : -0.4, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.55, 10]} />
          <meshStandardMaterial color="#5b3a26" roughness={1} />
        </mesh>
      ))}
      <group ref={flames} position={[0, 0.25, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[((i % 3) - 1) * 0.14, i > 2 ? 0.05 : 0, i > 2 ? 0.05 : 0]}>
            <coneGeometry args={[i > 2 ? 0.07 : 0.11, i > 2 ? 0.3 : 0.42, 10]} />
            <meshBasicMaterial color={i > 2 ? '#ffe28a' : '#ff7a2e'} transparent opacity={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Fireplace({ quality, cat }: { quality: Quality; cat: boolean }) {
  return (
    <group position={[-4.4, 0, -0.6]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0.9, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 1.8, 0.5]} />
        <meshStandardMaterial color="#efe8f2" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.5, 0.15]}>
        <boxGeometry args={[1.2, 0.95, 0.3]} />
        <meshStandardMaterial color="#1b1420" />
      </mesh>
      <mesh position={[0, 1.85, 0.05]} castShadow>
        <boxGeometry args={[2.5, 0.12, 0.7]} />
        <meshStandardMaterial color={SILVER} metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.8, -0.1]}>
        <boxGeometry args={[1.5, 1.9, 0.3]} />
        <meshStandardMaterial color="#e3dbe9" roughness={0.9} />
      </mesh>
      <group position={[0, 0.05, 0.25]}>
        <Fire quality={quality} />
      </group>
      {/* stockings */}
      {[-0.7, 0, 0.7].map((x, i) => (
        <group key={x} position={[x, 1.55, 0.42]}>
          <mesh>
            <boxGeometry args={[0.18, 0.4, 0.06]} />
            <meshStandardMaterial color={[PINK, LILAC, '#ffffff'][i]} roughness={1} />
          </mesh>
          <mesh position={[0.07, -0.2, 0]}>
            <boxGeometry args={[0.3, 0.14, 0.06]} />
            <meshStandardMaterial color={[PINK, LILAC, '#ffffff'][i]} roughness={1} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[0.22, 0.08, 0.08]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      {/* candles on the mantel */}
      {[-1.05, 1.05].map((x) => (
        <Candle key={x} position={[x, 1.92, 0.1]} />
      ))}
      {cat && <Cat position={[0.9, 0, 0.9]} />}
    </group>
  );
}

function Candle({ position, h = 0.28 }: { position: [number, number, number]; h?: number }) {
  const f = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (f.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 14 + position[0] * 9) * 0.15;
      f.current.scale.set(1, s, 1);
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.05, 0.05, h, 14]} />
        <meshStandardMaterial color="#fff7f0" />
      </mesh>
      <mesh ref={f} position={[0, h + 0.05, 0]}>
        <coneGeometry args={[0.025, 0.08, 8]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
      <pointLight position={[0, h + 0.1, 0]} color="#ffc27a" intensity={0.4} distance={1.5} />
    </group>
  );
}

function Cat({ position }: { position: [number, number, number] }) {
  const tail = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (tail.current) tail.current.rotation.y = Math.sin(clock.elapsedTime * 1.5) * 0.4;
  });
  return (
    <group position={position} scale={0.9}>
      <mesh position={[0, 0.14, 0]} scale={[1.4, 0.8, 1]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position={[0.22, 0.2, 0]}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      {[-0.05, 0.05].map((z) => (
        <mesh key={z} position={[0.25, 0.31, z]}>
          <coneGeometry args={[0.035, 0.08, 6]} />
          <meshStandardMaterial color="#ffd6e6" />
        </mesh>
      ))}
      <mesh ref={tail} position={[-0.25, 0.08, 0]} rotation={[0, 0, 1.2]}>
        <capsuleGeometry args={[0.03, 0.25, 4, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Tree({ quality, gold, colorLights, gifts }: { quality: Quality; gold: boolean; colorLights: boolean; gifts: boolean }) {
  const lights = useRef<THREE.InstancedMesh>(null);
  const n = quality === 'low' ? 30 : 60;
  const data = useMemo(() => {
    const arr: { p: THREE.Vector3; c: THREE.Color; ph: number }[] = [];
    const palette = colorLights ? ['#ff6fa8', '#7fd3ff', '#ffe066', '#a6ff9e', '#c99bff'] : ['#fff4d6', '#ffe9b3', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const h = Math.random();
      const r = (1 - h) * 0.95 + 0.08;
      const a = Math.random() * Math.PI * 2;
      arr.push({ p: new THREE.Vector3(Math.cos(a) * r, 0.5 + h * 2.2, Math.sin(a) * r), c: new THREE.Color(pick(palette)), ph: Math.random() * 6 });
    }
    return arr;
  }, [n, colorLights]);
  useEffect(() => {
    const m = lights.current;
    if (!m) return;
    const o = new THREE.Object3D();
    data.forEach((d, i) => {
      o.position.copy(d.p);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, d.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [data]);
  useFrame(({ clock }) => {
    const m = lights.current;
    if (!m) return;
    const t = clock.elapsedTime;
    const c = new THREE.Color();
    data.forEach((d, i) => {
      const k = 0.55 + 0.45 * Math.sin(t * 2 + d.ph);
      c.copy(d.c).multiplyScalar(k * 1.6);
      m.setColorAt(i, c);
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  const ornaments = useMemo(
    () =>
      [...Array(18)].map(() => {
        const h = Math.random();
        const r = (1 - h) * 0.9 + 0.12;
        const a = Math.random() * Math.PI * 2;
        return { p: [Math.cos(a) * r, 0.5 + h * 2.1, Math.sin(a) * r] as [number, number, number], c: pick([PINK, LILAC, SILVER, '#ffffff']) };
      }),
    [],
  );
  return (
    <group position={[3.4, 0, -2.6]}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 0.5, 10]} />
        <meshStandardMaterial color="#6b4430" />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.35, 0.3, 0.3, 16]} />
        <meshStandardMaterial color={SILVER} metalness={0.5} roughness={0.3} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.9 + i * 0.55, 0]} castShadow>
          <coneGeometry args={[1.1 - i * 0.24, 1.1, quality === 'low' ? 10 : 20]} />
          <meshStandardMaterial color={i % 2 ? '#2f6b52' : '#2a5e48'} roughness={0.9} />
        </mesh>
      ))}
      {ornaments.map((o, i) => (
        <mesh key={i} position={o.p}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color={o.c} metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
      <instancedMesh ref={lights} args={[undefined, undefined, n]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh position={[0, 3.05, 0]} rotation={[0, 0, Math.PI / 10]}>
        <octahedronGeometry args={[0.18]} />
        <meshStandardMaterial color={gold ? '#ffd54a' : '#e9ecff'} emissive={gold ? '#ffb300' : '#cfd8ff'} emissiveIntensity={0.8} metalness={0.8} roughness={0.2} />
      </mesh>
      <pointLight position={[0, 1.8, 0.8]} color={colorLights ? '#ffb3e0' : '#ffe9c4'} intensity={1.2} distance={4} />
      {gifts &&
        [
          [0.7, 0.15, 0.6, PINK],
          [-0.6, 0.12, 0.7, LILAC],
          [0.1, 0.18, 0.95, '#ffffff'],
          [-0.9, 0.1, 0.1, '#9fd8e6'],
        ].map(([x, s, z, c], i) => (
          <group key={i} position={[x as number, (s as number), z as number]}>
            <mesh castShadow>
              <boxGeometry args={[(s as number) * 2.2, (s as number) * 2, (s as number) * 2.2]} />
              <meshStandardMaterial color={c as string} />
            </mesh>
            <mesh>
              <boxGeometry args={[(s as number) * 2.25, (s as number) * 2.05, 0.05]} />
              <meshStandardMaterial color={SILVER} metalness={0.6} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

function Garland({ from, to, sag = 0.4, color = false }: { from: [number, number, number]; to: [number, number, number]; sag?: number; color?: boolean }) {
  const n = 26;
  const pts = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    return [...Array(n)].map((_, i) => {
      const t = i / (n - 1);
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      return p;
    });
  }, [from, to, sag]);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((m, i) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
      const on = (Math.floor(clock.elapsedTime * 2) + i) % 3 !== 0;
      mat.opacity = on ? 1 : 0.35;
    });
  });
  const palette = color ? ['#ff6fa8', '#7fd3ff', '#ffe066', '#a6ff9e'] : ['#fff1cc', '#ffd6ec', '#e6dcff'];
  return (
    <group ref={ref}>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color={palette[i % palette.length]} transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Armchair({ position, rotation, color }: { position: [number, number, number]; rotation: number; color: string }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[1, 0.45, 0.95]} radius={0.12} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[1, 0.85, 0.25]} radius={0.12} position={[0, 0.75, -0.38]} castShadow>
        <meshStandardMaterial color={color} roughness={0.95} />
      </RoundedBox>
      {[-0.45, 0.45].map((x) => (
        <RoundedBox key={x} args={[0.18, 0.5, 0.9]} radius={0.08} position={[x, 0.6, 0]} castShadow>
          <meshStandardMaterial color={color} roughness={0.95} />
        </RoundedBox>
      ))}
      {/* cushion */}
      <RoundedBox args={[0.42, 0.36, 0.14]} radius={0.07} position={[0.18, 0.75, -0.2]} rotation={[-0.2, 0, 0.2]}>
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </RoundedBox>
    </group>
  );
}

function Mug({ position, color }: { position: [number, number, number]; color: string }) {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    steam.current?.children.forEach((m, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 3) % 1;
      m.position.y = 0.15 + t * 0.35;
      m.position.x = Math.sin(t * 6 + i) * 0.03;
      ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - t);
      m.scale.setScalar(0.6 + t);
    });
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.06, 0.05, 0.13, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.055, 16]} />
        <meshStandardMaterial color="#5b3423" />
      </mesh>
      <mesh position={[0.07, 0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.03, 0.01, 6, 12]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Table() {
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.08, 40]} />
        <meshStandardMaterial color="#f1e6ef" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.1, 0.25, 0.6, 16]} />
        <meshStandardMaterial color={SILVER} metalness={0.6} roughness={0.3} />
      </mesh>
      {/* a little board game on the table */}
      <mesh position={[0, 0.67, 0]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshStandardMaterial map={useBoardTexture()} />
      </mesh>
      {/* dice */}
      <mesh position={[0.25, 0.71, 0.45]} rotation={[0.3, 0.6, 0]}>
        <boxGeometry args={[0.08, 0.08, 0.08]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* cards */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.55 + i * 0.05, 0.665 + i * 0.003, 0.3]} rotation={[-Math.PI / 2, 0, 0.2 + i * 0.25]}>
          <planeGeometry args={[0.16, 0.24]} />
          <meshStandardMaterial color={[PINK, LILAC, '#9fd8e6'][i]} />
        </mesh>
      ))}
      <Mug position={[0.6, 0.66, -0.35]} color="#ffffff" />
      <Mug position={[-0.45, 0.66, -0.55]} color={PINK} />
      <Mug position={[0.05, 0.66, 0.72]} color={LILAC} />
      <Candle position={[-0.15, 0.66, -0.5]} h={0.18} />
    </group>
  );
}

function useBoardTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d')!;
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? '#c9b2ef' : '#fff5fb';
        g.fillRect(x * 32, y * 32, 32, 32);
      }
    g.strokeStyle = '#a07cc5';
    g.lineWidth = 8;
    g.strokeRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function Outside({ quality }: { quality: Quality }) {
  const sky = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#1b1840');
    grd.addColorStop(0.6, '#4a3f7a');
    grd.addColorStop(1, '#8f7fb8');
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const trees = useMemo(() => [...Array(14)].map((_, i) => ({ x: -9 + i * 1.4 + Math.random() * 0.6, s: 0.7 + Math.random() * 0.8, z: -8 - Math.random() * 3 })), []);
  return (
    <group>
      <mesh position={[0, 4, -12]}>
        <planeGeometry args={[40, 14]} />
        <meshBasicMaterial map={sky} />
      </mesh>
      <mesh position={[0, -0.02, -8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 10]} />
        <meshStandardMaterial color="#e9eaf7" roughness={1} />
      </mesh>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} scale={t.s}>
          <mesh position={[0, 1, 0]}>
            <coneGeometry args={[0.6, 2, 8]} />
            <meshStandardMaterial color="#2c4a5a" />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <coneGeometry args={[0.35, 0.7, 8]} />
            <meshStandardMaterial color="#f5f7ff" />
          </mesh>
        </group>
      ))}
      {/* distant cabins with warm windows */}
      {[-5, 4.5].map((x) => (
        <group key={x} position={[x, 0, -10]}>
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[1.6, 1.2, 1]} />
            <meshStandardMaterial color="#6d4c5c" />
          </mesh>
          <mesh position={[0, 1.45, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[1.25, 1.25, 1.1]} />
            <meshStandardMaterial color="#f4f6ff" />
          </mesh>
          <mesh position={[0.3, 0.65, 0.51]}>
            <planeGeometry args={[0.35, 0.35]} />
            <meshBasicMaterial color="#ffcf7a" />
          </mesh>
        </group>
      ))}
      <mesh position={[6, 6.5, -11.5]}>
        <circleGeometry args={[0.6, 32]} />
        <meshBasicMaterial color="#fff8e6" />
      </mesh>
      <Snow count={quality === 'low' ? 250 : quality === 'medium' ? 700 : 1400} area={[-8, 8, 0, 7, -9, -3.6]} />
    </group>
  );
}

function Walls() {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 9]} />
        <meshStandardMaterial color="#d8c3b5" roughness={0.75} />
      </mesh>
      {/* planks */}
      {[...Array(12)].map((_, i) => (
        <mesh key={i} position={[-5 + i * 0.85, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.01, 9]} />
          <meshBasicMaterial color="#bfa596" />
        </mesh>
      ))}
      {/* back wall with window openings (built from pieces) */}
      <group position={[0, 0, -3.5]}>
        <mesh position={[0, 0.5, 0]} receiveShadow>
          <boxGeometry args={[10, 1, 0.2]} />
          <meshStandardMaterial color="#f3e9f6" />
        </mesh>
        <mesh position={[0, 4.6, 0]}>
          <boxGeometry args={[10, 1.4, 0.2]} />
          <meshStandardMaterial color="#f3e9f6" />
        </mesh>
        {[-4.5, -1.5, 1.5, 4.5].map((x) => (
          <mesh key={x} position={[x, 2.45, 0]}>
            <boxGeometry args={[x === -4.5 || x === 4.5 ? 1 : 0.5, 2.9, 0.2]} />
            <meshStandardMaterial color="#f3e9f6" />
          </mesh>
        ))}
        {/* window frames */}
        {[-3, 0, 3].map((x) => (
          <group key={x} position={[x, 2.45, 0.05]}>
            {[[0, 1.45, 2.6, 0.08], [0, -1.45, 2.6, 0.08], [-1.27, 0, 0.08, 2.9], [1.27, 0, 0.08, 2.9], [0, 0, 0.05, 2.9], [0, 0.3, 2.6, 0.05]].map(([px, py, w, h], i) => (
              <mesh key={i} position={[px, py, 0.06]}>
                <boxGeometry args={[w, h, 0.1]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            ))}
            <mesh position={[0, 0, -0.02]}>
              <planeGeometry args={[2.5, 2.9]} />
              <meshPhysicalMaterial color="#cfe0ff" transparent opacity={0.08} roughness={0} />
            </mesh>
            {/* sill with snow */}
            <mesh position={[0, -1.52, 0.2]}>
              <boxGeometry args={[2.7, 0.08, 0.35]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
        {/* curtains */}
        {[-4.25, -1.75, 1.75, 4.25].map((x) => (
          <mesh key={x} position={[x, 2.5, 0.2]}>
            <boxGeometry args={[0.35, 3.3, 0.08]} />
            <meshStandardMaterial color={LILAC} roughness={1} />
          </mesh>
        ))}
      </group>
      {/* side walls */}
      <mesh position={[-5, 2.65, 1]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[9, 5.3]} />
        <meshStandardMaterial color="#efe3f3" />
      </mesh>
      <mesh position={[5, 2.65, 1]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[9, 5.3]} />
        <meshStandardMaterial color="#f1e2ee" />
      </mesh>
      {/* wainscoting */}
      {[-4.98, 4.98].map((x) => (
        <mesh key={x} position={[x, 0.5, 1]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[9, 1]} />
          <meshStandardMaterial color="#e6d3ec" />
        </mesh>
      ))}
      {/* shelf on right wall with games */}
      <group position={[4.85, 1.6, 0.8]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[2, 0.06, 0.3]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {[PINK, LILAC, '#9fd8e6', '#ffffff', '#f5bd7a'].map((c, i) => (
          <mesh key={i} position={[-0.8 + i * 0.38, 0.2 + (i % 2) * 0.03, 0]}>
            <boxGeometry args={[0.32, 0.35 + (i % 2) * 0.08, 0.25]} />
            <meshStandardMaterial color={c} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.3, 20, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.21, 20, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <sphereGeometry args={[0.15, 20, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position={[0, 1.02, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.03, 0.15, 8]} />
        <meshStandardMaterial color="#ff8a3d" />
      </mesh>
      <mesh position={[0, 0.88, 0]}>
        <torusGeometry args={[0.15, 0.04, 8, 20]} />
        <meshStandardMaterial color={PINK} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.15, 16]} />
        <meshStandardMaterial color="#3a2f4a" />
      </mesh>
    </group>
  );
}

function Balloons() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = 2.6 + Math.sin(clock.elapsedTime) * 0.05;
  });
  return (
    <group ref={ref} position={[-3.6, 2.6, -2.6]}>
      {[[0, 0, 0], [0.3, 0.2, 0.1], [-0.25, 0.25, -0.1]].map((p, i) => (
        <group key={i} position={p as [number, number, number]}>
          <mesh scale={[1, 1.2, 1]}>
            <sphereGeometry args={[0.2, 20, 20]} />
            <meshStandardMaterial color={SILVER} metalness={0.8} roughness={0.15} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 1.4]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Flowers({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.18, 0.14, 0.3, 14]} />
        <meshStandardMaterial color={SILVER} metalness={0.5} />
      </mesh>
      {[...Array(7)].map((_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.15, 0.42, Math.sin(a) * 0.15]} rotation={[Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6]}>
            <coneGeometry args={[0.09, 0.2, 5]} />
            <meshStandardMaterial color="#d9265a" />
          </mesh>
        );
      })}
      <mesh position={[0, 0.45, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#ffd23f" />
      </mesh>
    </group>
  );
}

function CameraDrift({ paused }: { paused: boolean }) {
  useFrame(({ camera, clock }) => {
    if (paused) return;
    camera.position.x += Math.sin(clock.elapsedTime * 0.1) * 0.0008;
  });
  return null;
}

const SEATS: { id: CharId; pos: [number, number, number]; rot: number; seated: boolean }[] = [
  { id: 'gayane', pos: [0.55, 0, 1.55], rot: 0.35, seated: false },
  { id: 'lucia', pos: [-1.55, 0.15, 0.45], rot: Math.PI / 2 + 0.3, seated: true },
  { id: 'martina', pos: [1.55, 0.15, 0.45], rot: -Math.PI / 2 - 0.3, seated: true },
  { id: 'diego', pos: [-1.2, 0, -1.3], rot: 0.6, seated: false },
  { id: 'pablo', pos: [1.25, 0, -1.3], rot: -0.6, seated: false },
];

function Scene({ paused }: { paused: boolean }) {
  const st = useSettings();
  const prof = useProfile();
  const q = st.quality;
  const deco = new Set(prof.decorations);
  const [speaker, setSpeaker] = useState<CharId | null>(null);
  useEffect(() => onSpeaker(setSpeaker), []);
  const gLook = {
    sweater: SWEATER_COLORS[prof.outfit.sweater] ?? CHARS.gayane.sweater,
    hat: prof.outfit.hat,
    scarfColor: SCARF_COLORS[prof.outfit.scarf],
  };
  return (
    <>
      <color attach="background" args={['#2a2140']} />
      <fog attach="fog" args={['#3a2d55', 12, 26]} />
      <ambientLight intensity={0.55} color="#f1e4ff" />
      <hemisphereLight args={['#dcd0ff', '#6f5470', 0.6]} />
      <directionalLight
        position={[2, 6, 4]}
        intensity={0.9}
        color="#fff0f6"
        castShadow={q !== 'low'}
        shadow-mapSize={q === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight position={[0, 3, -3]} color="#9fb6ff" intensity={1.2} distance={6} />
      <Walls />
      <Outside quality={q} />
      <Fireplace quality={q} cat={deco.has('gato')} />
      <Tree quality={q} gold={deco.has('estrella')} colorLights={deco.has('luces')} gifts={deco.has('regalos')} />
      <Garland from={[-4.6, 4.1, -3.3]} to={[4.6, 4.1, -3.3]} sag={0.35} color={deco.has('luces')} />
      <Garland from={[-4.9, 4.2, -3]} to={[-4.9, 4.2, 4]} sag={0.4} color={deco.has('luces')} />
      <Table />
      <Armchair position={[-1.9, 0, 0.5]} rotation={Math.PI / 2 + 0.3} color={PINK} />
      <Armchair position={[1.9, 0, 0.5]} rotation={-Math.PI / 2 - 0.3} color={LILAC} />
      {/* rug */}
      <mesh position={[0, 0.01, 0.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.6, 48]} />
        <meshStandardMaterial color={deco.has('alfombra') ? '#f7a8cc' : '#efe6f3'} roughness={1} />
      </mesh>
      {deco.has('munieco') && <Snowman position={[-3.2, 0, 1.8]} />}
      {deco.has('globos') && <Balloons />}
      {deco.has('flores') && (
        <>
          <Flowers position={[2.3, 0, -2.9]} />
          <Flowers position={[-2.4, 0, -2.9]} />
        </>
      )}
      {SEATS.map((s) => (
        <Character
          key={s.id}
          info={CHARS[s.id]}
          look={s.id === 'gayane' ? gLook : undefined}
          position={s.pos}
          rotation={s.rot}
          seated={s.seated}
          talking={speaker === s.id}
          quality={q}
          onClick={
            s.id === 'gayane'
              ? undefined
              : () => say(s.id, pick(['greeting', 'question', 'joke', 'encourage'] as const))
          }
        />
      ))}
      <CameraDrift paused={paused} />
    </>
  );
}

export default function Room({ paused }: { paused: boolean }) {
  const q = useSettings().quality;
  const [wide, setWide] = useState(() => window.innerWidth > 820);
  const [portrait] = useState(() => window.innerWidth < window.innerHeight);
  useEffect(() => {
    const on = () => setWide(window.innerWidth > 820);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const tx = wide ? -1.4 : 0;
  // On phones (portrait) the menu covers the lower half: look from higher and farther
  // so the friends around the table stay visible above the menu.
  const camPos: [number, number, number] = portrait && !wide ? [0, 6.2, 10.5] : [tx, 3.1, 6.6];
  const target: [number, number, number] = portrait && !wide ? [0, -1.2, 0] : [tx, 1.2, -0.3];
  const dpr: [number, number] = q === 'low' ? [0.75, 1] : q === 'medium' ? [1, 1.5] : [1, 2];
  return (
    <Canvas
      className="room-canvas"
      shadows={q !== 'low'}
      dpr={dpr}
      frameloop={paused ? 'demand' : 'always'}
      camera={{ position: camPos, fov: portrait && !wide ? 60 : 50 }}
      gl={{ antialias: q !== 'low', powerPreference: 'high-performance' }}
    >
      <Scene paused={paused} />
      <OrbitControls
        target={target}
        enablePan={false}
        minDistance={3.5}
        maxDistance={13}
        minPolarAngle={0.6}
        maxPolarAngle={1.45}
        minAzimuthAngle={-0.9}
        maxAzimuthAngle={0.9}
        enabled={!paused}
      />
    </Canvas>
  );
}
