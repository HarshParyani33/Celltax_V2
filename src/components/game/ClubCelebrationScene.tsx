import React, { useRef, useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';
import { PlayerController, CameraOverride, ScriptedPlayerMotion } from './PlayerController';
import { WITNESS_NPCS } from '../../data/witnessGameData';
import type { AnimationState, RoomBounds, RoomObstacle } from '../../types/game';

interface ClubCelebrationSceneProps {
  endingOutcome: 'yes' | 'no';
  playerDanceMove?: AnimationState;
}

const FRIEND_DANCE_SLOTS: {
  witnessIdx: number;
  pos: [number, number, number];
  rotY: number;
  danceAnim: AnimationState;
  emote: string;
}[] = [
  // Left Trio — clustered naturally facing inward toward center & friends
  { witnessIdx: 1, pos: [-2.85, 0, -1.45], rotY: 0.92, danceAnim: 'dance_sway', emote: '♪' },      // Sakshi
  { witnessIdx: 4, pos: [-1.62, 0, -3.05], rotY: 0.38, danceAnim: 'dance_hands_up', emote: '★' },  // Mahi
  { witnessIdx: 2, pos: [-2.25, 0, 0.72], rotY: 2.35, danceAnim: 'dance_happy', emote: '♥' },      // Nivedya
  // Right Trio — clustered naturally opposite left trio
  { witnessIdx: 5, pos: [1.62, 0, -3.05], rotY: -0.38, danceAnim: 'dance_bounce', emote: '♫' },    // Kasak
  { witnessIdx: 3, pos: [2.85, 0, -1.45], rotY: -0.92, danceAnim: 'dance_groove', emote: '✦' },    // Arti
  { witnessIdx: 0, pos: [2.25, 0, 0.72], rotY: -2.35, danceAnim: 'dance_spin', emote: '👏' },      // Pragati
];

const BACKGROUND_CLUB_GUESTS: {
  id: string;
  modelUrl: string;
  pos: [number, number, number];
  rotY: number;
  anim: AnimationState;
  color: string;
}[] = [
  { id: 'bg-bar-1', modelUrl: '/models/characters/witness_01.glb', pos: [-5.15, 0, -0.35], rotY: -1.4, anim: 'dance_sway', color: '#ff7ab8' },
  { id: 'bg-bar-2', modelUrl: '/models/characters/witness_04.glb', pos: [-5.15, 0, -2.55], rotY: -1.65, anim: 'dance_groove', color: '#48cae4' },
  { id: 'bg-vip-1', modelUrl: '/models/characters/witness_03.glb', pos: [5.15, 0, -0.25], rotY: 1.5, anim: 'dance_bounce', color: '#ffd166' },
  { id: 'bg-vip-2', modelUrl: '/models/characters/witness_05.glb', pos: [5.25, 0, -2.4], rotY: 1.75, anim: 'dance_happy', color: '#9d8df1' },
  { id: 'bg-flank-1', modelUrl: '/models/characters/witness_02.glb', pos: [-4.25, 0, -4.35], rotY: 0.6, anim: 'dance_hands_up', color: '#6ee7b7' },
  { id: 'bg-flank-2', modelUrl: '/models/characters/witness_06.glb', pos: [4.25, 0, -4.35], rotY: -0.6, anim: 'dance_spin', color: '#f472b6' },
];

const TILE_PALETTE = ['#ff6fb5', '#a87dff', '#58c7ff', '#ffd166', '#e07be0'];

const CLUB_FLOOR_BOUNDS: RoomBounds = {
  minX: -4.2,
  maxX: 4.2,
  minZ: -3.5,
  maxZ: 3.4,
};

export const ClubCelebrationScene: React.FC<ClubCelebrationSceneProps> = ({
  endingOutcome,
  playerDanceMove = 'dance_bounce',
}) => {
  const { camera } = useThree();
  const isYesEnding = endingOutcome === 'yes';

  const discoBallRef = useRef<THREE.Mesh>(null);
  const spotPinkRef = useRef<THREE.Group>(null);
  const spotBlueRef = useRef<THREE.Group>(null);
  const turntableLeftRef = useRef<THREE.Mesh>(null);
  const turntableRightRef = useRef<THREE.Mesh>(null);
  const eqRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cinematicCamRef = useRef<CameraOverride | null>(null);
  const scriptedPlayerRef = useRef<ScriptedPlayerMotion | null>(null);
  const playerPosRef = useRef(new THREE.Vector3(isYesEnding ? 0.72 : 0, 0, 2.8));
  const mysteryManRef = useRef<THREE.Group>(null);
  const sakshiRef = useRef<THREE.Group>(null);

  const [introPhase, setIntroPhase] = useState<'establishing' | 'friends' | 'party'>('establishing');
  const elapsedIntroRef = useRef(0);
  const isSpinningWithPartner = introPhase === 'party' && playerDanceMove === 'dance_twirl_follow';

  const clubObstacles = useMemo<RoomObstacle[]>(() => {
    const base: RoomObstacle[] = [
      ...FRIEND_DANCE_SLOTS.map((slot, i) => ({
        id: `club-friend-${i}`,
        kind: 'circle' as const,
        x: slot.pos[0],
        z: slot.pos[2],
        radius: 0.58,
      })),
      { id: 'club-dj-booth', kind: 'box', minX: -2.6, maxX: 2.6, minZ: -6.8, maxZ: -4.4 },
    ];
    if (isYesEnding) {
      base.push({
        id: 'club-mystery-man',
        kind: 'circle',
        x: -0.78,
        z: -0.45,
        radius: 0.55,
      });
    }
    return base;
  }, [isYesEnding]);

  // Reset club intro camera sequence cleanly on mount or outcome change
  useEffect(() => {
    elapsedIntroRef.current = 0;
    setIntroPhase('establishing');
    camera.position.set(0.2, 5.1, 9.6);
    camera.lookAt(0, 1.5, -2.6);
  }, [isYesEnding, camera]);

  // Report runtime club cast composition cleanly
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __CLUB_DEBUG__?: unknown }).__CLUB_DEBUG__ = {
        endingOutcome,
        hasMysteryMan: isYesEnding,
        hasDj: true,
        backgroundGuestCount: BACKGROUND_CLUB_GUESTS.length,
        friendNames: WITNESS_NPCS.map((w) => w.shortName),
        characterCount: isYesEnding ? WITNESS_NPCS.length + 2 : WITNESS_NPCS.length + 1,
      };
    }
  }, [endingOutcome, isYesEnding]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    elapsedIntroRef.current += delta;
    const ct = elapsedIntroRef.current;

    // Spin mirror disco ball & vinyl turntables + sweep club spotlights
    if (discoBallRef.current) discoBallRef.current.rotation.y += delta * 0.9;
    if (turntableLeftRef.current) turntableLeftRef.current.rotation.y += delta * 3.5;
    if (turntableRightRef.current) turntableRightRef.current.rotation.y -= delta * 3.5;

    if (spotPinkRef.current) {
      spotPinkRef.current.rotation.z = Math.sin(t * 1.15) * 0.38;
      spotPinkRef.current.rotation.x = Math.cos(t * 0.85) * 0.24;
    }
    if (spotBlueRef.current) {
      spotBlueRef.current.rotation.z = Math.cos(t * 1.25) * 0.38;
      spotBlueRef.current.rotation.x = Math.sin(t * 0.9) * 0.24;
    }

    // Pulse DJ equalizer columns
    eqRefs.current.forEach((bar, i) => {
      if (bar) {
        const h = 0.48 + Math.abs(Math.sin(t * 5.2 + i * 0.8)) * 1.05;
        bar.scale.y = h;
        bar.position.y = 1.7 + (h * 0.5) / 2;
      }
    });

    // 3-stage cinematic camera choreography before handing off to party control
    const partyStartZ = -0.35;
    const partyStartX = isYesEnding ? 0.72 : 0.0;

    if (ct < 1.8) {
      // Stage 1: Wide establishing sweep showing DJ booth, bar, VIP lounge & dance floor
      const p = Math.min(1, ct / 1.8);
      const ease = p * p * (3 - 2 * p);
      scriptedPlayerRef.current = {
        targetX: partyStartX,
        targetZ: 2.8,
        speed: 0.1,
        anim: 'idle',
        rotY: 0,
      };
      cinematicCamRef.current = {
        position: [
          THREE.MathUtils.lerp(0.2, -3.2, ease),
          THREE.MathUtils.lerp(5.1, 2.75, ease),
          THREE.MathUtils.lerp(9.6, 3.6, ease),
        ],
        lookAt: [
          THREE.MathUtils.lerp(0.0, 0.2, ease),
          THREE.MathUtils.lerp(1.5, 1.35, ease),
          THREE.MathUtils.lerp(-2.6, -2.4, ease),
        ],
      };
    } else if (ct < 3.6) {
      // Stage 2: Sweep across DJ & six friends dancing while Girl steps onto the floor
      if (introPhase !== 'friends') setIntroPhase('friends');
      const p = Math.min(1, (ct - 1.8) / 1.8);
      const ease = p * p * (3 - 2 * p);
      scriptedPlayerRef.current = {
        targetX: partyStartX,
        targetZ: partyStartZ,
        speed: 2.1,
        anim: 'walk',
        rotY: Math.PI,
      };
      cinematicCamRef.current = {
        position: [
          THREE.MathUtils.lerp(-3.2, partyStartX + 0.25, ease),
          THREE.MathUtils.lerp(2.75, 2.85, ease),
          THREE.MathUtils.lerp(3.6, partyStartZ + 5.15, ease),
        ],
        lookAt: [
          THREE.MathUtils.lerp(0.2, partyStartX * 0.4, ease),
          THREE.MathUtils.lerp(1.35, 1.32, ease),
          THREE.MathUtils.lerp(-2.4, partyStartZ - 1.2, ease),
        ],
      };
    } else {
      // Stage 3: Playable party dance floor!
      if (introPhase !== 'party') {
        setIntroPhase('party');
        scriptedPlayerRef.current = null;
        cinematicCamRef.current = null;
      }
    }

    // Smoothly step partner (YES) or Sakshi friend (NO) beside her for overhead hand-hold spin
    const spinMoveLerp = Math.min(1, delta * 5.0);
    if (isYesEnding && mysteryManRef.current) {
      const targetX = isSpinningWithPartner ? playerPosRef.current.x - 0.68 : -0.78;
      const targetZ = isSpinningWithPartner ? playerPosRef.current.z : -0.45;
      mysteryManRef.current.position.x = THREE.MathUtils.lerp(mysteryManRef.current.position.x, targetX, spinMoveLerp);
      mysteryManRef.current.position.z = THREE.MathUtils.lerp(mysteryManRef.current.position.z, targetZ, spinMoveLerp);
      const wantedRot = isSpinningWithPartner
        ? Math.atan2(playerPosRef.current.x - mysteryManRef.current.position.x, playerPosRef.current.z - mysteryManRef.current.position.z)
        : 0.58;
      let rDiff = wantedRot - mysteryManRef.current.rotation.y;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      mysteryManRef.current.rotation.y += rDiff * spinMoveLerp;
    } else if (!isYesEnding && sakshiRef.current) {
      const targetX = isSpinningWithPartner ? playerPosRef.current.x - 0.68 : -2.85;
      const targetZ = isSpinningWithPartner ? playerPosRef.current.z : -1.45;
      sakshiRef.current.position.x = THREE.MathUtils.lerp(sakshiRef.current.position.x, targetX, spinMoveLerp);
      sakshiRef.current.position.z = THREE.MathUtils.lerp(sakshiRef.current.position.z, targetZ, spinMoveLerp);
      const wantedRot = isSpinningWithPartner
        ? Math.atan2(playerPosRef.current.x - sakshiRef.current.position.x, playerPosRef.current.z - sakshiRef.current.position.z)
        : 0.92;
      let rDiff = wantedRot - sakshiRef.current.rotation.y;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      sakshiRef.current.rotation.y += rDiff * spinMoveLerp;
    }
  });

  const isIntroLocked = introPhase !== 'party';

  return (
    <group name="clubCelebrationScene">
      {/* Vibrant Indigo Twilight Club Atmosphere (4 total lights for steady laptop performance) */}
      <color attach="background" args={['#1d1139']} />
      <fog attach="fog" args={['#26164c', 18, 44]} />

      <ambientLight intensity={1.0} color="#f5dbff" />
      <hemisphereLight args={['#ff92e3', '#2c1957', 0.92]} />
      <directionalLight position={[4, 9, 7]} intensity={1.15} color="#fff1fb" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-4.4, 4.2, -0.5]} intensity={2.4} distance={17} color="#ff6ec7" />
      <pointLight position={[4.4, 4.2, -0.5]} intensity={2.4} distance={17} color="#58c7ff" />

      {/* =========================================================
          NIGHTCLUB FLOOR, STEPPED STAGE & MEDALLION DANCE FLOOR
      ========================================================= */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.5]} receiveShadow>
        <planeGeometry args={[28, 26]} />
        <meshStandardMaterial color="#181032" roughness={0.72} />
      </mesh>

      {/* Stepped Satin Stage Platform + Dual Neon Perimeter Trims */}
      <mesh position={[0, 0.03, -0.8]} receiveShadow>
        <boxGeometry args={[9.4, 0.06, 8.6]} />
        <meshStandardMaterial color="#271a4a" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.064, -0.8]}>
        <boxGeometry args={[9.52, 0.02, 8.72]} />
        <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={1.1} />
      </mesh>

      {/* Checkered Illuminated Dance Floor Tiles (Subtle Glow) */}
      {Array.from({ length: 5 }).map((_, gx) =>
        Array.from({ length: 5 }).map((__, gz) => {
          const tileX = (gx - 2) * 1.66;
          const tileZ = -0.8 + (gz - 2) * 1.5;
          const color = TILE_PALETTE[(gx + gz) % TILE_PALETTE.length];
          return (
            <mesh key={`tile-${gx}-${gz}`} position={[tileX, 0.066, tileZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.5, 1.34]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.28}
                roughness={0.35}
              />
            </mesh>
          );
        })
      )}

      {/* Center Circular Illuminated Club Floor Medallion */}
      <mesh position={[0, 0.072, -0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.85, 36]} />
        <meshStandardMaterial color="#64d2ff" emissive="#3bbcff" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0.072, -0.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.05, 32]} />
        <meshStandardMaterial color="#ffd166" emissive="#ffb703" emissiveIntensity={1.2} />
      </mesh>

      {/* =========================================================
          DETAILED DJ BOOTH + ANIMATED DJ CHARACTER
      ========================================================= */}
      <group position={[0, 0, -5.9]} name="clubDjBooth">
        {/* Back Neon Wall + LED Acoustic Diamond Art */}
        <mesh position={[0, 2.7, -0.9]}>
          <boxGeometry args={[16.5, 5.6, 0.35]} />
          <meshStandardMaterial color="#231447" roughness={0.82} />
        </mesh>

        {/* Elevated DJ Riser Stage */}
        <mesh position={[0, 0.18, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 0.36, 2.1]} />
          <meshStandardMaterial color="#2f1e59" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.04, 1.27]}>
          <boxGeometry args={[5.24, 0.06, 0.04]} />
          <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={1.6} />
        </mesh>

        {/* Double Neon Stage Arch Rings */}
        <mesh position={[0, 2.55, -0.45]}>
          <torusGeometry args={[3.15, 0.11, 10, 36, Math.PI]} />
          <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={1.85} />
        </mesh>
        <mesh position={[0, 2.55, -0.52]}>
          <torusGeometry args={[3.55, 0.08, 10, 36, Math.PI]} />
          <meshStandardMaterial color="#64d2ff" emissive="#3bbcff" emissiveIntensity={1.7} />
        </mesh>

        {/* DJ Booth Console */}
        <mesh position={[0, 0.92, 0.62]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.12, 0.88]} />
          <meshStandardMaterial color="#362263" roughness={0.42} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.95, 1.07]}>
          <boxGeometry args={[3.45, 0.12, 0.04]} />
          <meshStandardMaterial color="#5ce1ff" emissive="#42d4ff" emissiveIntensity={2.0} />
        </mesh>

        {/* Twin Spinning Turntables + Central Mixer & Glowing DJ Laptop */}
        {[-0.95, 0.95].map((tx, i) => (
          <group key={i} position={[tx, 1.5, 0.62]}>
            <mesh>
              <cylinderGeometry args={[0.32, 0.34, 0.05, 16]} />
              <meshStandardMaterial color="#1d162c" roughness={0.35} />
            </mesh>
            <mesh ref={i === 0 ? turntableLeftRef : turntableRightRef} position={[0, 0.032, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.02, 16]} />
              <meshStandardMaterial
                color={i === 0 ? '#ff6ec7' : '#64d2ff'}
                emissive={i === 0 ? '#ff6ec7' : '#64d2ff'}
                emissiveIntensity={0.6}
              />
            </mesh>
          </group>
        ))}
        {/* Center DJ Laptop Screen */}
        <mesh position={[0, 1.65, 0.56]} rotation={[0.28, 0, 0]}>
          <boxGeometry args={[0.56, 0.36, 0.04]} />
          <meshStandardMaterial color="#9bf6ff" emissive="#48cae4" emissiveIntensity={1.2} />
        </mesh>

        {/* Animated DJ NPC Standing Behind Console */}
        <group position={[0, 0.36, -0.05]} rotation={[0, 0, 0]} name="clubDjCharacter">
          <Character
            modelPath="/models/characters/witness_04.glb"
            animationState="dj_mix"
            guestAccentColor="#64d2ff"
            scale={0.98}
          />
          <Html position={[0, 2.38, 0]} center zIndexRange={[8, 0]}>
            <div className="px-2 py-0.5 rounded-full bg-[#1d133b]/90 border border-[#64d2ff]/70 text-[#9bf6ff] text-[9px] font-mono font-bold whitespace-nowrap pointer-events-none">
              ♫ LIVE DJ
            </div>
          </Html>
        </group>

        {/* Equalizer Backdrop Bars */}
        {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((bx, i) => (
          <mesh
            key={`eq-${i}`}
            ref={(el) => {
              eqRefs.current[i] = el;
            }}
            position={[bx, 2.1, -0.5]}
          >
            <boxGeometry args={[0.36, 0.65, 0.14]} />
            <meshStandardMaterial
              color={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissive={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissiveIntensity={1.4}
            />
          </mesh>
        ))}

        {/* Twin Speaker Stacks */}
        {[-3.25, 3.25].map((sx, idx) => (
          <group key={idx} position={[sx, 1.15, 0.05]}>
            <mesh castShadow>
              <boxGeometry args={[1.05, 2.3, 0.9]} />
              <meshStandardMaterial color="#1f153a" roughness={0.65} />
            </mesh>
            <mesh position={[0, 0.5, 0.46]}>
              <cylinderGeometry args={[0.3, 0.3, 0.04, 16]} />
              <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={0.65} />
            </mesh>
            <mesh position={[0, -0.38, 0.46]}>
              <cylinderGeometry args={[0.36, 0.36, 0.04, 16]} />
              <meshStandardMaterial color="#64d2ff" emissive="#42c8ff" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =========================================================
          WEST WING: STYLISH BAR COUNTER WITH BACKLIT SHELVES & DRINKS
      ========================================================= */}
      <group position={[-6.8, 0, -1.6]} name="clubBarArea">
        {/* West Wall + Glowing LED Strips */}
        <mesh position={[-1.1, 2.6, 0]}>
          <boxGeometry args={[0.35, 5.4, 18]} />
          <meshStandardMaterial color="#25164a" roughness={0.85} />
        </mesh>
        {[-3.5, 0, 3.5].map((bz, j) => (
          <mesh key={j} position={[-0.88, 2.6, bz]}>
            <boxGeometry args={[0.06, 2.4, 0.12]} />
            <meshStandardMaterial color="#64d2ff" emissive="#3bbcff" emissiveIntensity={1.5} />
          </mesh>
        ))}

        {/* Back-Bar Illuminated Shelf & Colored Glass Bottles */}
        <mesh position={[-0.55, 1.35, 0]} castShadow>
          <boxGeometry args={[0.55, 2.5, 4.2]} />
          <meshStandardMaterial color="#2b1b4e" roughness={0.6} />
        </mesh>
        {[1.15, 1.85].map((sy, r) => (
          <group key={r} position={[-0.38, sy, 0]}>
            {[-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map((bz, b) => (
              <mesh key={b} position={[0, 0.16, bz]}>
                <cylinderGeometry args={[0.06, 0.075, 0.32, 8]} />
                <meshStandardMaterial
                  color={TILE_PALETTE[(b + r) % TILE_PALETTE.length]}
                  emissive={TILE_PALETTE[(b + r) % TILE_PALETTE.length]}
                  emissiveIntensity={0.5}
                  roughness={0.2}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Bar Counter & Cyan Under-Glow Strip */}
        <mesh position={[0.95, 0.58, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 1.15, 4.4]} />
          <meshStandardMaterial color="#34205e" roughness={0.45} />
        </mesh>
        <mesh position={[0.95, 1.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.08, 4.55]} />
          <meshStandardMaterial color="#e8dff5" roughness={0.28} />
        </mesh>
        <mesh position={[1.4, 0.95, 0]}>
          <boxGeometry args={[0.04, 0.08, 4.2]} />
          <meshStandardMaterial color="#5ce1ff" emissive="#42d4ff" emissiveIntensity={1.8} />
        </mesh>

        {/* Shaker + Mocktail Glasses on Bar Top */}
        <mesh position={[1.02, 1.32, -0.8]}>
          <cylinderGeometry args={[0.06, 0.05, 0.22, 10]} />
          <meshStandardMaterial color="#dadde4" metalness={0.8} roughness={0.2} />
        </mesh>
        {[-0.2, 0.4, 1.1].map((gz, i) => (
          <mesh key={i} position={[0.98, 1.29, gz]}>
            <cylinderGeometry args={[0.055, 0.035, 0.14, 10]} />
            <meshStandardMaterial
              color={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissive={TILE_PALETTE[i % TILE_PALETTE.length]}
              emissiveIntensity={0.55}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}

        {/* Barstools */}
        {[-1.5, 0.0, 1.5].map((sz, i) => (
          <group key={i} position={[1.9, 0, sz]}>
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.04, 0.06, 0.72, 8]} />
              <meshStandardMaterial color="#c5a059" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.74, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.22, 0.09, 12]} />
              <meshStandardMaterial color="#d86fa6" roughness={0.75} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =========================================================
          EAST WING: PLUSH VIP LOUNGE BOOTHS & LED WALL ART
      ========================================================= */}
      <group position={[6.8, 0, -1.4]} name="clubVipLoungeArea">
        <mesh position={[1.1, 2.6, 0]}>
          <boxGeometry args={[0.35, 5.4, 18]} />
          <meshStandardMaterial color="#25164a" roughness={0.85} />
        </mesh>
        {[-3.5, 0, 3.5].map((bz, j) => (
          <mesh key={j} position={[0.88, 2.6, bz]}>
            <boxGeometry args={[0.06, 2.4, 0.12]} />
            <meshStandardMaterial color="#ff77c8" emissive="#ff52b8" emissiveIntensity={1.5} />
          </mesh>
        ))}

        {/* Two Velvet VIP Lounge Sofas + Glowing Cocktail Tables */}
        {[-1.8, 1.8].map((lz, idx) => (
          <group key={idx} position={[-0.2, 0, lz]}>
            <mesh position={[0.35, 0.36, 0]} castShadow>
              <boxGeometry args={[1.1, 0.65, 2.5]} />
              <meshStandardMaterial color="#582c85" roughness={0.8} />
            </mesh>
            <mesh position={[0.78, 0.78, 0]} castShadow>
              <boxGeometry args={[0.24, 0.85, 2.5]} />
              <meshStandardMaterial color="#421d68" roughness={0.8} />
            </mesh>
            {/* Cocktail Table & Glow Lamp */}
            <mesh position={[-0.7, 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.45, 0.36, 0.06, 14]} />
              <meshStandardMaterial color="#2f1c52" roughness={0.4} />
            </mesh>
            <mesh position={[-0.7, 0.47, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.12, 10]} />
              <meshStandardMaterial
                color={idx === 0 ? '#ff85c8' : '#64d2ff'}
                emissive={idx === 0 ? '#ff61b8' : '#3bbcff'}
                emissiveIntensity={1.5}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* =========================================================
          DISCO MIRROR BALL, SWEEPING SPOTLIGHTS & CONFETTI SPARKLES
      ========================================================= */}
      <mesh position={[0, 5.0, -0.8]}>
        <cylinderGeometry args={[0.03, 0.03, 1.4, 8]} />
        <meshStandardMaterial color="#d0d7ec" metalness={0.8} />
      </mesh>
      <mesh ref={discoBallRef} position={[0, 4.3, -0.8]}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#eef2ff" metalness={0.9} roughness={0.12} flatShading />
      </mesh>

      <group ref={spotPinkRef} position={[-2.8, 5.2, -1.6]}>
        <mesh position={[0, -2.55, 0]}>
          <coneGeometry args={[2.0, 5.3, 16, 1, true]} />
          <meshBasicMaterial color="#ff6ec7" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
      <group ref={spotBlueRef} position={[2.8, 5.2, -1.6]}>
        <mesh position={[0, -2.55, 0]}>
          <coneGeometry args={[2.0, 5.3, 16, 1, true]} />
          <meshBasicMaterial color="#58c7ff" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>

      <DreiSparkles count={45} scale={[11, 4.8, 9]} size={3.0} speed={0.5} color="#ffb3ec" />
      <DreiSparkles count={28} scale={[10, 4.2, 8.5]} size={2.6} speed={0.42} color="#8ae3ff" />

      {/* =========================================================
          DECORATIVE BACKGROUND PARTY GUESTS (Secondary NPCs, No Witnesses)
      ========================================================= */}
      {BACKGROUND_CLUB_GUESTS.map((guest) => (
        <group key={guest.id} position={guest.pos} rotation={[0, guest.rotY, 0]} name={guest.id}>
          <Character
            modelPath={guest.modelUrl}
            animationState={guest.anim}
            guestAccentColor={guest.color}
            scale={0.94}
          />
        </group>
      ))}

      {/* =========================================================
          ALL 6 SHARED WITNESS FRIENDS IN NATURAL PARTY GROUPS
      ========================================================= */}
      {FRIEND_DANCE_SLOTS.map((slot) => {
        const w = WITNESS_NPCS[slot.witnessIdx];
        if (!w) return null;
        const isSakshiTwirlLead = !isYesEnding && isSpinningWithPartner && w.shortName === 'Sakshi';
        return (
          <group
            key={w.id}
            ref={w.shortName === 'Sakshi' ? sakshiRef : undefined}
            position={slot.pos}
            rotation={[0, slot.rotY, 0]}
            name={`club-friend-${w.shortName.toLowerCase()}`}
          >
            <Character
              modelPath={w.modelUrl}
              animationState={isSakshiTwirlLead ? 'dance_twirl_lead' : slot.danceAnim}
              heldProp="none"
            />
            <Html position={[0, 2.38, 0]} center zIndexRange={[8, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-[#1d133b]/90 border border-[#ff77c8]/65 text-[#faf6f0] text-[9px] font-mono font-bold whitespace-nowrap pointer-events-none shadow-md flex items-center space-x-1">
                <span className="text-[#ffd166]">{slot.emote}</span>
                <span>{w.shortName}</span>
              </div>
            </Html>
          </group>
        );
      })}

      {/* =========================================================
          PLAYABLE PLAYER GIRL + (YES ENDING ONLY) MYSTERY MAN
          NO ENDING STRICTLY EXCLUDES MYSTERY MAN COMPLETELY
      ========================================================= */}
      <PlayerController
        spawnKey={`club-${endingOutcome}`}
        initialPosition={[isYesEnding ? 0.72 : 0, 0, 2.8]}
        initialRotationY={isYesEnding ? Math.PI - 0.22 : Math.PI}
        bounds={CLUB_FLOOR_BOUNDS}
        obstacles={clubObstacles}
        enableRoomStations={false}
        isControlLocked={isIntroLocked}
        cinematicCameraRef={cinematicCamRef}
        scriptedMoveRef={scriptedPlayerRef}
        externalPosRef={playerPosRef}
        idleAnimState={introPhase === 'party' ? playerDanceMove : 'idle'}
        characterVariation={isYesEnding ? 'girl_prom_dress' : 'girl_investigator'}
      />

      {isYesEnding && (
        <group
          ref={mysteryManRef}
          position={[-0.78, 0, -0.45]}
          rotation={[0, 0.58, 0]}
          name="clubMysteryMan"
        >
          <Character
            modelPath="/models/characters/player_investigator.glb"
            characterVariation="boy_formal_suit"
            animationState={isSpinningWithPartner ? 'dance_twirl_lead' : 'dance_partner'}
          />
        </group>
      )}
    </group>
  );
};
