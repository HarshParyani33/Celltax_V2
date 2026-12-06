import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Character } from './Character';

interface CarJourneySceneProps {
  dialogueStep: number;
  isSpeaking?: boolean;
}

const CAMERA_ANGLES: { pos: [number, number, number]; look: [number, number, number] }[] = [
  // 0: Exterior 3/4 scenic chase view
  { pos: [4.6, 2.25, 3.8], look: [0, 1.15, 0.2] },
  // 1: Front windshield view watching both talk
  { pos: [0.65, 1.85, 3.7], look: [0, 1.32, -0.2] },
  // 2: Over-the-shoulder sunset road view
  { pos: [-1.45, 2.35, -3.5], look: [0.4, 1.25, 6.0] },
];

export const CarJourneyScene: React.FC<CarJourneySceneProps> = ({
  dialogueStep,
  isSpeaking = true,
}) => {
  const { camera } = useThree();
  const roadScrollRef = useRef<THREE.Group>(null);
  const treesGroupRef = useRef<THREE.Group>(null);
  const carBodyRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  const angleIndex = dialogueStep % CAMERA_ANGLES.length;

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Gentle engine/road suspension bounce on the car
    if (carBodyRef.current) {
      carBodyRef.current.position.y = Math.sin(t * 9) * 0.015 + Math.sin(t * 2.5) * 0.01;
      carBodyRef.current.rotation.z = Math.sin(t * 1.8) * 0.012;
    }

    // Spin wheels forward (+Z)
    wheelRefs.current.forEach((wheel) => {
      if (wheel) wheel.rotation.x += delta * 11;
    });

    // Scroll dashed road markings and roadside trees past the car (-Z)
    const speed = 13.5;
    if (roadScrollRef.current) {
      roadScrollRef.current.children.forEach((child) => {
        child.position.z -= speed * delta;
        if (child.position.z < -30) child.position.z += 64;
      });
    }

    if (treesGroupRef.current) {
      treesGroupRef.current.children.forEach((child) => {
        child.position.z -= speed * delta;
        if (child.position.z < -34) child.position.z += 72;
      });
    }

    // Smooth camera angle cut / glide
    const targetAngle = CAMERA_ANGLES[angleIndex];
    camTarget.current.set(...targetAngle.pos);
    lookTarget.current.set(...targetAngle.look);
    camera.position.lerp(camTarget.current, Math.min(1, delta * 3.2));
    camera.lookAt(lookTarget.current);
  });

  return (
    <group name="carJourneyScene">
      {/* Golden-Hour Sunset Sky & Fog */}
      <color attach="background" args={['#f7b88a']} />
      <fog attach="fog" args={['#f5be96', 18, 65]} />

      <ambientLight intensity={0.75} color="#ffe3c2" />
      <hemisphereLight color="#ffd1a4" groundColor="#6b5145" intensity={0.7} />
      <directionalLight
        position={[-14, 10, 18]}
        intensity={1.7}
        color="#ffbe73"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      {/* Glowing Sunset Sun Sphere on Distant Horizon */}
      <mesh position={[-12, 6.5, 42]}>
        <sphereGeometry args={[4.5, 24, 24]} />
        <meshBasicMaterial color="#ffe099" />
      </mesh>

      {/* Distant Ocean Plane (Left Cliff Side) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-32, -3.5, 10]}>
        <planeGeometry args={[80, 120]} />
        <meshStandardMaterial color="#e28d73" roughness={0.35} metalness={0.25} />
      </mesh>

      {/* Coastal Highway Roadbed */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8.5, 90]} />
        <meshStandardMaterial color="#4f4846" roughness={0.9} />
      </mesh>

      {/* Grassy Shoulder Right Side & Cliff Verge Left Side */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14, -0.04, 0]} receiveShadow>
        <planeGeometry args={[20, 90]} />
        <meshStandardMaterial color="#7b965d" roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-5.4, -0.05, 0]} receiveShadow>
        <planeGeometry args={[2.5, 90]} />
        <meshStandardMaterial color="#9c8974" roughness={0.95} />
      </mesh>

      {/* Scrolling Dashed Center Stripes & Guardrail Posts */}
      <group ref={roadScrollRef}>
        {Array.from({ length: 16 }).map((_, i) => {
          const z = -28 + i * 4.0;
          return (
            <group key={i} position={[0, 0.02, z]}>
              {/* Center yellow road dash */}
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.18, 1.8]} />
                <meshBasicMaterial color="#f5cf6e" />
              </mesh>
              {/* Left Cliff Guardrail Post */}
              <mesh position={[-4.2, 0.45, 0]} castShadow>
                <boxGeometry args={[0.16, 0.9, 0.16]} />
                <meshStandardMaterial color="#dfd2c0" roughness={0.7} />
              </mesh>
              <mesh position={[-4.12, 0.68, 0]}>
                <boxGeometry args={[0.08, 0.2, 4.1]} />
                <meshStandardMaterial color="#c9bba8" roughness={0.6} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Scrolling Stylized Low-Poly Pine Trees & Sunset Rocks */}
      <group ref={treesGroupRef}>
        {Array.from({ length: 12 }).map((_, i) => {
          const z = -30 + i * 6.0;
          const x = 6.2 + (i % 3) * 2.2;
          return (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 0.9, 0]} castShadow>
                <cylinderGeometry args={[0.24, 0.34, 1.8, 7]} />
                <meshStandardMaterial color="#5c3d2e" roughness={0.9} />
              </mesh>
              <mesh position={[0, 2.3, 0]} castShadow>
                <coneGeometry args={[1.6, 2.2, 7]} />
                <meshStandardMaterial color="#587b4a" roughness={0.85} />
              </mesh>
              <mesh position={[0, 3.6, 0]} castShadow>
                <coneGeometry args={[1.15, 1.8, 7]} />
                <meshStandardMaterial color="#6b8f59" roughness={0.85} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* =========================================================
          STYLIZED LOW-POLY CONVERTIBLE CRUISER + SEATED CHARACTERS
      ========================================================= */}
      <group ref={carBodyRef} position={[0, 0, 0]}>
        {/* Main Lower Car Body */}
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.65, 4.4]} />
          <meshStandardMaterial color="#c96b59" roughness={0.45} metalness={0.1} />
        </mesh>
        {/* Front Hood & Rear Trunk Trim */}
        <mesh position={[0, 0.96, 1.45]} castShadow>
          <boxGeometry args={[1.95, 0.14, 1.4]} />
          <meshStandardMaterial color="#d47a68" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.96, -1.55]} castShadow>
          <boxGeometry args={[1.95, 0.14, 1.1]} />
          <meshStandardMaterial color="#d47a68" roughness={0.45} />
        </mesh>
        {/* Cabin Interior Floor & Cream Leather Bench Seat */}
        <mesh position={[0, 0.48, -0.15]}>
          <boxGeometry args={[1.82, 0.16, 1.9]} />
          <meshStandardMaterial color="#4a3529" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.66, -0.45]} castShadow>
          <boxGeometry args={[1.76, 0.26, 0.8]} />
          <meshStandardMaterial color="#f5ede2" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.0, -0.78]} rotation={[-0.18, 0, 0]} castShadow>
          <boxGeometry args={[1.76, 0.56, 0.2]} />
          <meshStandardMaterial color="#ebdccb" roughness={0.8} />
        </mesh>

        {/* Slanted Windshield Frame & Translucent Glass */}
        <mesh position={[0, 1.28, 0.72]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[1.95, 0.62, 0.08]} />
          <meshStandardMaterial color="#cfe7f5" opacity={0.35} transparent roughness={0.1} />
        </mesh>
        <mesh position={[0, 1.56, 0.6]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[2.02, 0.08, 0.1]} />
          <meshStandardMaterial color="#e8d8c8" metalness={0.4} roughness={0.3} />
        </mesh>

        {/* Warm Headlights */}
        {[-0.72, 0.72].map((hx, idx) => (
          <mesh key={idx} position={[hx, 0.66, 2.22]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.08, 12]} />
            <meshStandardMaterial color="#fff3c4" emissive="#ffd97d" emissiveIntensity={1.6} />
          </mesh>
        ))}

        {/* 4 Spinning Wheels */}
        {[
          [-1.08, 0.36, 1.38],
          [1.08, 0.36, 1.38],
          [-1.08, 0.36, -1.38],
          [1.08, 0.36, -1.38],
        ].map(([wx, wy, wz], idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
            position={[wx, wy, wz]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.38, 0.38, 0.24, 16]} />
            <meshStandardMaterial color="#2b2523" roughness={0.85} />
          </mesh>
        ))}

        {/* Seated Investigator (Passenger Side) & Colleague (Driver Side) */}
        <group position={[0.45, 0.32, -0.35]} rotation={[0, -0.12, 0]}>
          <Character
            modelPath="/models/characters/player_investigator.glb"
            characterVariation="girl_investigator"
            animationState="sit"
            scale={0.85}
          />
        </group>

        <group position={[-0.45, 0.32, -0.35]} rotation={[0, 0.12, 0]}>
          <Character
            modelPath="/models/characters/player_investigator.glb"
            characterVariation="boy_investigator"
            animationState={isSpeaking ? 'talk' : 'sit'}
            scale={0.85}
          />
        </group>
      </group>
    </group>
  );
};
