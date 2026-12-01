import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';
import { PlayerController } from './PlayerController';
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
  minX: -7.5,
  maxX: 7.5,
  minZ: -6.5,
  maxZ: 6.5,
};

const OVERLOOK_OBSTACLES: RoomObstacle[] = [
  // Parked convertible car on South-West edge of overlook
  { id: 'parked-car', kind: 'box', minX: -6.4, maxX: -3.2, minZ: 1.5, maxZ: 5.5 },
  // Colleague waiting near flower arch
  { id: 'colleague-arch', kind: 'circle', x: 0, z: -3.2, radius: 0.65 },
  // Flower arch posts
  { id: 'arch-left', kind: 'circle', x: -1.8, z: -4.2, radius: 0.4 },
  { id: 'arch-right', kind: 'circle', x: 1.8, z: -4.2, radius: 0.4 },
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

  // Reset colleague start pos whenever walking step begins
  React.useEffect(() => {
    if (mode === 'proposal' && proposalStep === 'walking') {
      colleaguePos.current.set(2.4, 0, -3.6);
      hasReportedArrival.current = false;
      if (colleagueGroupRef.current) {
        colleagueGroupRef.current.position.copy(colleaguePos.current);
      }
    }
  }, [mode, proposalStep]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (mode === 'identity_reveal') {
      // Gentle cinematic sunset orbit around the reveal pair
      const orbitAngle = Math.sin(t * 0.25) * 0.35;
      camTarget.current.set(2.8 + orbitAngle * 1.4, 2.1, 2.2);
      lookTarget.current.set(0, 1.25, -1.2);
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
        colleagueGroupRef.current.position.set(stopTargetX, 0, stopTargetZ);
        colleagueGroupRef.current.rotation.y = 0;
      }

      // Romantic medium-close two-shot framing both characters against the sunset ocean
      const camPos: [number, number, number] =
        proposalStep === 'kneeling' ? [2.15, 1.5, 1.15] : [2.8, 1.95, 1.5];
      camTarget.current.set(...camPos);
      lookTarget.current.set(0, 1.05, -0.75);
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
      playerAnim = 'celebrate';
      playerProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
    } else if (proposalStep === 'not_yet') {
      colleagueAnim = 'talk';
      colleagueProp = useAltBouquet ? 'alt_bouquet' : 'bouquet';
    } else if (proposalStep === 'declined') {
      colleagueAnim = 'talk';
      colleagueProp = 'none';
    }
  } else if (mode === 'proposal_declined_ending') {
    colleagueAnim = 'wave';
    playerAnim = 'idle';
  }

  return (
    <group name="scenicOverlookScene">
      {/* Golden-Hour Sky & Atmosphere */}
      <color attach="background" args={['#f6b88d']} />
      <fog attach="fog" args={['#f6be98', 16, 60]} />

      <ambientLight intensity={proposalStep === 'accepted' ? 0.9 : 0.72} color="#ffebd4" />
      <hemisphereLight color="#ffd6a8" groundColor="#785947" intensity={0.75} />
      <directionalLight
        position={[0, 9, -22]}
        intensity={proposalStep === 'accepted' ? 2.1 : 1.65}
        color="#ffc47a"
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* Extra romantic warm glow when proposal accepted */}
      {proposalStep === 'accepted' && (
        <pointLight position={[0, 2.4, -0.8]} intensity={3.5} distance={10} color="#ffe08a" />
      )}

      {/* Horizon Sunset Sun Sphere & Shimmering Ocean */}
      <mesh position={[0, 5.2, -38]}>
        <sphereGeometry args={[5.5, 24, 24]} />
        <meshBasicMaterial color="#ffe59e" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.5, -24]}>
        <planeGeometry args={[120, 60]} />
        <meshStandardMaterial color="#d98773" roughness={0.3} metalness={0.3} />
      </mesh>

      {/* Cliff Overlook Stone Terrace Platform */}
      <mesh position={[0, -1.0, 0]} receiveShadow>
        <boxGeometry args={[17, 2.0, 15]} />
        <meshStandardMaterial color="#8c7b6b" roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[16.2, 14.2]} />
        <meshStandardMaterial color="#ebdccb" roughness={0.85} />
      </mesh>

      {/* Scenic Wooden/Stone Railing along North Ocean Edge */}
      <group position={[0, 0, -6.9]}>
        {[-6.5, -4.0, -1.5, 1.5, 4.0, 6.5].map((rx, i) => (
          <mesh key={i} position={[rx, 0.55, 0]} castShadow>
            <boxGeometry args={[0.25, 1.1, 0.25]} />
            <meshStandardMaterial color="#6e4b35" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 1.05, 0]} castShadow>
          <boxGeometry args={[14.0, 0.14, 0.22]} />
          <meshStandardMaterial color="#7d563c" roughness={0.75} />
        </mesh>
      </group>

      {/* Glowing Flower Archway on the Overlook Terrace */}
      <group position={[0, 0, -4.2]}>
        {[-1.8, 1.8].map((ax, i) => (
          <mesh key={i} position={[ax, 1.65, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 3.3, 8]} />
            <meshStandardMaterial color="#593a28" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, 3.3, 0]} castShadow>
          <boxGeometry args={[3.9, 0.22, 0.24]} />
          <meshStandardMaterial color="#593a28" roughness={0.8} />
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

      {/* Wildflower Bushes Framing the Terrace */}
      {[
        [-5.2, -5.0],
        [-6.2, -3.5],
        [5.4, -5.2],
        [6.1, -2.8],
        [5.8, 3.5],
      ].map(([wx, wz], idx) => (
        <group key={idx} position={[wx, 0, wz]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <dodecahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color="#5c8252" roughness={0.88} />
          </mesh>
          <mesh position={[0.14, 0.45, 0.12]}>
            <dodecahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#f295a2' : '#ffd573'} />
          </mesh>
        </group>
      ))}

      {/* Parked Convertible Car behind them (South-West edge) */}
      <group position={[-4.8, 0, 3.5]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.6, 4.0]} />
          <meshStandardMaterial color="#c96b59" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.9, -0.2]} castShadow>
          <boxGeometry args={[1.65, 0.25, 1.4]} />
          <meshStandardMaterial color="#ebdccb" roughness={0.8} />
        </mesh>
      </group>

      {/* Ambient Floating Golden Sparkles (extra intense during acceptance!) */}
      <DreiSparkles
        count={proposalStep === 'accepted' ? 120 : 45}
        scale={[12, 4.5, 10]}
        size={proposalStep === 'accepted' ? 5 : 2.5}
        speed={proposalStep === 'accepted' ? 0.9 : 0.35}
        color={proposalStep === 'accepted' ? '#ff9ebb' : '#ffe082'}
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
              tintVariant="colleague"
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
            position={mode === 'identity_reveal' ? [0.7, 0, -0.8] : [0, 0, 0.3]}
            rotation={[0, mode === 'identity_reveal' ? -Math.PI * 0.78 : Math.PI, 0]}
          >
            <Character
              modelPath="/models/characters/player_investigator.glb"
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
              tintVariant="colleague"
              animationState={colleagueAnim}
              heldProp={colleagueProp}
            />
          </group>
        </>
      )}
    </group>
  );
};
