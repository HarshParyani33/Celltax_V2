import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';
import { WITNESS_NPCS } from '../../data/witnessGameData';
import type { AnimationState } from '../../types/game';

interface ClubCelebrationSceneProps {
  endingOutcome: 'yes' | 'no';
}

const FRIEND_DANCE_SLOTS: {
  witnessIdx: number;
  pos: [number, number, number];
  rotY: number;
  danceAnim: AnimationState;
  emote: string;
}[] = [
  { witnessIdx: 0, pos: [-3.25, 0, -1.55], rotY: 0.55, danceAnim: 'dance_sway', emote: '♪' },
  { witnessIdx: 1, pos: [-2.15, 0, -3.15], rotY: 0.25, danceAnim: 'dance_hands_up', emote: '★' },
  { witnessIdx: 2, pos: [2.15, 0, -3.15], rotY: -0.25, danceAnim: 'dance_bounce', emote: '♫' },
  { witnessIdx: 3, pos: [3.25, 0, -1.55], rotY: -0.55, danceAnim: 'dance_groove', emote: '✦' },
  { witnessIdx: 4, pos: [-3.05, 0, 1.35], rotY: 2.35, danceAnim: 'dance_spin', emote: '♥' },
  { witnessIdx: 5, pos: [3.05, 0, 1.35], rotY: -2.35, danceAnim: 'dance_freestyle', emote: '♪' },
];

const TILE_PALETTE = ['#ff6fb5', '#a87dff', '#58c7ff', '#ffd166', '#e07be0'];

