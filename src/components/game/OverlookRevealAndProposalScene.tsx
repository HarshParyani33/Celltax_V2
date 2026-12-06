import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';
import { PlayerController } from './PlayerController';
import { SunsetSeasideBackdrop } from './SunsetSeasideBackdrop';
import type {
  AnimationState,
  HeldPropType,
  NearbyTarget,
  RoomBounds,
  RoomObstacle,
} from '../../types/game';

export type ProposalStep =
  | 'walking'
  | 'kneeling'
  | 'accepted'
  | 'not_yet'
  | 'declined';

interface OverlookRevealAndProposalSceneProps {
  mode: 'identity_reveal' | 'overlook_explore' | 'proposal' | 'proposal_declined_ending';
  proposalStep: ProposalStep;
  useAltBouquet: boolean;
  onWalkArrived?: () => void;
  onStartProposalFromExplore?: () => void;
  onNearTargetChange?: (t: NearbyTarget | null) => void;
}

const OVERLOOK_BOUNDS: RoomBounds = {
  minX: -8.0,
  maxX: 8.0,
  minZ: -6.5,
  maxZ: 6.5,
};

const OVERLOOK_OBSTACLES: RoomObstacle[] = [
  // Parked convertible car on South-West corner of terrace arrival lane
  { id: 'parked-car', kind: 'box', minX: -6.8, maxX: -3.6, minZ: 1.5, maxZ: 5.5 },
  // Colleague waiting near flower arch
  { id: 'colleague-arch', kind: 'circle', x: 0, z: -3.2, radius: 0.65 },
  // Flower arch posts
  { id: 'arch-left', kind: 'circle', x: -1.9, z: -4.4, radius: 0.4 },
  { id: 'arch-right', kind: 'circle', x: 1.9, z: -4.4, radius: 0.4 },
];

