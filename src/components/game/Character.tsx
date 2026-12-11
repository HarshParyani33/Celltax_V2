import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { CharacterProps, HeldPropType } from '../../types/game';
import { applyCharacterCustomization, type RigPivotGroups } from './CharacterCustomizations';

// World-space anatomical pivots for the 2.15-unit stylized characters
const PIVOT_COORDS = {
  head: [0, 1.25, 0] as const,
  torso: [0, 0.75, 0] as const,
  leftArm: [-0.42, 1.15, 0] as const,
  rightArm: [0.42, 1.15, 0] as const,
  leftLeg: [-0.14, 0.70, 0] as const,
  rightLeg: [0.14, 0.70, 0] as const,
};

// Local offsets when head & arms are children of torsoGroup
const TORSO_CHILD_OFFSETS = {
  head: [0, 1.25 - 0.75, 0] as const,
  leftArm: [-0.42, 1.15 - 0.75, 0] as const,
  rightArm: [0.42, 1.15 - 0.75, 0] as const,
};

const HeldPropMesh: React.FC<{ prop: HeldPropType }> = ({ prop }) => {
  if (prop === 'none') return null;

  if (prop === 'bouquet' || prop === 'alt_bouquet') {
    const isAlt = prop === 'alt_bouquet';
    return (
      <group position={[0, -0.52, 0.14]} rotation={[Math.PI * 0.35, 0, 0]}>
        {/* Paper cone wrap */}
        <mesh position={[0, -0.04, 0]} castShadow>
          <coneGeometry args={[0.14, 0.34, 7]} />
          <meshStandardMaterial color={isAlt ? '#f2d5ce' : '#ebdccb'} roughness={0.85} />
        </mesh>
        {/* Ribbon bow */}
        <mesh position={[0, -0.02, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.075, 0.05, 8]} />
          <meshStandardMaterial color="#8b3a2b" roughness={0.6} />
        </mesh>
        {/* Foliage */}
        <mesh position={[0, 0.15, 0]} castShadow>
          <dodecahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color="#5a8252" roughness={0.8} />
        </mesh>
        {/* Colorful stylized low-poly flowers */}
        {[
          { pos: [0, 0.24, 0.03] as const, color: isAlt ? '#d4af37' : '#e05a6d' },
          { pos: [-0.09, 0.2, 0.06] as const, color: isAlt ? '#f28b82' : '#f4b459' },
          { pos: [0.09, 0.2, 0.05] as const, color: isAlt ? '#ce93d8' : '#f7d6e0' },
          { pos: [0.02, 0.21, -0.07] as const, color: isAlt ? '#ff8a65' : '#fff3b0' },
          { pos: [-0.06, 0.22, -0.05] as const, color: isAlt ? '#fff59d' : '#f28482' },
        ].map((fl, idx) => (
          <mesh key={idx} position={fl.pos} castShadow>
            <dodecahedronGeometry args={[0.065, 0]} />
            <meshStandardMaterial color={fl.color} roughness={0.55} />
          </mesh>
        ))}
      </group>
    );
  }

  if (prop === 'camera') {
    return (
      <group position={[0, -0.5, 0.14]} rotation={[0, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.13, 0.1]} />
          <meshStandardMaterial color="#38261e" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.05, 0.06, 12]} />
          <meshStandardMaterial color="#c5a059" roughness={0.4} metalness={0.35} />
        </mesh>
      </group>
    );
  }

  if (prop === 'momo') {
    return (
      <group position={[0, -0.46, 0.12]}>
        {/* Steamed pleated momo held in hand */}
        <mesh scale={[1.15, 0.85, 1.15]} castShadow>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#f8efe0" roughness={0.52} />
        </mesh>
        <mesh position={[0, 0.055, 0]} castShadow>
          <coneGeometry args={[0.032, 0.035, 6]} />
          <meshStandardMaterial color="#efe0c9" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  return null;
};

export const Character: React.FC<CharacterProps> = ({
  modelPath,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  animationState = 'idle',
  heldProp = 'none',
  tintVariant = 'default',
  characterVariation = 'default',
  guestAccentColor,
  name: _name,
  isPlayer: _isPlayer = false,
  isHighlighted = false,
  headLookOffsetRef,
  onClick,
  onPointerOver,
  onPointerOut,
}) => {
  const { scene } = useGLTF(modelPath);
  const containerRef = useRef<THREE.Group>(null);
  const animTimeRef = useRef(Math.random() * 100);

  // Setup the procedural rig with cloned scene and child-of-torso pivots
  const { rootObject, pivots } = useMemo(() => {
    const cloned = scene.clone(true);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'torsoPivot';
    torsoGroup.position.set(...PIVOT_COORDS.torso);

    const headGroup = new THREE.Group();
    headGroup.name = 'headPivot';
    headGroup.position.set(...TORSO_CHILD_OFFSETS.head);

    const leftArmGroup = new THREE.Group();
    leftArmGroup.name = 'leftArmPivot';
    leftArmGroup.position.set(...TORSO_CHILD_OFFSETS.leftArm);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.name = 'rightArmPivot';
    rightArmGroup.position.set(...TORSO_CHILD_OFFSETS.rightArm);

    // Attach head & arms to torso so leans, kneels, sits, and bounces stay connected
    torsoGroup.add(headGroup, leftArmGroup, rightArmGroup);

    const leftLegGroup = new THREE.Group();
    leftLegGroup.name = 'leftLegPivot';
    leftLegGroup.position.set(...PIVOT_COORDS.leftLeg);

    const rightLegGroup = new THREE.Group();
    rightLegGroup.name = 'rightLegPivot';
    rightLegGroup.position.set(...PIVOT_COORDS.rightLeg);

    const root = new THREE.Group();
    root.name = 'characterRigRoot';
    root.add(torsoGroup, leftLegGroup, rightLegGroup);

    const meshes: THREE.Mesh[] = [];
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) => m.clone());
          } else {
            mesh.material = mesh.material.clone();
          }
        }
        meshes.push(mesh);
      }
    });

    // Reparent meshes into pivots while preserving original local transform alignment
    meshes.forEach((mesh) => {
      const n = mesh.name;
      let targetGroup: THREE.Group;
      let worldPivot: readonly [number, number, number];

      if (/^(head|neck|hair|.*ear|.*eye|smile|.*glasses|mouth|hat|cap|beanie)/i.test(n)) {
        targetGroup = headGroup;
        worldPivot = PIVOT_COORDS.head;
      } else if (/^left_(upper_arm|arm|hand|forearm)/i.test(n)) {
        targetGroup = leftArmGroup;
        worldPivot = PIVOT_COORDS.leftArm;
      } else if (/^right_(upper_arm|arm|hand|forearm)/i.test(n)) {
        targetGroup = rightArmGroup;
        worldPivot = PIVOT_COORDS.rightArm;
      } else if (/^left_(leg|boot|foot|thigh|shin)/i.test(n)) {
        targetGroup = leftLegGroup;
        worldPivot = PIVOT_COORDS.leftLeg;
      } else if (/^right_(leg|boot|foot|thigh|shin)/i.test(n)) {
        targetGroup = rightLegGroup;
        worldPivot = PIVOT_COORDS.rightLeg;
      } else {
        targetGroup = torsoGroup;
        worldPivot = PIVOT_COORDS.torso;
      }

      mesh.position.set(
        mesh.position.x - worldPivot[0],
        mesh.position.y - worldPivot[1],
        mesh.position.z - worldPivot[2]
      );
      targetGroup.add(mesh);
    });

    const rigPivots: RigPivotGroups = {
      head: headGroup,
      torso: torsoGroup,
      leftArm: leftArmGroup,
      rightArm: rightArmGroup,
      leftLeg: leftLegGroup,
      rightLeg: rightLegGroup,
    };

    applyCharacterCustomization(
      meshes,
      rigPivots,
      PIVOT_COORDS,
      characterVariation,
      tintVariant
    );

    if (guestAccentColor) {
      const guestTone = new THREE.Color(guestAccentColor);
      meshes.forEach((mesh) => {
        if (/(torso|jacket|coat|shirt|upper_arm|arm|bag|backpack)/i.test(mesh.name) && !/hand/i.test(mesh.name)) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if (std && std.color) {
              std.color.lerp(guestTone, 0.85);
            }
          });
        }
      });
    }

    return { rootObject: root, pivots: rigPivots };
}, [scene, tintVariant, characterVariation, guestAccentColor]);

