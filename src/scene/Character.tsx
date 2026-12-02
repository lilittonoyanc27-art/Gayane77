import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharInfo } from '../data/characters';

export interface Look {
  sweater: string;
  hat?: string;
  scarfColor?: string;
}

/**
 * Stylised low-poly character built from primitives (no external models needed).
 * `seated` places the figure in a sitting pose. `talking` triggers a little wave.
 */
export function Character({
  info,
  look,
  position,
  rotation = 0,
  seated = false,
  talking = false,
  onClick,
  quality,
}: {
  info: CharInfo;
  look?: Look;
  position: [number, number, number];
  rotation?: number;
  seated?: boolean;
  talking?: boolean;
  onClick?: () => void;
  quality: 'low' | 'medium' | 'high';
}) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const seed = useRef(Math.random() * 10);
  const seg = quality === 'low' ? 10 : 20;
  const sweater = look?.sweater ?? info.sweater;
  const female = info.id !== 'diego' && info.id !== 'pablo';

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed.current;
    if (root.current) root.current.position.y = position[1] + Math.sin(t * 1.6) * 0.012;
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.5) * 0.35;
      head.current.rotation.z = Math.sin(t * 0.8) * 0.05;
    }
    if (armR.current) {
      const target = talking ? -2.4 + Math.sin(t * 9) * 0.35 : seated ? -0.7 : Math.sin(t * 1.2) * 0.05;
      armR.current.rotation.x += (target - armR.current.rotation.x) * 0.12;
    }
    if (armL.current) {
      const target = seated ? -0.7 : -Math.sin(t * 1.2) * 0.05;
      armL.current.rotation.x += (target - armL.current.rotation.x) * 0.12;
    }
  });

  const skin = new THREE.Color(info.skin);
  const hairC = info.hair;
  const legY = seated ? 0.45 : 0.4;

  return (
    <group
      ref={root}
      position={position}
      rotation={[0, rotation, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={() => (document.body.style.cursor = onClick ? 'pointer' : '')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      {/* legs */}
      {[-0.09, 0.09].map((x) => (
        <group key={x} position={[x, legY, 0]}>
          {seated ? (
            <>
              <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <capsuleGeometry args={[0.07, 0.28, 4, seg]} />
                <meshStandardMaterial color={female ? '#3b3350' : '#2f3b55'} />
              </mesh>
              <mesh position={[0, -0.2, 0.36]} castShadow>
                <capsuleGeometry args={[0.065, 0.3, 4, seg]} />
                <meshStandardMaterial color={female ? '#3b3350' : '#2f3b55'} />
              </mesh>
              <mesh position={[0, -0.4, 0.4]}>
                <boxGeometry args={[0.11, 0.08, 0.2]} />
                <meshStandardMaterial color="#f4f0f6" />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 0, 0]} castShadow>
                <capsuleGeometry args={[0.07, 0.62, 4, seg]} />
                <meshStandardMaterial color={female ? '#3b3350' : '#2f3b55'} />
              </mesh>
              <mesh position={[0, -0.38, 0.04]}>
                <boxGeometry args={[0.12, 0.08, 0.22]} />
                <meshStandardMaterial color="#f4f0f6" />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* body / sweater */}
      <group position={[0, seated ? 0.78 : 0.98, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.2, 0.36, 6, seg]} />
          <meshStandardMaterial color={sweater} roughness={0.95} />
        </mesh>
        {/* sweater knit pattern band */}
        <mesh position={[0, 0.05, 0]}>
          <torusGeometry args={[0.205, 0.018, 6, seg * 2]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
        {/* snowflake badge */}
        <mesh position={[0, 0.06, 0.205]}>
          <circleGeometry args={[0.05, 6]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.2} />
        </mesh>
        {look?.scarfColor && (
          <group position={[0, 0.27, 0]}>
            <mesh>
              <torusGeometry args={[0.13, 0.045, 8, seg * 2]} />
              <meshStandardMaterial color={look.scarfColor} roughness={1} />
            </mesh>
            <mesh position={[0.08, -0.12, 0.14]} rotation={[0.2, 0, 0.1]}>
              <boxGeometry args={[0.07, 0.24, 0.03]} />
              <meshStandardMaterial color={look.scarfColor} roughness={1} />
            </mesh>
          </group>
        )}
        {/* arms */}
        <group ref={armR} position={[0.25, 0.22, 0]}>
          <mesh position={[0.02, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.32, 4, seg]} />
            <meshStandardMaterial color={sweater} roughness={0.95} />
          </mesh>
          <mesh position={[0.02, -0.42, 0]}>
            <sphereGeometry args={[0.055, seg, seg]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </group>
        <group ref={armL} position={[-0.25, 0.22, 0]}>
          <mesh position={[-0.02, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.06, 0.32, 4, seg]} />
            <meshStandardMaterial color={sweater} roughness={0.95} />
          </mesh>
          <mesh position={[-0.02, -0.42, 0]}>
            <sphereGeometry args={[0.055, seg, seg]} />
            <meshStandardMaterial color={skin} />
          </mesh>
        </group>
      </group>
      {/* head */}
      <group ref={head} position={[0, seated ? 1.33 : 1.53, 0]}>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.1, seg]} />
          <meshStandardMaterial color={skin} />
        </mesh>
        <mesh castShadow>
          <sphereGeometry args={[0.17, seg * 1.5, seg * 1.5]} />
          <meshStandardMaterial color={skin} roughness={0.7} />
        </mesh>
        {/* eyes */}
        {[-0.06, 0.06].map((x) => (
          <group key={x} position={[x, 0.02, 0.15]}>
            <mesh>
              <sphereGeometry args={[0.026, 12, 12]} />
              <meshStandardMaterial color="#2a1d2e" />
            </mesh>
            <mesh position={[0.008, 0.01, 0.02]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}
        {/* cheeks */}
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, -0.04, 0.13]}>
            <circleGeometry args={[0.03, 12]} />
            <meshBasicMaterial color="#f39bb0" transparent opacity={0.55} />
          </mesh>
        ))}
        {/* smile */}
        <mesh position={[0, -0.06, 0.155]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.035, 0.008, 6, 16, Math.PI]} />
          <meshBasicMaterial color="#b0405f" />
        </mesh>
        <Hair style={info.hairStyle} color={hairC} seg={seg} />
        {look?.hat && look.hat !== 'none' && <Hat kind={look.hat} />}
      </group>
    </group>
  );
}

function Hair({ style, color, seg }: { style: CharInfo['hairStyle']; color: string; seg: number }) {
  const m = <meshStandardMaterial color={color} roughness={0.8} />;
  return (
    <group>
      {/* cap */}
      <mesh position={[0, 0.03, -0.015]} scale={[1.06, 1.02, 1.06]}>
        <sphereGeometry args={[0.17, seg, seg, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
        {m}
      </mesh>
      {/* fringe */}
      <mesh position={[0, 0.1, 0.1]} rotation={[0.5, 0, 0]} scale={[1.6, 0.5, 0.6]}>
        <sphereGeometry args={[0.08, seg, seg]} />
        {m}
      </mesh>
      {style === 'long' && (
        <>
          <mesh position={[0, -0.16, -0.08]}>
            <capsuleGeometry args={[0.15, 0.3, 6, seg]} />
            {m}
          </mesh>
          {[-0.15, 0.15].map((x) => (
            <mesh key={x} position={[x, -0.15, 0.02]}>
              <capsuleGeometry args={[0.045, 0.32, 4, seg]} />
              {m}
            </mesh>
          ))}
        </>
      )}
      {style === 'ponytail' && (
        <mesh position={[0, -0.05, -0.2]} rotation={[0.5, 0, 0]}>
          <capsuleGeometry args={[0.06, 0.26, 4, seg]} />
          {m}
        </mesh>
      )}
      {style === 'bun' && (
        <mesh position={[0, 0.16, -0.08]}>
          <sphereGeometry args={[0.08, seg, seg]} />
          {m}
        </mesh>
      )}
      {style === 'curly' &&
        [...Array(8)].map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.13, 0.12, Math.sin(a) * 0.13 - 0.02]}>
              <sphereGeometry args={[0.06, 10, 10]} />
              {m}
            </mesh>
          );
        })}
    </group>
  );
}