export const OverlookRevealAndProposalScene: React.FC<OverlookRevealAndProposalSceneProps> = ({
  mode,
  proposalStep,
  useAltBouquet,
  onWalkArrived,
  onStartProposalFromExplore,
  onNearTargetChange,
}) => {
  const { camera } = useThree();
  const colleagueGroupRef = useRef<THREE.Group>(null);
  const colleaguePos = useRef(new THREE.Vector3(2.2, 0, -3.5));
  const hasReportedArrival = useRef(false);
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  const exploreTargets: NearbyTarget[] = useMemo(
    () => [
      {
        type: 'colleague',
        id: 'overlook-colleague',
        label: 'Speak with Partner by the Arch',
        focusPosition: [0, 1.4, -3.2],
      },
    ],
    []
  );

  const [notYetSubPhase, setNotYetSubPhase] = React.useState<'stand' | 'playful'>('stand');
  const playerGroupRef = useRef<THREE.Group>(null);

  // Reset colleague start pos only on initial walking approach from the arch
  React.useEffect(() => {
    if (mode === 'proposal' && proposalStep === 'walking') {
      colleaguePos.current.set(2.4, 0, -3.6);
      hasReportedArrival.current = false;
      if (colleagueGroupRef.current) {
        colleagueGroupRef.current.position.copy(colleaguePos.current);
      }
    }
  }, [mode, proposalStep]);

  // Brief natural stand-up -> playful reaction during recurring NOT YET loop
  React.useEffect(() => {
    if (proposalStep !== 'not_yet') {
      setNotYetSubPhase('stand');
      return;
    }
    setNotYetSubPhase('stand');
    const id = window.setTimeout(() => setNotYetSubPhase('playful'), 520);
    return () => window.clearTimeout(id);
  }, [proposalStep]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (mode === 'identity_reveal') {
      // Gentle cinematic sunset orbit keeping ocean horizon & glow visible behind both characters
      const orbitAngle = Math.sin(t * 0.22) * 0.24;
      camTarget.current.set(2.35 + orbitAngle * 0.85, 1.72, 1.85);
      lookTarget.current.set(0, 1.24, -1.65);
      camera.position.lerp(camTarget.current, Math.min(1, delta * 3.0));
      camera.lookAt(lookTarget.current);
    } else if (mode === 'proposal' || mode === 'proposal_declined_ending') {
      // Handle Colleague walking towards Investigator before kneeling
      const stopTargetZ = -1.65;
      const stopTargetX = 0;

      if (mode === 'proposal' && proposalStep === 'walking' && colleagueGroupRef.current) {
        const dx = stopTargetX - colleaguePos.current.x;
        const dz = stopTargetZ - colleaguePos.current.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist > 0.08) {
          const speed = 1.9;
          colleaguePos.current.x += (dx / dist) * speed * delta;
          colleaguePos.current.z += (dz / dist) * speed * delta;
          colleagueGroupRef.current.position.copy(colleaguePos.current);
          colleagueGroupRef.current.rotation.y = Math.atan2(dx, dz);
        } else {
          colleaguePos.current.set(stopTargetX, 0, stopTargetZ);
          colleagueGroupRef.current.position.copy(colleaguePos.current);
          colleagueGroupRef.current.rotation.y = 0; // Face +Z toward Investigator at (0, 0, 0.3)
          if (!hasReportedArrival.current) {
            hasReportedArrival.current = true;
            onWalkArrived?.();
          }
        }
      } else if (colleagueGroupRef.current) {
        // After accepted, step slightly closer beside her for happy bouquet handover/celebration
        const acceptOffsetZ = proposalStep === 'accepted' ? -1.05 : stopTargetZ;
        colleagueGroupRef.current.position.x = THREE.MathUtils.lerp(
          colleagueGroupRef.current.position.x,
          stopTargetX,
          Math.min(1, delta * 4.5)
        );
        colleagueGroupRef.current.position.z = THREE.MathUtils.lerp(
          colleagueGroupRef.current.position.z,
          acceptOffsetZ,
          Math.min(1, delta * 4.5)
        );
        colleagueGroupRef.current.rotation.y = 0;
      }

      if (playerGroupRef.current) {
        const targetPz = proposalStep === 'accepted' ? -0.15 : 0.3;
        playerGroupRef.current.position.z = THREE.MathUtils.lerp(
          playerGroupRef.current.position.z,
          targetPz,
          Math.min(1, delta * 4.0)
        );
      }

      // Romantic medium two-shot framing both characters clearly with twilight ocean horizon behind
      const camPos: [number, number, number] =
        proposalStep === 'kneeling' ? [2.15, 1.48, 1.38] : [2.5, 1.82, 1.62];
      camTarget.current.set(...camPos);
      lookTarget.current.set(0, 1.08, -1.55);
      camera.position.lerp(camTarget.current, Math.min(1, delta * 3.2));
      camera.lookAt(lookTarget.current);
    }
  });

  // Determine Colleague animation state and held prop
  let colleagueAnim: AnimationState = 'idle';
  let colleagueProp: HeldPropType = 'none';
  let playerAnim: AnimationState = 'idle';
  let playerProp: HeldPropType = 'none';

  if (mode === 'identity_reveal') {
    colleagueAnim = 'talk';
  } else if (mode === 'proposal') {
    if (proposalStep === 'walking') {
      colleagueAnim = 'walk';
      colleagueProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
    } else if (proposalStep === 'kneeling') {
      colleagueAnim = 'kneel';
      colleagueProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
    } else if (proposalStep === 'accepted') {
      colleagueAnim = 'celebrate';
      colleagueProp = 'none';
      playerAnim = 'dance_bounce';
      playerProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
    } else if (proposalStep === 'not_yet') {
      colleagueAnim = notYetSubPhase === 'stand' ? 'stand_up' : 'talk';
      colleagueProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
      playerAnim = 'idle';
    } else if (proposalStep === 'declined') {
      colleagueAnim = 'stand_up';
      colleagueProp = 'none';
    }
  } else if (mode === 'proposal_declined_ending') {
    colleagueAnim = 'wave';
    colleagueProp = 'none';
    playerAnim = 'idle';
  }

  return (
    <group name="scenicOverlookScene">
      {/* Shared Romantic Pink-Purple Seaside Sunset World */}
      <SunsetSeasideBackdrop celebrateGlow={proposalStep === 'accepted'} />

      {/* Glowing Flower Archway on the Overlook Terrace */}
      <group position={[0, 0.03, -4.4]}>
        {[-1.9, 1.9].map((ax, i) => (
          <group key={i} position={[ax, 0, 0]}>
            <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.38, 0.28, 0.38]} />
              <meshStandardMaterial color="#dfd1c8" roughness={0.82} />
            </mesh>
            <mesh position={[0, 1.72, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.11, 3.2, 8]} />
              <meshStandardMaterial color="#4a3538" roughness={0.68} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 3.32, 0]} castShadow>
          <boxGeometry args={[4.15, 0.18, 0.2]} />
          <meshStandardMaterial color="#4a3538" roughness={0.68} />
        </mesh>
        {/* Warm Floral Garland & Hanging Fairy Bulbs */}
        {[-1.4, -0.7, 0, 0.7, 1.4].map((fx, i) => (
          <group key={i} position={[fx, 3.15, 0.12]}>
            <mesh>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#e07a8b' : '#f2c16b'}
                roughness={0.6}
              />
            </mesh>
            <mesh position={[0, -0.24, 0]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial
                color="#fff3b0"
                emissive="#ffd66b"
                emissiveIntensity={1.8}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Parked Convertible Car behind them (South-West edge) */}
      <group position={[-5.1, 0.03, 3.5]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 0.56, 3.8]} />
          <meshStandardMaterial color="#c96b59" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.85, -0.2]} castShadow>
          <boxGeometry args={[1.6, 0.22, 1.35]} />
          <meshStandardMaterial color="#ebdccb" roughness={0.8} />
        </mesh>
      </group>

      {/* Subtle Dusk Floating Sparkles */}
      <DreiSparkles
        count={proposalStep === 'accepted' ? 85 : 32}
        scale={[12, 4.2, 10]}
        size={proposalStep === 'accepted' ? 4.4 : 2.2}
        speed={proposalStep === 'accepted' ? 0.85 : 0.3}
        color={proposalStep === 'accepted' ? '#ff9ebb' : '#ffd9a6'}
      />

      {/* =========================================================
          CHARACTERS ON THE OVERLOOK
      ========================================================= */}
      {mode === 'overlook_explore' ? (
        <>
          <PlayerController
            initialPosition={[0, 0, 2.2]}
            initialRotationY={Math.PI}
            bounds={OVERLOOK_BOUNDS}
            obstacles={OVERLOOK_OBSTACLES}
            enableRoomStations={false}
            extraTargets={exploreTargets}
            isControlLocked={false}
            onNearTargetChange={onNearTargetChange}
            onInteractTarget={() => onStartProposalFromExplore?.()}
          />
          <group position={[0, 0, -3.2]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="boy_investigator"
              heldProp="bouquet"
              animationState="wave"
              rotation={[0, 0, 0]}
              isHighlighted={true}
              onClick={() => onStartProposalFromExplore?.()}
            />
            <Html position={[0, 2.4, 0]} center>
              <button
                type="button"
                onClick={() => onStartProposalFromExplore?.()}
                className="px-3.5 py-1.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] text-xs font-mono font-bold whitespace-nowrap shadow-lg animate-bounce cursor-pointer"
              >
                PRESS [E] TO APPROACH PARTNER ♥
              </button>
            </Html>
          </group>
        </>
      ) : (
        <>
          {/* Investigator (You) */}
          <group
            ref={playerGroupRef}
            position={mode === 'identity_reveal' ? [0.7, 0, -0.8] : [0, 0, 0.3]}
            rotation={[0, mode === 'identity_reveal' ? -Math.PI * 0.78 : Math.PI, 0]}
          >
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="girl_investigator"
              animationState={playerAnim}
              heldProp={playerProp}
            />
          </group>

          {/* Colleague (My Character) */}
          <group
            ref={colleagueGroupRef}
            position={mode === 'identity_reveal' ? [-0.7, 0, -1.8] : [0, 0, -1.65]}
            rotation={[0, mode === 'identity_reveal' ? 0.45 : 0, 0]}
          >
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="boy_investigator"
              animationState={colleagueAnim}
              heldProp={colleagueProp}
            />
          </group>
        </>
      )}
    </group>
  );
};