// Attach Three.js held prop group to rightArmPivot when heldProp !== 'none'
const propAnchorRef = useRef<THREE.Group>(null);
useEffect(() => {
  const anchor = propAnchorRef.current;
  if (anchor) {
    pivots.rightArm.add(anchor);
  }
  return () => {
    if (anchor && anchor.parent === pivots.rightArm) {
      pivots.rightArm.remove(anchor);
    }
  };
}, [pivots]);

// Handle highlight emissive glow cleanly
useEffect(() => {
  rootObject.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mats = Array.isArray((child as THREE.Mesh).material)
        ? ((child as THREE.Mesh).material as THREE.MeshStandardMaterial[])
        : [(child as THREE.Mesh).material as THREE.MeshStandardMaterial];
      for (const mat of mats) {
        if (mat && mat.emissive) {
          mat.emissive.setHex(isHighlighted ? 0x3b2412 : 0x000000);
        }
      }
    }
  });
}, [isHighlighted, rootObject]);

// Procedural Animation Loop
useFrame((_, delta) => {
  animTimeRef.current += delta;
  const t = animTimeRef.current;
  const dtLerp = Math.min(1, delta * 11);

  const { head, torso, leftArm, rightArm, leftLeg, rightLeg } = pivots;

  // Reset hip/leg default height unless overridden by kneel/sit
  let targetLeftLegY: number = PIVOT_COORDS.leftLeg[1];
  let targetRightLegY: number = PIVOT_COORDS.rightLeg[1];
  let targetLeftLegZ: number = 0;
  let targetRightLegZ: number = 0;

  if (animationState === 'idle') {
    const breath = Math.sin(t * 2.2);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + breath * 0.015, dtLerp);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1 + breath * 0.012, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, 0, dtLerp);

    const headLook = headLookOffsetRef?.current ?? 0;
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headLook + Math.sin(t * 0.8) * 0.06, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, Math.sin(t * 1.4) * 0.04, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, Math.sin(t * 1.1) * 0.02, dtLerp);

    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, breath * 0.03, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.09, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(
      rightArm.rotation.x,
      heldProp !== 'none' ? -0.45 + breath * 0.03 : -breath * 0.03,
      dtLerp
    );
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.09, dtLerp);

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp);
  } else if (animationState === 'walk') {
    const cycle = Math.sin(t * 8.8);
    const bounce = Math.abs(Math.sin(t * 8.8));

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, cycle * 0.65, dtLerp * 1.6);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -cycle * 0.65, dtLerp * 1.6);

    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -cycle * 0.55, dtLerp * 1.6);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.1, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(
      rightArm.rotation.x,
      heldProp !== 'none' ? -0.6 : cycle * 0.55,
      dtLerp * 1.6
    );
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.1, dtLerp);

    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + bounce * 0.055, dtLerp * 1.5);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, cycle * 0.035, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.06, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0, dtLerp);

    const headLook = headLookOffsetRef?.current ?? 0;
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.05, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headLook + cycle * 0.03, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, 0, dtLerp);
  } else if (animationState === 'run') {
    const cycle = Math.sin(t * 14.0);
    const bounce = Math.abs(Math.sin(t * 14.0));

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, cycle * 0.95, dtLerp * 2.0);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -cycle * 0.95, dtLerp * 2.0);

    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -cycle * 0.85, dtLerp * 2.0);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.18, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, cycle * 0.85, dtLerp * 2.0);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.18, dtLerp);

    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + bounce * 0.1, dtLerp * 1.8);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.22, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, cycle * 0.05, dtLerp);

    const headLook = headLookOffsetRef?.current ?? 0;
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.14, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headLook, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, 0, dtLerp);
  } else if (animationState === 'interact') {
    const gesture = Math.sin(t * 3.5);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.85 + gesture * 0.12, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.22 + gesture * 0.06, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.15, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.1, dtLerp);

    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.1, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0.08, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, 0, dtLerp);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1], dtLerp);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);

    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0.08, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(t * 2) * 0.08, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, 0, dtLerp);

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp);
  } else if (animationState === 'talk') {
    const nod = Math.sin(t * 3.8) * 0.08 + Math.cos(t * 2.2) * 0.05;
    const turn = Math.sin(t * 1.8) * 0.14;

    const headLook = headLookOffsetRef?.current ?? 0;
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, nod, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, headLook + turn * 0.6, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, Math.sin(t * 1.5) * 0.04, dtLerp);

    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.35 + Math.sin(t * 3.2) * 0.18, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.16, dtLerp);

    rightArm.rotation.x = THREE.MathUtils.lerp(
      rightArm.rotation.x,
      heldProp !== 'none' ? -0.55 + Math.cos(t * 2.5) * 0.08 : -0.42 + Math.cos(t * 3.5) * 0.22,
      dtLerp
    );
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.18, dtLerp);

    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.sin(t * 2) * 0.015, dtLerp);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.02, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.sin(t * 1.5) * 0.05, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, 0, dtLerp);

    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp);
  } else if (animationState === 'kneel') {
    // One-knee proposal crouch: lower torso, extend bouquet forward, tilt head fondly upward
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, 0.44, dtLerp * 0.65);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.12, dtLerp * 0.65);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, -0.06, dtLerp * 0.65);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, 0, dtLerp * 0.65);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);

    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.24, dtLerp * 0.7);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0.04, dtLerp * 0.7);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, 0.03, dtLerp * 0.7);

    // Right arm extends forward offering the bouquet
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -1.18 + Math.sin(t * 2.0) * 0.04, dtLerp * 0.7);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.12, dtLerp * 0.7);
    // Left arm gently tucked at heart/chest or balance
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.45, dtLerp * 0.7);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.12, dtLerp * 0.7);

    // Left leg forward bend, right leg knee down behind
    targetLeftLegY = 0.44;
    targetLeftLegZ = 0.22;
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, -0.65, dtLerp * 0.7);

    targetRightLegY = 0.36;
    targetRightLegZ = -0.26;
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0.85, dtLerp * 0.7);
  } else if (animationState === 'stand_up') {
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1], dtLerp * 0.8);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0, dtLerp * 0.8);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0, dtLerp * 0.8);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, 0, dtLerp * 0.8);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.2, dtLerp * 0.8);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.5, dtLerp * 0.8);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp * 0.8);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp * 0.8);
  } else if (animationState === 'sit') {
    // Seated in car or on picnic blanket
    const sway = Math.sin(t * 1.6) * 0.025;
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, 0.43, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, -0.06, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, sway, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, 0, dtLerp);
    torso.scale.y = THREE.MathUtils.lerp(torso.scale.y, 1, dtLerp);

    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, Math.sin(t * 1.2) * 0.05, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(t * 0.7) * 0.14, dtLerp);

    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.45, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.1, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(
      rightArm.rotation.x,
      heldProp === 'camera' ? -1.05 : -0.45,
      dtLerp
    );
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.1, dtLerp);

    targetLeftLegY = 0.44;
    targetRightLegY = 0.44;
    targetLeftLegZ = 0.08;
    targetRightLegZ = 0.08;
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, -1.35, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -1.35, dtLerp);
  } else if (animationState === 'celebrate') {
    const jump = Math.abs(Math.sin(t * 5.2)) * 0.14;
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + jump, dtLerp * 1.4);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, -0.05, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, Math.sin(t * 5.2) * 0.06, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.12, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -2.2 + Math.sin(t * 6) * 0.2, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.35, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.2 + Math.cos(t * 6) * 0.2, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.35, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, Math.sin(t * 5.2) * 0.25, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -Math.sin(t * 5.2) * 0.25, dtLerp);
  } else if (animationState === 'wave') {
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.sin(t * 2) * 0.02, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.35, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.35 + Math.sin(t * 7) * 0.25, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0.05, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.1, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp);
  } else if (animationState === 'dance_bounce') {
    const beat = Math.abs(Math.sin(t * 5.6));
    const alt = Math.sin(t * 5.6);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + beat * 0.11, dtLerp * 1.5);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, alt * 0.08, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, alt * 0.14, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.04, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, alt * 0.16, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, beat * 0.1 - 0.05, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.8 + alt * 0.4, dtLerp * 1.5);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.8 - alt * 0.4, dtLerp * 1.5);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.28, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.28, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, alt * 0.28, dtLerp * 1.4);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -alt * 0.28, dtLerp * 1.4);
  } else if (animationState === 'dance_sway') {
    const sway = Math.sin(t * 3.8);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.abs(sway) * 0.05, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, sway * 0.15, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.cos(t * 3.8) * 0.22, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, -sway * 0.12, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, sway * 0.18, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.55 + sway * 0.35, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.55 - sway * 0.35, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.45 + sway * 0.15, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.45 + sway * 0.15, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, sway * 0.16, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -sway * 0.16, dtLerp);
  } else if (animationState === 'dance_hands_up') {
    const pump = Math.sin(t * 6.4);
    const hop = Math.abs(Math.sin(t * 6.4));
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + hop * 0.12, dtLerp * 1.5);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, pump * 0.06, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, pump * 0.12, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.1 + hop * 0.06, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -2.45 + pump * 0.25, dtLerp * 1.6);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.45 - pump * 0.25, dtLerp * 1.6);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.35, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.35, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, pump * 0.22, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -pump * 0.22, dtLerp);
  } else if (animationState === 'dance_groove') {
    const groove = Math.sin(t * 4.8);
    const twist = Math.cos(t * 2.4);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.abs(groove) * 0.07, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, twist * 0.28, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, groove * 0.09, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, groove * 0.12, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, -twist * 0.14, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.4 + groove * 0.25, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -1.15 + Math.cos(t * 4.8) * 0.3, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.22, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.3, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, twist * 0.2, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -twist * 0.2, dtLerp);
  } else if (animationState === 'dance_spin') {
    const clap = Math.abs(Math.sin(t * 6.0));
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + clap * 0.08, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.sin(t * 2.2) * 0.65, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, Math.cos(t * 4.4) * 0.08, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(t * 3.0) * 0.2, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -1.1, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -1.1, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, 0.18 - clap * 0.32, dtLerp * 1.5);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, -0.18 + clap * 0.32, dtLerp * 1.5);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, Math.sin(t * 4.4) * 0.24, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -Math.sin(t * 4.4) * 0.24, dtLerp);
  } else if (animationState === 'dance_freestyle') {
    const s = Math.sin(t * 4.4);
    const c = Math.cos(t * 6.6);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.abs(c) * 0.09, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, s * 0.12, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, s * 0.32, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, c * 0.18, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -1.7 + s * 0.5, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -0.5 + c * 0.45, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.35, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.38, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, c * 0.26, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -c * 0.26, dtLerp);
  } else if (animationState === 'dance_happy') {
    const b = Math.sin(t * 4.2);
    const wavePulse = Math.sin(t * 1.4) > 0.25 ? 1 : 0;
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.abs(b) * 0.065, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, b * 0.1, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.sin(t * 2.1) * 0.18, dtLerp);
    head.rotation.z = THREE.MathUtils.lerp(head.rotation.z, -b * 0.08, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, b * 0.14, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.55 + b * 0.28, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.25, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(
      rightArm.rotation.x,
      wavePulse ? -2.25 + Math.cos(t * 6.5) * 0.22 : -0.6 - b * 0.28,
      dtLerp
    );
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, wavePulse ? 0.35 : 0.25, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, b * 0.18, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -b * 0.18, dtLerp);
  } else if (animationState === 'dj_mix') {
    const beat = Math.sin(t * 6.2);
    const lift = Math.abs(Math.sin(t * 6.2));
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + lift * 0.07, dtLerp);
    torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, 0.12, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.sin(t * 2.6) * 0.2, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, beat * 0.16, dtLerp * 1.4);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.cos(t * 2.0) * 0.18, dtLerp);
    // One arm scratches deck while other pumps the beat
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.95 + Math.cos(t * 8.0) * 0.18, dtLerp * 1.5);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.15, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.05 + beat * 0.32, dtLerp * 1.5);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.28, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, dtLerp);
  } else if (animationState === 'dance_partner') {
    const b = Math.sin(t * 5.0);
    const lift = Math.abs(Math.sin(t * 5.0));
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + lift * 0.085, dtLerp * 1.4);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, Math.sin(t * 2.5) * 0.22, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, b * 0.07, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, lift * 0.08 - 0.04, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, Math.sin(t * 2.0) * 0.15, dtLerp);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.65 + b * 0.28, dtLerp);
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -1.85 + Math.cos(t * 5.0) * 0.25, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.24, dtLerp);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, 0.28, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, b * 0.24, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -b * 0.24, dtLerp);
  } else if (animationState === 'dance_twirl_lead') {
    const sway = Math.sin(t * 2.8);
    const step = Math.sin(t * 5.6);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + Math.abs(step) * 0.045, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, sway * 0.14, dtLerp);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, sway * 0.05, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.06, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, sway * 0.1, dtLerp);
    // Raise right arm high overhead to hold & guide her spinning hand from above
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.42 + sway * 0.08, dtLerp * 1.5);
    rightArm.rotation.y = THREE.MathUtils.lerp(rightArm.rotation.y, Math.cos(t * 2.8) * 0.16, dtLerp * 1.5);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, -0.22, dtLerp * 1.5);
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.45 + step * 0.14, dtLerp);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.24, dtLerp);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, step * 0.14, dtLerp);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -step * 0.14, dtLerp);
  } else if (animationState === 'dance_twirl_follow') {
    const hop = Math.abs(Math.sin(t * 5.6));
    const step = Math.sin(t * 5.6);
    torso.position.y = THREE.MathUtils.lerp(torso.position.y, PIVOT_COORDS.torso[1] + hop * 0.06, dtLerp * 1.4);
    torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, Math.sin(t * 2.8) * 0.06, dtLerp);
    torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, 0, dtLerp);
    head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, -0.08, dtLerp);
    head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, dtLerp);
    // Right hand raised straight up overhead to meet partner/friend's hand while spinning
    rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -2.85, dtLerp * 1.8);
    rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, -0.14, dtLerp * 1.8);
    // Left arm extended gracefully out for balance during the twirl
    leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -0.65, dtLerp * 1.4);
    leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -0.68, dtLerp * 1.4);
    leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, step * 0.22, dtLerp * 1.4);
    rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -step * 0.22, dtLerp * 1.4);
  }

  // Smooth full-body spin when being twirled overhead, or return cleanly to 0
  if (animationState === 'dance_twirl_follow') {
    rootObject.rotation.y = (t * 2.8) % (Math.PI * 2);
  } else {
    rootObject.rotation.y = THREE.MathUtils.lerp(rootObject.rotation.y, 0, dtLerp * 1.4);
  }

  leftLeg.position.y = THREE.MathUtils.lerp(leftLeg.position.y, targetLeftLegY, dtLerp);
  rightLeg.position.y = THREE.MathUtils.lerp(rightLeg.position.y, targetRightLegY, dtLerp);
  leftLeg.position.z = THREE.MathUtils.lerp(leftLeg.position.z, targetLeftLegZ, dtLerp);
  rightLeg.position.z = THREE.MathUtils.lerp(rightLeg.position.z, targetRightLegZ, dtLerp);

  // Keep stylized flared prom skirt draped naturally over the lap when seated
  const promSkirt = torso.getObjectByName('promSkirtPivot');
  if (promSkirt) {
    const targetSkirtRotX = animationState === 'sit' ? -0.52 : 0;
    const targetSkirtScaleY = animationState === 'sit' ? 0.84 : 1;
    promSkirt.rotation.x = THREE.MathUtils.lerp(promSkirt.rotation.x, targetSkirtRotX, dtLerp);
    promSkirt.scale.y = THREE.MathUtils.lerp(promSkirt.scale.y, targetSkirtScaleY, dtLerp);
  }
});

