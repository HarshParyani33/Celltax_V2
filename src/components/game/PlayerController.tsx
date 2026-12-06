import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Character } from './Character';
import type {
  AnimationState,
  CharacterVariationId,
  NearbyTarget,
  RoomBounds,
  RoomObstacle,
  WitnessData,
} from '../../types/game';
import {
  COLLEAGUE_POSITION,
  INVESTIGATION_ROOM_BOUNDS,
  INVESTIGATION_ROOM_OBSTACLES,
  STATION_COORDS,
  WITNESS_NPCS,
} from '../../data/witnessGameData';
import { resolveMovementCollisions } from '../../utils/gameCollision';

export interface CameraOverride {
  position: [number, number, number];
  lookAt: [number, number, number];
}

export interface ScriptedPlayerMotion {
  targetX: number;
  targetZ: number;
  speed: number;
  anim: AnimationState;
  rotY?: number;
  bypassBounds?: boolean;
}

interface PlayerControllerProps {
  spawnKey?: string;
  initialPosition?: [number, number, number];
  initialRotationY?: number;
  bounds?: RoomBounds;
  cameraBounds?: RoomBounds;
  obstacles?: RoomObstacle[];
  enableRoomStations?: boolean;
  extraTargets?: NearbyTarget[];
  isControlLocked?: boolean;
  cameraOverride?: CameraOverride | null;
  cinematicCameraRef?: React.MutableRefObject<CameraOverride | null>;
  scriptedMoveRef?: React.MutableRefObject<ScriptedPlayerMotion | null>;
  forcedAnimState?: AnimationState | null;
  idleAnimState?: AnimationState;
  characterVariation?: CharacterVariationId;
  externalPosRef?: React.MutableRefObject<THREE.Vector3>;
  externalRotRef?: React.MutableRefObject<number>;
  companionPosRef?: React.MutableRefObject<THREE.Vector3>;
  puzzleSolved?: boolean;
  onNearTargetChange?: (target: NearbyTarget | null) => void;
  onInteractTarget?: (target: NearbyTarget) => void;
  onPositionUpdate?: (pos: [number, number, number]) => void;
}

const PLAYER_COLLISION_RADIUS = 0.46;

