import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Character } from './Character';
import type {
  AnimationState,
  NearbyTarget,
  RoomBounds,
  RoomObstacle,
} from '../../types/game';
import { resolveMovementCollisions } from '../../utils/gameCollision';

const COMPANION_RADIUS = 0.44;
const MIN_PLAYER_SEPARATION = 0.96;

interface CompanionControllerProps {
  mode: 'hallway' | 'room';
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerRotRef: React.MutableRefObject<number>;
  companionPosRef: React.MutableRefObject<THREE.Vector3>;
  initialPosition: [number, number, number];
  initialRotationY?: number;
  bounds: RoomBounds;
  obstacles: RoomObstacle[];
  nearbyTarget?: NearbyTarget | null;
  activeOverlay?: string;
  isConversationActive?: boolean;
  isControlLocked?: boolean;
  puzzleSolved?: boolean;
  hallwayStage?: 'establishing' | 'walk_and_talk' | 'door_opening';
  isHallwaySpeaking?: boolean;
  hallwayDoorReady?: boolean;
  isHighlighted?: boolean;
  showLabel?: boolean;
  onSelectCompanion?: () => void;
}

export const CompanionController: React.FC<CompanionControllerProps> = ({
  mode,
  playerPosRef,
  playerRotRef,
  companionPosRef,
  initialPosition,
  initialRotationY = Math.PI,
  bounds,
  obstacles,
  nearbyTarget = null,
  activeOverlay = 'none',
  isConversationActive = false,
  isControlLocked = false,
  puzzleSolved = false,
  hallwayStage = 'walk_and_talk',
  isHallwaySpeaking = false,
  hallwayDoorReady = false,
  isHighlighted = false,
  showLabel = true,
  onSelectCompanion,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const posRef = useRef(new THREE.Vector3(...initialPosition));
  const rotYRef = useRef(initialRotationY);
  const prevPlayerPosRef = useRef(new THREE.Vector3(...initialPosition));
  const smoothedPlayerSpeedRef = useRef(0);
  const headLookOffsetRef = useRef(0);
  const glanceClockRef = useRef(0);
  const [animState, setAnimState] = useState<AnimationState>('idle');
  const lastAnimRef = useRef<AnimationState>('idle');
  const isWalkingRef = useRef(false);
  const stopHoldTimerRef = useRef(0);

  // Sync reset on scene/spawn change
  useEffect(() => {
    posRef.current.set(...initialPosition);
    rotYRef.current = initialRotationY;
    companionPosRef.current.set(...initialPosition);
    prevPlayerPosRef.current.copy(playerPosRef.current);
    isWalkingRef.current = false;
    stopHoldTimerRef.current = 0;
    if (groupRef.current) {
      groupRef.current.position.set(...initialPosition);
      groupRef.current.rotation.y = initialRotationY;
    }
  }, [
    initialPosition[0],
    initialPosition[1],
    initialPosition[2],
    initialRotationY,
    companionPosRef,
    playerPosRef,
  ]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const pRot = playerRotRef.current;

    const playerMoveDist = Math.hypot(
      px - prevPlayerPosRef.current.x,
      pz - prevPlayerPosRef.current.z
    );
    const playerSpeed = delta > 0.0001 ? playerMoveDist / delta : 0;
    smoothedPlayerSpeedRef.current = THREE.MathUtils.lerp(
      smoothedPlayerSpeedRef.current,
      playerSpeed,
      Math.min(1, delta * 9)
    );
    const isPlayerMoving = playerSpeed > 0.28;
    prevPlayerPosRef.current.set(px, 0, pz);
    glanceClockRef.current += delta;

    const cx = posRef.current.x;
    const cz = posRef.current.z;
    const distToPlayer = Math.hypot(px - cx, pz - cz);

    // Pause follow behavior cleanly during dedicated cinematics or partner chat
    const pauseFollowForDialogue =
      isConversationActive || activeOverlay === 'colleague';

    let targetX = cx;
    let targetZ = cz;
    let focusLookTarget: [number, number] | null = null;
    let contextTag = 'follow';

    if (mode === 'hallway') {
      if (hallwayStage === 'door_opening') {
        // Step aside calmly beside the swinging door framing the studio entrance
        targetX = 1.42;
        targetZ = -10.85;
        focusLookTarget = [0, -13.0];
        contextTag = 'hallway_door_open';
      } else if (hallwayDoorReady || pz <= -9.4) {
        // Slow down and wait neatly beside the Investigation Studio door
        targetX = 1.18;
        targetZ = -10.55;
        focusLookTarget = [px, pz];
        contextTag = 'hallway_door';
      } else {
        // Side-by-side hallway formation: never stride far ahead while player stands still
        targetX = Math.max(-1.45, Math.min(1.58, px + 1.08));
        targetZ = Math.max(bounds.minZ + 1.4, pz - 0.04);
        contextTag = 'hallway_walk';
      }
    } else if (pauseFollowForDialogue) {
      // Hold still during partner alert / colleague dialogue and face the Detective
      targetX = cx;
      targetZ = cz;
      focusLookTarget = [px, pz];
      contextTag = 'conversation';
    } else if (
      activeOverlay === 'witness' ||
      activeOverlay === 'witness_desk' ||
      activeOverlay === 'scrapbook' ||
      activeOverlay === 'evidence_board'
    ) {
      // Stay respectfully beside the player facing the inspected station/witness
      const lookPoint = nearbyTarget?.focusPosition ?? [px, 1.3, pz - 1.5];
      const dxLook = lookPoint[0] - px;
      const dzLook = lookPoint[2] - pz;
      const lookLen = Math.hypot(dxLook, dzLook) || 1;
      const perpX = -dzLook / lookLen;
      const perpZ = dxLook / lookLen;
      targetX = px + perpX * 1.12 - (dxLook / lookLen) * 0.28;
      targetZ = pz + perpZ * 1.12 - (dzLook / lookLen) * 0.28;
      focusLookTarget = [lookPoint[0], lookPoint[2]];
      contextTag = `inspect_${activeOverlay}`;
    } else if (isControlLocked) {
      // Other cutscene lock: stay put
      targetX = cx;
      targetZ = cz;
      contextTag = 'locked';
    } else if (nearbyTarget && nearbyTarget.type !== 'colleague') {
      // Contextual witness/station reaction: stand slightly flanking station alongside Detective
      const tx = nearbyTarget.focusPosition[0];
      const tz = nearbyTarget.focusPosition[2];
      const dxT = tx - px;
      const dzT = tz - pz;
      const lenT = Math.hypot(dxT, dzT) || 1;
      const rightX = -dzT / lenT;
      const rightZ = dxT / lenT;
      targetX = px + rightX * 1.08 - (dxT / lenT) * 0.3;
      targetZ = pz + rightZ * 1.08 - (dzT / lenT) * 0.3;
      focusLookTarget = [tx, tz];
      contextTag = `react_${nearbyTarget.type}`;
    } else {
      // Standard smooth shoulder follow slightly behind-right relative to player's facing yaw
      const forwardX = Math.sin(pRot);
      const forwardZ = Math.cos(pRot);
      const rightX = Math.cos(pRot);
      const rightZ = -Math.sin(pRot);
      targetX = px - forwardX * 0.95 + rightX * 1.05;
      targetZ = pz - forwardZ * 0.95 + rightZ * 1.05;
      contextTag = 'follow';
    }

    // Clamp target inside bounds
    targetX = Math.max(bounds.minX + COMPANION_RADIUS + 0.2, Math.min(bounds.maxX - COMPANION_RADIUS - 0.2, targetX));
    targetZ = Math.max(bounds.minZ + COMPANION_RADIUS + 0.2, Math.min(bounds.maxZ - COMPANION_RADIUS - 0.2, targetZ));

    const toTargetX = targetX - cx;
    const toTargetZ = targetZ - cz;
    const distToTarget = Math.hypot(toTargetX, toTargetZ);

    // Deadband hysteresis prevents jitter when player stands still
    const startThreshold = mode === 'hallway' ? (hallwayStage === 'door_opening' ? 0.14 : 0.24) : isPlayerMoving ? 0.35 : 0.72;
    const stopThreshold = mode === 'hallway' ? 0.12 : 0.32;
    const allowCompanionWalk =
      mode === 'hallway'
        ? hallwayStage === 'door_opening' || !isControlLocked || hallwayStage === 'establishing'
        : !pauseFollowForDialogue && !isControlLocked;

    if (allowCompanionWalk && !pauseFollowForDialogue) {
      if (mode === 'hallway' && hallwayStage === 'walk_and_talk' && !isPlayerMoving && !hallwayDoorReady && pz > -9.4 && distToTarget < 0.55) {
        // Stop cleanly whenever she stops in the hallway
        isWalkingRef.current = false;
      } else if (isWalkingRef.current) {
        if (distToTarget <= stopThreshold && !isPlayerMoving) {
          stopHoldTimerRef.current += delta;
          if (stopHoldTimerRef.current > 0.08) {
            isWalkingRef.current = false;
          }
        } else {
          stopHoldTimerRef.current = 0;
        }
      } else if (distToTarget > startThreshold) {
        isWalkingRef.current = true;
        stopHoldTimerRef.current = 0;
      }
    } else {
      isWalkingRef.current = false;
    }

    let movedThisFrame = false;

    if (isWalkingRef.current && distToTarget > 0.04) {
      const dirX = toTargetX / distToTarget;
      const dirZ = toTargetZ / distToTarget;

      // Match her speed smoothly in hallway walk-and-talk; catch up cleanly if lagging behind
      const matchedHallwaySpeed =
        hallwayStage === 'door_opening'
          ? 2.2
          : distToTarget > 2.0
          ? 5.8
          : isPlayerMoving
          ? Math.max(1.2, Math.min(6.9, smoothedPlayerSpeedRef.current * 0.96 + distToTarget * 1.4))
          : Math.min(2.4, distToTarget * 2.4);

      const desiredSpeed =
        mode === 'hallway'
          ? matchedHallwaySpeed
          : distToTarget > 2.8 || playerSpeed > 5.2
          ? 5.6
          : 3.45;

      const step = Math.min(distToTarget, desiredSpeed * delta);
      let nextX = cx + dirX * step;
      let nextZ = cz + dirZ * step;

      // Personal-space separation from Player so he never clips through her
      const pDx = nextX - px;
      const pDz = nextZ - pz;
      const pDist = Math.hypot(pDx, pDz);
      if (pDist < MIN_PLAYER_SEPARATION) {
        const pushNx = pDist > 0.001 ? pDx / pDist : 1;
        const pushNz = pDist > 0.001 ? pDz / pDist : 0;
        nextX = px + pushNx * MIN_PLAYER_SEPARATION;
        nextZ = pz + pushNz * MIN_PLAYER_SEPARATION;
      }

      // Resolve walls, furniture, and witness NPC collisions
      const resolved = resolveMovementCollisions(
        nextX,
        nextZ,
        COMPANION_RADIUS,
        bounds,
        obstacles
      );

      // Re-verify safe separation after collision slide
      const afterDx = resolved.x - px;
      const afterDz = resolved.z - pz;
      const afterDist = Math.hypot(afterDx, afterDz);
      if (afterDist < MIN_PLAYER_SEPARATION - 0.06) {
        const fallback = resolveMovementCollisions(
          cx,
          cz,
          COMPANION_RADIUS,
          bounds,
          obstacles
        );
        posRef.current.x = fallback.x;
        posRef.current.z = fallback.z;
      } else {
        const moveDelta = Math.hypot(resolved.x - cx, resolved.z - cz);
        movedThisFrame = moveDelta > 0.004;
        posRef.current.x = resolved.x;
        posRef.current.z = resolved.z;

        if (movedThisFrame) {
          const walkYaw = Math.atan2(resolved.x - cx, resolved.z - cz);
          let diff = walkYaw - rotYRef.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          rotYRef.current += diff * Math.min(1, delta * 11);
        }
      }
    } else if (distToPlayer < MIN_PLAYER_SEPARATION - 0.08 && !pauseFollowForDialogue) {
      // Gentle yield if player walked close into personal space
      const pDx = cx - px;
      const pDz = cz - pz;
      const pDist = Math.hypot(pDx, pDz) || 0.001;
      const pushed = resolveMovementCollisions(
        px + (pDx / pDist) * MIN_PLAYER_SEPARATION,
        pz + (pDz / pDist) * MIN_PLAYER_SEPARATION,
        COMPANION_RADIUS,
        bounds,
        obstacles
      );
      posRef.current.x = pushed.x;
      posRef.current.z = pushed.z;
    }

    // Smooth idle facing: face witness/station when reacting, or face the player when standing/talking nearby
    if (!movedThisFrame) {
      let desiredYaw = rotYRef.current;
      if (focusLookTarget) {
        desiredYaw = Math.atan2(focusLookTarget[0] - posRef.current.x, focusLookTarget[1] - posRef.current.z);
      } else if (mode === 'hallway' && !isPlayerMoving) {
        desiredYaw = Math.atan2(px - posRef.current.x, pz - posRef.current.z);
      } else if (distToPlayer < 3.2) {
        desiredYaw = Math.atan2(px - posRef.current.x, pz - posRef.current.z);
      }
      let diff = desiredYaw - rotYRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rotYRef.current += diff * Math.min(1, delta * 7.5);
    }

    // Natural head turns: glance toward her periodically while briefing in hallway, look forward while striding
    let desiredHeadOffset = 0;
    if (mode === 'hallway' && hallwayStage !== 'door_opening' && !hallwayDoorReady && pz > -9.4) {
      const yawToPlayer = Math.atan2(px - posRef.current.x, pz - posRef.current.z);
      let relYaw = yawToPlayer - rotYRef.current;
      while (relYaw > Math.PI) relYaw -= Math.PI * 2;
      while (relYaw < -Math.PI) relYaw += Math.PI * 2;
      const clampedGlance = Math.max(-0.56, Math.min(0.56, relYaw));
      const glanceWave = Math.sin(glanceClockRef.current * 1.25);
      if (!movedThisFrame || (isHallwaySpeaking && glanceWave > 0.12)) {
        desiredHeadOffset = clampedGlance * (movedThisFrame ? 0.85 : 0.45);
      }
    }
    headLookOffsetRef.current = THREE.MathUtils.lerp(
      headLookOffsetRef.current,
      desiredHeadOffset,
      Math.min(1, delta * 5.0)
    );

    // Mutate Three.js group & shared ref directly
    companionPosRef.current.copy(posRef.current);
    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = rotYRef.current;
    }

    // Determine synchronized animation state cleanly
    let desiredAnim: AnimationState = 'idle';
    if (pauseFollowForDialogue) {
      desiredAnim = 'talk';
    } else if (mode === 'hallway' && hallwayStage === 'door_opening' && !movedThisFrame) {
      desiredAnim = 'wave';
    } else if (movedThisFrame) {
      desiredAnim = distToTarget > 2.8 || playerSpeed > 5.2 ? 'run' : 'walk';
    } else if (mode === 'hallway' && isHallwaySpeaking && !isPlayerMoving) {
      desiredAnim = 'talk';
    } else if (puzzleSolved) {
      desiredAnim = 'wave';
    } else if (
      activeOverlay === 'scrapbook' ||
      activeOverlay === 'evidence_board'
    ) {
      desiredAnim = 'interact';
    } else {
      desiredAnim = 'idle';
    }

    if (desiredAnim !== lastAnimRef.current) {
      lastAnimRef.current = desiredAnim;
      setAnimState(desiredAnim);
    }

    if (typeof window !== 'undefined') {
      (window as unknown as { __COMPANION_DEBUG__?: unknown }).__COMPANION_DEBUG__ = {
        x: Number(posRef.current.x.toFixed(3)),
        z: Number(posRef.current.z.toFixed(3)),
        rotY: Number(rotYRef.current.toFixed(3)),
        distToPlayer: Number(Math.hypot(px - posRef.current.x, pz - posRef.current.z).toFixed(3)),
        anim: lastAnimRef.current,
        context: contextTag,
      };
    }
  });

  const isCompanionNear =
    mode === 'room' && nearbyTarget?.type === 'colleague';

  const labelText =
    mode === 'hallway'
      ? hallwayDoorReady
        ? 'MYSTERY MAN: RIGHT INSIDE'
        : 'MYSTERY MAN'
      : puzzleSolved
      ? 'PARTNER: WAIT—!'
      : 'MYSTERY MAN (PARTNER)';

  return (
    <group
      ref={groupRef}
      name="companionPartner"
      position={initialPosition}
      rotation={[0, initialRotationY, 0]}
    >
      <Character
        modelPath="/models/characters/player_investigator.glb"
        characterVariation="boy_investigator"
        animationState={animState}
        headLookOffsetRef={headLookOffsetRef}
        isHighlighted={isHighlighted || isCompanionNear || puzzleSolved}
        onClick={onSelectCompanion}
        name="MysteryMan"
      />
      {showLabel && (
        <Html position={[0, 2.38, 0]} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={onSelectCompanion}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center space-x-1.5 ${
              puzzleSolved
                ? 'bg-[#d4af37] text-[#38261e] border-2 border-[#8b3a2b] scale-110 animate-pulse'
                : isCompanionNear
                ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-105'
                : 'bg-[#fdfbf7]/95 text-[#38261e] border border-[#3f5b76]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#3f5b76]" />
            <span>{labelText}</span>
            {isCompanionNear && (
              <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded text-[9px] font-black">
                [E]
              </span>
            )}
          </button>
        </Html>
      )}
    </group>
  );
};