const parsedRotation: [number, number, number] =
  typeof rotation === 'number' ? [0, rotation, 0] : rotation;
const parsedScale: [number, number, number] =
  typeof scale === 'number' ? [scale, scale, scale] : scale;

return (
  <group
    ref={containerRef}
    position={position}
    rotation={parsedRotation}
    scale={parsedScale}
    onClick={(e) => {
      if (onClick) {
        e.stopPropagation();
        onClick();
      }
    }}
    onPointerOver={(e) => {
      if (onPointerOver || onClick) {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onPointerOver?.();
      }
    }}
    onPointerOut={() => {
      if (onPointerOut || onClick) {
        document.body.style.cursor = 'auto';
        onPointerOut?.();
      }
    }}
  >
    <primitive object={rootObject} />

    {/* Prop anchor mounted inside right hand */}
    <group ref={propAnchorRef}>
      <HeldPropMesh prop={heldProp} />
    </group>

    {/* Stylized circular contact shadow beneath character when standing */}
    {animationState !== 'sit' && (
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, 0.52, 24]} />
        <meshBasicMaterial color="#000000" opacity={0.22} transparent />
      </mesh>
    )}
  </group>
);
};

// Preload all 9 character models
useGLTF.preload('/models/characters/player_investigator.glb');
for (let i = 1; i <= 8; i++) {
  useGLTF.preload(`/models/characters/witness_0${i}.glb`);
}