function Hat({ kind }: { kind: string }) {
  if (kind === 'pompon')
    return (
      <group position={[0, 0.1, -0.01]}>
        <mesh>
          <sphereGeometry args={[0.185, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#e86a9e" roughness={1} />
        </mesh>
        <mesh position={[0, 0.0, 0]}>
          <torusGeometry args={[0.18, 0.03, 8, 24]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
      </group>
    );
  if (kind === 'boina')
    return (
      <mesh position={[0.03, 0.15, 0]} rotation={[0, 0, -0.25]} scale={[1, 0.3, 1]}>
        <sphereGeometry args={[0.2, 20, 20]} />
        <meshStandardMaterial color="#8a4fd1" roughness={1} />
      </mesh>
    );
  if (kind === 'orejeras')
    return (
      <group>
        <mesh position={[0, 0.05, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.18, 0.015, 6, 24, Math.PI]} />
          <meshStandardMaterial color="#c9ccd6" metalness={0.6} roughness={0.3} />
        </mesh>
        {[-0.18, 0.18].map((x) => (
          <mesh key={x} position={[x, 0.0, 0]}>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color="#ffd1e6" roughness={1} />
          </mesh>
        ))}
      </group>
    );
  if (kind === 'tiara')
    return (
      <group position={[0, 0.14, 0.04]} rotation={[-0.3, 0, 0]}>
        <mesh>
          <torusGeometry args={[0.15, 0.012, 6, 24, Math.PI]} />
          <meshStandardMaterial color="#e8ecff" metalness={0.9} roughness={0.15} />
        </mesh>
        {[-0.08, 0, 0.08].map((x, i) => (
          <mesh key={x} position={[x, 0.13 - Math.abs(x) * 0.6, 0.04]}>
            <octahedronGeometry args={[i === 1 ? 0.04 : 0.028]} />
            <meshStandardMaterial color="#bfe8ff" emissive="#9fdcff" emissiveIntensity={0.6} metalness={0.5} />
          </mesh>
        ))}
      </group>
    );
  return null;
}