export const ClubCelebrationScene: React.FC<ClubCelebrationSceneProps> = ({
  endingOutcome,
}) => {
  const { camera } = useThree();
  const isYesEnding = endingOutcome === 'yes';

  const girlGroupRef = useRef<THREE.Group>(null);
  const discoBallRef = useRef<THREE.Mesh>(null);
  const spotPinkRef = useRef<THREE.Group>(null);
  const spotBlueRef = useRef<THREE.Group>(null);
  const eqRefs = useRef<(THREE.Mesh | null)[]>([]);
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  const [hasEnteredFloor, setHasEnteredFloor] = useState(false);
  const entryElapsedRef = useRef(0);

  // Reset entrance choreography when entering club
  useEffect(() => {
    entryElapsedRef.current = 0;
    setHasEnteredFloor(false);
    if (girlGroupRef.current) {
      girlGroupRef.current.position.set(isYesEnding ? 0.72 : 0, 0, 4.3);
    }
  }, [isYesEnding]);

  // Report live club roster cleanly for automated & runtime verification
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __CLUB_DEBUG__?: unknown }).__CLUB_DEBUG__ = {
        endingOutcome,
        hasMysteryMan: isYesEnding,
        friendNames: WITNESS_NPCS.map((w) => w.shortName),
        characterCount: isYesEnding ? WITNESS_NPCS.length + 2 : WITNESS_NPCS.length + 1,
      };
    }
  }, [endingOutcome, isYesEnding]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    entryElapsedRef.current += delta;

    // Smooth girl entrance walking onto center dance floor over 1.35s, then turning warmly to dance
    const targetX = isYesEnding ? 0.78 : 0.0;
    const targetZ = isYesEnding ? -0.35 : -0.45;
    if (girlGroupRef.current) {
      if (entryElapsedRef.current < 1.35) {
        const p = Math.min(1, entryElapsedRef.current / 1.35);
        const ease = p * p * (3 - 2 * p);
        girlGroupRef.current.position.set(
          targetX,
          0,
          THREE.MathUtils.lerp(3.2, targetZ, ease)
        );
        girlGroupRef.current.rotation.y = Math.PI;
      } else {
        girlGroupRef.current.position.set(targetX, 0, targetZ);
        const targetRot = isYesEnding ? -0.35 : 0;
        let diff = targetRot - girlGroupRef.current.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        girlGroupRef.current.rotation.y += diff * Math.min(1, delta * 8);
        if (!hasEnteredFloor) {
          setHasEnteredFloor(true);
        }
      }
    }

    // Rotate mirror ball & sweep pink/blue club spotlights
    if (discoBallRef.current) {
      discoBallRef.current.rotation.y += delta * 0.95;
    }
    if (spotPinkRef.current) {
      spotPinkRef.current.rotation.z = Math.sin(t * 1.15) * 0.35;
      spotPinkRef.current.rotation.x = Math.cos(t * 0.85) * 0.22;
    }
    if (spotBlueRef.current) {
      spotBlueRef.current.rotation.z = Math.cos(t * 1.25) * 0.35;
      spotBlueRef.current.rotation.x = Math.sin(t * 0.9) * 0.22;
    }

    // Pulse DJ equalizer columns
    eqRefs.current.forEach((bar, i) => {
      if (bar) {
        const h = 0.45 + Math.abs(Math.sin(t * 4.8 + i * 0.85)) * 0.95;
        bar.scale.y = h;
        bar.position.y = 1.65 + (h * 0.5) / 2;
      }
    });

    // Wide lively party camera showing DJ booth, neon floor, and every dancer clearly
    const orbitX = Math.sin(t * 0.26) * 1.35;
    camTarget.current.set(orbitX, 3.05, 6.85);
    lookTarget.current.set(0, 1.18, -1.2);
    camera.position.lerp(camTarget.current, Math.min(1, delta * 2.6));
    camera.lookAt(lookTarget.current);
  });

  return (
    <group name="clubCelebrationScene">
      {/* Vibrant Indigo Twilight Atmosphere — bright enough to keep every PEAK character crisp */}
      <color attach="background" args={['#221445']} />
      <fog attach="fog" args={['#2a1854', 18, 42]} />

      <ambientLight intensity={1.05} color="#f5dbff" />
      <hemisphereLight args={['#ff9ee6', '#332066', 0.95]} />
      <directionalLight position={[4, 8, 7]} intensity={1.2} color="#fff1fb" castShadow />
      <pointLight position={[-3.8, 3.8, 1.0]} intensity={2.5} distance={14} color="#ff6ec7" />
      <pointLight position={[3.8, 3.8, 1.0]} intensity={2.5} distance={14} color="#58c7ff" />
      <pointLight position={[0, 3.2, -3.5]} intensity={2.2} distance={12} color="#b983ff" />

      {/* =========================================================
          MAIN CLUB FLOOR & ILLUMINATED DANCE FLOOR GRID
      ========================================================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 24]} />
        <meshStandardMaterial color="#1d133b" roughness={0.7} />
      </mesh>

      {/* Raised Satin Black Dance Stage Trim */}
      <mesh position={[0, 0.03, -0.5]} receiveShadow>
        <boxGeometry args={[9.2, 0.06, 8.2]} />
        <meshStandardMaterial color="#2a1d4d" roughness={0.45} metalness={0.25} />
      </mesh>

      {/* Glowing 5x5 Geometric Neon Floor Tiles */}
      {Array.from({ length: 5 }).map((_, gx) =>
        Array.from({ length: 5 }).map((__, gz) => {
          const tileX = (gx - 2) * 1.68;
          const tileZ = -0.5 + (gz - 2) * 1.48;
          const color = TILE_PALETTE[(gx + gz) % TILE_PALETTE.length];
          return (
            <mesh key={`tile-${gx}-${gz}`} position={[tileX, 0.065, tileZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.52, 1.32]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.36}
                roughness={0.35}
              />
            </mesh>
          );
        })
      )}

      {/* =========================================================
          STYLIZED DJ BOOTH, EQUALIZER BARS & NEON ARCHWAY
      ========================================================= */}
      <group position={[0, 0, -5.6]} name="clubDjBooth">
        {/* Back Neon Wall Panel */}
        <mesh position={[0, 2.5, -0.9]}>
          <boxGeometry args={[13.5, 5.2, 0.35]} />
          <meshStandardMaterial color="#25164a" roughness={0.8} />
        </mesh>

        {/* Neon Stage Ring Arch */}
        <mesh position={[0, 2.35, -0.55]}>
          <torusGeometry args={[2.9, 0.11, 10, 32, Math.PI]} />
          <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={1.9} />
        </mesh>
        <mesh position={[0, 2.35, -0.62]}>
          <torusGeometry args={[3.3, 0.08, 10, 32, Math.PI]} />
          <meshStandardMaterial color="#64d2ff" emissive="#3bbcff" emissiveIntensity={1.7} />
        </mesh>

        {/* DJ Console Counter */}
        <mesh position={[0, 0.62, 0.35]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.15, 1.05]} />
          <meshStandardMaterial color="#34205e" roughness={0.45} metalness={0.2} />
        </mesh>
        {/* Front Glowing Neon Strip */}
        <mesh position={[0, 0.62, 0.89]}>
          <boxGeometry args={[3.4, 0.14, 0.04]} />
          <meshStandardMaterial color="#5ce1ff" emissive="#42d4ff" emissiveIntensity={2.0} />
        </mesh>
        {/* Turntables */}
        {[-0.85, 0.85].map((tx, i) => (
          <group key={i} position={[tx, 1.22, 0.35]}>
            <mesh>
              <cylinderGeometry args={[0.32, 0.34, 0.06, 16]} />
              <meshStandardMaterial color="#1f182e" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.035, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.02, 16]} />
              <meshStandardMaterial color={i === 0 ? '#ff6ec7' : '#64d2ff'} emissive={i === 0 ? '#ff6ec7' : '#64d2ff'} emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}

        {/* Stylized Equalizer Backdrop Bars */}
        {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((bx, i) => (
          <mesh
            key={`eq-${i}`}
            ref={(el) => {
              eqRefs.current[i] = el;
            }}
            position={[bx, 2.0, -0.45]}
          >
            <boxGeometry args={[0.36, 0.65, 0.14]} />
            <meshStandardMaterial
              color={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissive={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissiveIntensity={1.45}
            />
          </mesh>
        ))}

        {/* Side Club Speakers */}
        {[-3.1, 3.1].map((sx, idx) => (
          <group key={idx} position={[sx, 1.05, -0.15]}>
            <mesh castShadow>
              <boxGeometry args={[0.95, 2.1, 0.85]} />
              <meshStandardMaterial color="#1f153a" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.45, 0.44]}>
              <cylinderGeometry args={[0.28, 0.28, 0.04, 16]} />
              <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0, -0.35, 0.44]}>
              <cylinderGeometry args={[0.34, 0.34, 0.04, 16]} />
              <meshStandardMaterial color="#64d2ff" emissive="#42c8ff" emissiveIntensity={0.6} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Side Lounge Walls & VIP Neon Booths for Environmental Depth */}
      {[-6.2, 6.2].map((lx, idx) => (
        <group key={`lounge-${idx}`} position={[lx, 0, -0.5]}>
          <mesh position={[idx === 0 ? -0.4 : 0.4, 2.5, 0]}>
            <boxGeometry args={[0.35, 5.2, 16]} />
            <meshStandardMaterial color="#27184e" roughness={0.85} />
          </mesh>
          {/* Neon Wall Accent Bars */}
          {[-3.5, 0, 3.5].map((bz, j) => (
            <mesh key={j} position={[idx === 0 ? -0.18 : 0.18, 2.4, bz]}>
              <boxGeometry args={[0.06, 2.1, 0.12]} />
              <meshStandardMaterial
                color={j % 2 === 0 ? '#ff6ec7' : '#64d2ff'}
                emissive={j % 2 === 0 ? '#ff52b8' : '#3bbcff'}
                emissiveIntensity={1.6}
              />
            </mesh>
          ))}
          {/* Stylized Couch Booth */}
          <mesh position={[idx === 0 ? 0.45 : -0.45, 0.42, 0]} castShadow>
            <boxGeometry args={[1.0, 0.72, 3.4]} />
            <meshStandardMaterial color="#4a2b78" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Overhead Mirror Disco Ball & Two Sweeping Translucent Spotlights */}
      <mesh ref={discoBallRef} position={[0, 4.35, -0.6]}>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshStandardMaterial color="#e8ecff" metalness={0.88} roughness={0.14} flatShading />
      </mesh>

      <group ref={spotPinkRef} position={[-2.6, 5.1, -1.6]}>
        <mesh position={[0, -2.5, 0]}>
          <coneGeometry args={[1.95, 5.2, 16, 1, true]} />
          <meshBasicMaterial color="#ff6ec7" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      <group ref={spotBlueRef} position={[2.6, 5.1, -1.6]}>
        <mesh position={[0, -2.5, 0]}>
          <coneGeometry args={[1.95, 5.2, 16, 1, true]} />
          <meshBasicMaterial color="#58c7ff" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>

      {/* Festive Floating Confetti Sparkles */}
      <DreiSparkles count={75} scale={[10.5, 4.8, 9]} size={3.2} speed={0.55} color="#ffb3ec" />
      <DreiSparkles count={45} scale={[9.5, 4.2, 8]} size={2.8} speed={0.45} color="#8ae3ff" />

      {/* =========================================================
          ALL 6 SHARED WITNESS FRIENDS DANCING TOGETHER
      ========================================================= */}
      {FRIEND_DANCE_SLOTS.map((slot) => {
        const w = WITNESS_NPCS[slot.witnessIdx];
        if (!w) return null;
        return (
          <group key={w.id} position={slot.pos} rotation={[0, slot.rotY, 0]} name={`club-friend-${w.shortName.toLowerCase()}`}>
            <Character
              modelPath={w.modelUrl}
              animationState={slot.danceAnim}
              heldProp="none"
            />
            <Html position={[0, 2.38, 0]} center zIndexRange={[8, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-[#1d133b]/85 border border-[#ff77c8]/60 text-[#faf6f0] text-[9px] font-mono font-bold whitespace-nowrap pointer-events-none shadow-md flex items-center space-x-1">
                <span className="text-[#ffd166]">{slot.emote}</span>
                <span>{w.shortName}</span>
              </div>
            </Html>
          </group>
        );
      })}

      {/* =========================================================
          PLAYER GIRL + (YES ENDING ONLY) MYSTERY MAN
          NO ENDING STRICTLY EXLCUDES MYSTERY MAN COMPLETELY
      ========================================================= */}
      <group
        ref={girlGroupRef}
        position={[isYesEnding ? 0.72 : 0, 0, 4.3]}
        rotation={[0, isYesEnding ? -0.35 : 0, 0]}
        name="clubPlayerGirl"
      >
        <Character
          modelPath="/models/characters/player_investigator.glb"
          characterVariation={isYesEnding ? 'girl_prom_dress' : 'girl_investigator'}
          animationState={hasEnteredFloor ? 'dance_bounce' : 'walk'}
          isPlayer={true}
        />
      </group>

      {isYesEnding && (
        <group
          position={[-0.82, 0, -0.45]}
          rotation={[0, 0.35, 0]}
          name="clubMysteryMan"
        >
          <Character
            modelPath="/models/characters/player_investigator.glb"
            characterVariation="boy_formal_suit"
            animationState="dance_partner"
          />
        </group>
      )}
    </group>
  );
};
