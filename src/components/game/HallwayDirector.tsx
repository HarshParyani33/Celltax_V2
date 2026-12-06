import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CameraOverride, ScriptedPlayerMotion } from './PlayerController';

export type HallwayStage = 'establishing' | 'walk_and_talk' | 'door_opening';

const ESTABLISH_DURATION = 2.3;
const DOOR_OPEN_DURATION = 1.95;

// Matches PlayerController third-person follow geometry at initial spawn target [-0.54, 0, 6.2]
const FOLLOW_CAM_Y = 1.35 + Math.sin(0.32) * 5.6;
const FOLLOW_CAM_DIST_Z = Math.cos(0.32) * 5.6;

interface HallwayDirectorProps {
  stage: HallwayStage;
  isPaused: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  cinematicCameraRef: React.MutableRefObject<CameraOverride | null>;
  scriptedMoveRef: React.MutableRefObject<ScriptedPlayerMotion | null>;
  onEstablishingComplete: () => void;
  onDoorThresholdFade: (alpha: number) => void;
  onDoorTransitionComplete: () => void;
}

export const HallwayDirector: React.FC<HallwayDirectorProps> = ({
  stage,
  isPaused,
  playerPosRef,
  cinematicCameraRef,
  scriptedMoveRef,
  onEstablishingComplete,
  onDoorThresholdFade,
  onDoorTransitionComplete,
}) => {
  const stageTimeRef = useRef(0);
  const completedRef = useRef(false);
  const lastFadeRef = useRef(-1);

  useEffect(() => {
    stageTimeRef.current = 0;
    completedRef.current = false;
    lastFadeRef.current = -1;
    if (stage === 'walk_and_talk') {
      cinematicCameraRef.current = null;
      scriptedMoveRef.current = null;
      onDoorThresholdFade(0);
    }
  }, [stage, cinematicCameraRef, scriptedMoveRef, onDoorThresholdFade]);

  useFrame((_, rawDelta) => {
    if (isPaused) return;
    const delta = Math.min(rawDelta, 0.05);
    stageTimeRef.current += delta;
    const t = stageTimeRef.current;

    if (stage === 'establishing') {
      const p = Math.min(1, t / ESTABLISH_DURATION);
      const ease = p * p * (3 - 2 * p);

      // Both characters walk slowly down the runner while establishing shot glides behind them
      scriptedMoveRef.current = {
        targetX: -0.54,
        targetZ: 6.2,
        speed: 0.98,
        anim: 'walk',
        rotY: Math.PI,
      };

      const camStart: [number, number, number] = [0.22, 2.55, 12.2];
      const camEnd: [number, number, number] = [-0.54, FOLLOW_CAM_Y, 6.2 + FOLLOW_CAM_DIST_Z];
      const lookStart: [number, number, number] = [0.0, 1.45, -3.5];
      const lookEnd: [number, number, number] = [-0.54, 1.25, 6.2];

      cinematicCameraRef.current = {
        position: [
          THREE.MathUtils.lerp(camStart[0], camEnd[0], ease),
          THREE.MathUtils.lerp(camStart[1], camEnd[1], ease),
          THREE.MathUtils.lerp(camStart[2], camEnd[2], ease),
        ],
        lookAt: [
          THREE.MathUtils.lerp(lookStart[0], lookEnd[0], ease),
          THREE.MathUtils.lerp(lookStart[1], lookEnd[1], ease),
          THREE.MathUtils.lerp(lookStart[2], lookEnd[2], ease),
        ],
      };

      if (p >= 1 && !completedRef.current) {
        completedRef.current = true;
        cinematicCameraRef.current = null;
        scriptedMoveRef.current = null;
        onEstablishingComplete();
      }
    } else if (stage === 'door_opening') {
      if (t < 0.72) {
        // Girl steps cleanly before the center handle and reaches out to open the door
        scriptedMoveRef.current = {
          targetX: 0.0,
          targetZ: -11.35,
          speed: 2.2,
          anim: 'interact',
          rotY: Math.PI,
        };
        cinematicCameraRef.current = {
          position: [0.36, 1.88, -8.35],
          lookAt: [0.0, 1.38, -12.9],
        };
      } else {
        // Door swings wide open: Girl walks smoothly through doorway as camera follows forward into light
        const walkP = Math.min(1, (t - 0.72) / (DOOR_OPEN_DURATION - 0.72));
        const easeWalk = walkP * walkP * (3 - 2 * walkP);

        scriptedMoveRef.current = {
          targetX: -0.05,
          targetZ: -13.3,
          speed: 1.75,
          anim: 'walk',
          rotY: Math.PI,
          bypassBounds: true,
        };

        cinematicCameraRef.current = {
          position: [
            THREE.MathUtils.lerp(0.36, 0.0, easeWalk),
            THREE.MathUtils.lerp(1.88, 1.62, easeWalk),
            THREE.MathUtils.lerp(-8.35, -13.0, easeWalk),
          ],
          lookAt: [0.0, 1.4, -16.5],
        };

        // Soft warm amber doorway glow conceals room swap seamlessly over final 0.55s
        const fadeStart = 1.35;
        if (t >= fadeStart) {
          const alpha = Math.min(1, (t - fadeStart) / (DOOR_OPEN_DURATION - fadeStart));
          if (Math.abs(alpha - lastFadeRef.current) > 0.03 || alpha >= 0.99) {
            lastFadeRef.current = alpha;
            onDoorThresholdFade(alpha);
          }
        }
      }

      if (t >= DOOR_OPEN_DURATION && !completedRef.current) {
        completedRef.current = true;
        onDoorThresholdFade(1);
        onDoorTransitionComplete();
      }
    } else {
      // Walk-and-talk: free player movement
      cinematicCameraRef.current = null;
      scriptedMoveRef.current = null;
      if (playerPosRef.current.z > -9.2 && lastFadeRef.current !== 0) {
        lastFadeRef.current = 0;
        onDoorThresholdFade(0);
      }
    }
  });

  return null;
};

interface RoomEntryDirectorProps {
  active: boolean;
  isPaused: boolean;
  scriptedMoveRef: React.MutableRefObject<ScriptedPlayerMotion | null>;
  onFadeUpdate: (alpha: number) => void;
  onEntryComplete: () => void;
}

/**
 * Smoothly steps both characters inside the Investigation Room entrance and fades
 * the doorway glow veil while transitioning control cleanly to normal exploration.
 */
export const RoomEntryDirector: React.FC<RoomEntryDirectorProps> = ({
  active,
  isPaused,
  scriptedMoveRef,
  onFadeUpdate,
  onEntryComplete,
}) => {
  const timerRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => {
    timerRef.current = 0;
    doneRef.current = false;
    if (!active) {
      scriptedMoveRef.current = null;
      onFadeUpdate(0);
    }
  }, [active, scriptedMoveRef, onFadeUpdate]);

  useFrame((_, rawDelta) => {
    if (!active || isPaused || doneRef.current) return;
    timerRef.current += Math.min(rawDelta, 0.05);
    const t = timerRef.current;

    scriptedMoveRef.current = {
      targetX: -0.45,
      targetZ: 3.4,
      speed: 2.35,
      anim: 'walk',
      rotY: Math.PI,
    };

    const fadeAlpha = Math.max(0, 1 - t / 0.55);
    onFadeUpdate(fadeAlpha);

    if (t >= 0.78) {
      doneRef.current = true;
      scriptedMoveRef.current = null;
      onFadeUpdate(0);
      onEntryComplete();
    }
  });

  return null;
};