export const PlayerController: React.FC<PlayerControllerProps> = ({
  spawnKey = 'default',
  initialPosition = [0, 0, 1.8],
  initialRotationY = Math.PI,
  bounds = INVESTIGATION_ROOM_BOUNDS,
  cameraBounds,
  obstacles = INVESTIGATION_ROOM_OBSTACLES,
  enableRoomStations = true,
  extraTargets = [],
  isControlLocked = false,
  cameraOverride = null,
  cinematicCameraRef,
  scriptedMoveRef,
  forcedAnimState = null,
  idleAnimState = 'idle',
  characterVariation = 'girl_investigator',
  externalPosRef,
  externalRotRef,
  companionPosRef,
  puzzleSolved = false,
  onNearTargetChange,
  onInteractTarget,
  onPositionUpdate,
}) => {
  const { camera, gl } = useThree();

  // Direct Three.js ref for the rendered player group (mutated inside useFrame)
  const playerGroupRef = useRef<THREE.Group>(null);

  const playerPos = useRef(new THREE.Vector3(...initialPosition));
  const playerRotY = useRef(initialRotationY);
  const [animState, setAnimState] = useState<AnimationState>('idle');
  const lastAnimRef = useRef<AnimationState>('idle');
  const lastReportedTargetKey = useRef<string | null>(null);
  const interactCooldownRef = useRef<number>(0);

  // Reusable vectors inside useFrame to eliminate allocations
  const camTargetVec = useRef(new THREE.Vector3());
  const desiredLookVec = useRef(new THREE.Vector3(initialPosition[0], initialPosition[1] + 1.25, initialPosition[2]));
  const lookTargetVec = useRef(new THREE.Vector3(initialPosition[0], initialPosition[1] + 1.25, initialPosition[2]));

  // Input state
  const keys = useRef<{ [key: string]: boolean }>({});
  const isDragging = useRef(false);
  const previousMousePos = useRef({ x: 0, y: 0 });

  // Third-person spherical orbit camera
  const cameraAngleTheta = useRef(0);
  const cameraAnglePhi = useRef(0.32);
  const cameraDistance = useRef(5.6);

  // Reset player position & snap third-person camera behind spawn when scene changes
  useEffect(() => {
    playerPos.current.set(...initialPosition);
    playerRotY.current = initialRotationY;
    // Align camera yaw to face in the player's initial direction (facing -Z => theta = 0, facing +Z => theta = PI)
    cameraAngleTheta.current = initialRotationY - Math.PI;
    if (externalPosRef) externalPosRef.current.set(...initialPosition);
    if (externalRotRef) externalRotRef.current = initialRotationY;
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(...initialPosition);
      playerGroupRef.current.rotation.y = initialRotationY;
    }

    const camLimits = cameraBounds ?? bounds;
    const theta = cameraAngleTheta.current;
    const phi = cameraAnglePhi.current;
    const dist = cameraDistance.current;
    const snapX = Math.max(
      camLimits.minX + 0.35,
      Math.min(camLimits.maxX - 0.35, initialPosition[0] - Math.sin(theta) * Math.cos(phi) * dist)
    );
    const snapY = initialPosition[1] + 1.35 + Math.sin(phi) * dist;
    const snapZ = Math.max(
      camLimits.minZ + 0.35,
      Math.min(camLimits.maxZ - 0.35, initialPosition[2] + Math.cos(theta) * Math.cos(phi) * dist)
    );
    camera.position.set(snapX, snapY, snapZ);
    lookTargetVec.current.set(initialPosition[0], initialPosition[1] + 1.25, initialPosition[2]);
    camera.lookAt(lookTargetVec.current);
  }, [spawnKey, initialPosition[0], initialPosition[1], initialPosition[2], initialRotationY, externalPosRef, externalRotRef, camera, bounds, cameraBounds]);

  // Nearest interactive object resolver
  const findNearestTarget = useCallback((): NearbyTarget | null => {
    const px = playerPos.current.x;
    const pz = playerPos.current.z;

    let best: NearbyTarget | null = null;
    let bestDist = Infinity;

    const consider = (candidate: NearbyTarget, tx: number, tz: number, maxRange: number) => {
      const dx = px - tx;
      const dz = pz - tz;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d <= maxRange && d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    };

    if (enableRoomStations) {
      // Classified File 07 — Unidentified Audio Recording (front-left desk tray)
      consider(
        {
          type: 'mystery_recording',
          id: 'file-07-unidentified',
          label: 'Inspect Unidentified Recording (File 07)',
          focusPosition: [STATION_COORDS.witnessDesk[0] - 1.2, 1.1, STATION_COORDS.witnessDesk[2]],
        },
        STATION_COORDS.mysteryRecordingInteractPoint[0],
        STATION_COORDS.mysteryRecordingInteractPoint[2],
        1.7
      );

      // Area A: Witness Desk Folders
      consider(
        {
          type: 'witness_desk',
          id: 'area-a-witness-desk',
          label: 'Inspect Witness Desk & Folders',
          focusPosition: [STATION_COORDS.witnessDesk[0], 1.1, STATION_COORDS.witnessDesk[2]],
        },
        STATION_COORDS.witnessDeskInteractPoint[0],
        STATION_COORDS.witnessDeskInteractPoint[2],
        2.3
      );

      // Area B: Scrapbook Table
      consider(
        {
          type: 'scrapbook',
          id: 'area-b-scrapbook-table',
          label: 'Open Physical Scrapbook',
          focusPosition: [STATION_COORDS.scrapbookTable[0], 1.0, STATION_COORDS.scrapbookTable[2]],
        },
        STATION_COORDS.scrapbookTable[0],
        STATION_COORDS.scrapbookTable[2],
        2.5
      );

      // Area C: Wall Evidence Corkboard
      consider(
        {
          type: 'evidence_board',
          id: 'area-c-evidence-board',
          label: 'Inspect Evidence Board',
          focusPosition: [STATION_COORDS.evidenceBoardWall[0], 2.0, STATION_COORDS.evidenceBoardWall[2]],
        },
        STATION_COORDS.evidenceBoardInteractPoint[0],
        STATION_COORDS.evidenceBoardInteractPoint[2],
        2.4
      );

      // All Witness NPCs (prioritized alongside stations over shoulder companion)
      for (const w of WITNESS_NPCS) {
        consider(
          {
            type: 'witness',
            id: w.id,
            label: `Talk to ${w.displayName.split('(')[0].trim()}`,
            focusPosition: [w.position[0], 1.35, w.position[2]],
            witness: w as WitnessData,
          },
          w.position[0],
          w.position[2],
          2.25
        );
      }

      // Companion Partner (higher interaction range once puzzle is solved; avoids stealing [E] while following at 1.42m)
      if (!best) {
        const cx = companionPosRef ? companionPosRef.current.x : COLLEAGUE_POSITION[0];
        const cz = companionPosRef ? companionPosRef.current.z : COLLEAGUE_POSITION[2];
        consider(
          {
            type: 'colleague',
            id: 'colleague-partner',
            label: puzzleSolved ? 'Talk to Partner (Urgent!)' : 'Talk to Partner',
            focusPosition: [cx, 1.4, cz],
          },
          cx,
          cz,
          puzzleSolved ? 2.65 : 1.18
        );
      }
    }

    for (const extra of extraTargets) {
      consider(extra, extra.focusPosition[0], extra.focusPosition[2], 2.7);
    }

    return best;
  }, [enableRoomStations, extraTargets, companionPosRef, puzzleSolved]);

  const nearestRef = useRef<NearbyTarget | null>(null);

  // Keyboard listener (WASD, Arrows, Shift, E to interact)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keyboard shortcuts if user is typing in an input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      keys.current[e.code] = true;

      if (e.code === 'KeyE' && !isControlLocked && interactCooldownRef.current <= 0) {
        const nearest = findNearestTarget();
        if (nearest) {
          interactCooldownRef.current = 0.35;
          // Turn player toward interacted object immediately
          const dx = nearest.focusPosition[0] - playerPos.current.x;
          const dz = nearest.focusPosition[2] - playerPos.current.z;
          if (Math.abs(dx) + Math.abs(dz) > 0.01) {
            playerRotY.current = Math.atan2(dx, dz);
            if (playerGroupRef.current) {
              playerGroupRef.current.rotation.y = playerRotY.current;
            }
          }
          onInteractTarget?.(nearest);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };

    const handleBlur = () => {
      keys.current = {};
      isDragging.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [findNearestTarget, isControlLocked, onInteractTarget]);

  // Mouse camera orbit drag + zoom
  useEffect(() => {
    const canvas = gl.domElement;

    const handleMouseDown = (e: MouseEvent) => {
      isDragging.current = true;
      previousMousePos.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const dx = e.clientX - previousMousePos.current.x;
      const dy = e.clientY - previousMousePos.current.y;
      previousMousePos.current = { x: e.clientX, y: e.clientY };

      cameraAngleTheta.current -= dx * 0.007;
      cameraAnglePhi.current = Math.max(0.18, Math.min(1.15, cameraAnglePhi.current + dy * 0.005));
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      cameraDistance.current = Math.max(3.6, Math.min(10.5, cameraDistance.current + e.deltaY * 0.004));
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel, { passive: true });

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [gl]);

  // Clear pressed keys whenever controls become locked
  useEffect(() => {
    if (isControlLocked) {
      keys.current = {};
    }
  }, [isControlLocked]);

  // Main 60fps simulation & camera loop: updates Three.js refs directly!
  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (interactCooldownRef.current > 0) {
      interactCooldownRef.current -= delta;
    }

    let moveForward = 0;
    let moveRight = 0;

    if (!isControlLocked) {
      if (keys.current['KeyW'] || keys.current['ArrowUp']) moveForward += 1;
      if (keys.current['KeyS'] || keys.current['ArrowDown']) moveForward -= 1;
      if (keys.current['KeyA'] || keys.current['ArrowLeft']) moveRight -= 1;
      if (keys.current['KeyD'] || keys.current['ArrowRight']) moveRight += 1;
    }

    const scripted = scriptedMoveRef?.current ?? null;
    const isRunning = Boolean(keys.current['ShiftLeft'] || keys.current['ShiftRight']);
    const isMoving = !scripted && !isControlLocked && (moveForward !== 0 || moveRight !== 0);

    let targetAnim: AnimationState = forcedAnimState ?? idleAnimState;
    if (scripted) {
      targetAnim = scripted.anim;
    } else if (!forcedAnimState) {
      if (isControlLocked) {
        targetAnim = 'interact';
      } else if (isMoving) {
        targetAnim = isRunning ? 'run' : 'walk';
      } else {
        targetAnim = idleAnimState;
      }
    }

    if (targetAnim !== lastAnimRef.current) {
      lastAnimRef.current = targetAnim;
      setAnimState(targetAnim);
    }

    if (scripted) {
      const dx = scripted.targetX - playerPos.current.x;
      const dz = scripted.targetZ - playerPos.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02 && scripted.speed > 0) {
        const step = Math.min(dist, scripted.speed * delta);
        const nx = playerPos.current.x + (dx / dist) * step;
        const nz = playerPos.current.z + (dz / dist) * step;
        if (scripted.bypassBounds) {
          playerPos.current.x = nx;
          playerPos.current.z = nz;
        } else {
          const resolved = resolveMovementCollisions(nx, nz, PLAYER_COLLISION_RADIUS, bounds, obstacles);
          playerPos.current.x = resolved.x;
          playerPos.current.z = resolved.z;
        }
      }
      const wantedRot =
        typeof scripted.rotY === 'number'
          ? scripted.rotY
          : dist > 0.02
            ? Math.atan2(dx, dz)
            : playerRotY.current;
      let rDiff = wantedRot - playerRotY.current;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      playerRotY.current += rDiff * Math.min(1, delta * 10);
    } else if (isMoving) {
      const speed = isRunning ? 6.8 : 3.9;
      const camTheta = cameraAngleTheta.current;

      // Movement basis derived from camera horizontal yaw
      const camForwardX = Math.sin(camTheta);
      const camForwardZ = -Math.cos(camTheta);
      const camRightX = Math.cos(camTheta);
      const camRightZ = Math.sin(camTheta);

      const dirX = camForwardX * moveForward + camRightX * moveRight;
      const dirZ = camForwardZ * moveForward + camRightZ * moveRight;
      const len = Math.sqrt(dirX * dirX + dirZ * dirZ);

      if (len > 0.001) {
        const normX = dirX / len;
        const normZ = dirZ / len;

        const nextX = playerPos.current.x + normX * speed * delta;
        const nextZ = playerPos.current.z + normZ * speed * delta;

        // Resolve room boundary & furniture AABB/circle collisions + dynamic companion circle
        const frameObstacles: RoomObstacle[] = companionPosRef
          ? [
            ...obstacles,
            {
              id: 'live-companion',
              kind: 'circle',
              x: companionPosRef.current.x,
              z: companionPosRef.current.z,
              radius: 0.42,
            },
          ]
          : obstacles;

        const resolved = resolveMovementCollisions(
          nextX,
          nextZ,
          PLAYER_COLLISION_RADIUS,
          bounds,
          frameObstacles
        );

        playerPos.current.x = resolved.x;
        playerPos.current.z = resolved.z;

        // Smoothly rotate player toward direction of movement
        const targetRotY = Math.atan2(normX, normZ);
        let diff = targetRotY - playerRotY.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerRotY.current += diff * Math.min(1, delta * 14);
      }
    }

    // Sync optional external shared refs & mutate Three.js group directly every frame
    if (externalPosRef) externalPosRef.current.copy(playerPos.current);
    if (externalRotRef) externalRotRef.current = playerRotY.current;
    if (playerGroupRef.current) {
      playerGroupRef.current.position.copy(playerPos.current);
      playerGroupRef.current.rotation.y = playerRotY.current;
    }

    if (typeof window !== 'undefined') {
      (window as unknown as { __ADVENTURE_DEBUG__?: unknown }).__ADVENTURE_DEBUG__ = {
        x: Number(playerPos.current.x.toFixed(3)),
        z: Number(playerPos.current.z.toFixed(3)),
        rotY: Number(playerRotY.current.toFixed(3)),
        anim: lastAnimRef.current,
      };
    }

    onPositionUpdate?.([playerPos.current.x, playerPos.current.y, playerPos.current.z]);

    // Check nearby interactive station / witness (disabled during scripted motion or control lock)
    const nearby = isControlLocked || scripted ? null : findNearestTarget();
    nearestRef.current = nearby;
    const nextKey = nearby ? nearby.id : null;
    if (nextKey !== lastReportedTargetKey.current) {
      lastReportedTargetKey.current = nextKey;
      onNearTargetChange?.(nearby);
    }

    // Smooth camera update: cinematicCameraRef / cameraOverride or smooth third-person orbit
    const activeOverride = cinematicCameraRef?.current ?? cameraOverride;
    if (activeOverride) {
      camTargetVec.current.set(...activeOverride.position);
      desiredLookVec.current.set(...activeOverride.lookAt);
      camera.position.lerp(camTargetVec.current, Math.min(1, delta * 6.0));
      lookTargetVec.current.lerp(desiredLookVec.current, Math.min(1, delta * 6.5));
      camera.lookAt(lookTargetVec.current);
    } else {
      const targetCamX =
        playerPos.current.x -
        Math.sin(cameraAngleTheta.current) * Math.cos(cameraAnglePhi.current) * cameraDistance.current;
      const targetCamY =
        playerPos.current.y + 1.35 + Math.sin(cameraAnglePhi.current) * cameraDistance.current;
      const targetCamZ =
        playerPos.current.z +
        Math.cos(cameraAngleTheta.current) * Math.cos(cameraAnglePhi.current) * cameraDistance.current;

      // Clamp camera inside enclosed room/hallway camera limits so it doesn't clip behind walls
      const camLimits = cameraBounds ?? bounds;
      const clampedCamX = Math.max(camLimits.minX + 0.35, Math.min(camLimits.maxX - 0.35, targetCamX));
      const clampedCamZ = Math.max(camLimits.minZ + 0.35, Math.min(camLimits.maxZ - 0.35, targetCamZ));

      camTargetVec.current.set(clampedCamX, targetCamY, clampedCamZ);
      desiredLookVec.current.set(playerPos.current.x, playerPos.current.y + 1.25, playerPos.current.z);
      camera.position.lerp(camTargetVec.current, Math.min(1, delta * 8.0));
      lookTargetVec.current.lerp(desiredLookVec.current, Math.min(1, delta * 8.5));
      camera.lookAt(lookTargetVec.current);
    }
  });

  return (
    <group
      ref={playerGroupRef}
      name="playableInvestigator"
      position={initialPosition}
      rotation={[0, initialRotationY, 0]}
    >
      <Character
        modelPath="/models/characters/player_investigator.glb"
        characterVariation={characterVariation}
        animationState={animState}
        isPlayer={true}
        name="Investigator"
      />
    </group>
  );
};
