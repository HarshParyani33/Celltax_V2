import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';

export type DateStage = 'walking' | 'sitting' | 'photo';

interface DateSceneProps {
  dateStage: DateStage;
}

export const DateScene: React.FC<DateSceneProps> = ({ dateStage }) => {
  const { camera } = useThree();
  const walkPairRef = useRef<THREE.Group>(null);
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (dateStage === 'walking') {
      // Both strolling happily along the wildflower hill path toward the picnic blanket
      if (walkPairRef.current) {
        const progress = Math.min(1, (t % 12) / 12);
        walkPairRef.current.position.z = THREE.MathUtils.lerp(4.2, 0.9, progress);
      }
      camTarget.current.set(3.2, 2.0, 4.6);
      lookTarget.current.set(0, 1.1, 1.4);
    } else if (dateStage === 'sitting') {
      camTarget.current.set(2.5, 1.45, 2.5);
      lookTarget.current.set(0, 0.78, -0.3);
    } else {
      // Photo pose camera front-3/4 angle
      camTarget.current.set(1.1, 1.4, 2.65);
      lookTarget.current.set(0, 0.85, -0.2);
    }

    camera.position.lerp(camTarget.current, Math.min(1, delta * 3.5));
    camera.lookAt(lookTarget.current);
  });

  return (
    <group name="sunsetPicnicDateScene">
      {/* Warm Romantic Golden-Rose Sky */}
      <color attach="background" args={['#f5af8a']} />
      <fog attach="fog" args={['#f5b592', 16, 58]} />

      <ambientLight intensity={0.85} color="#fff0dc" />
      <hemisphereLight color="#ffd7b0" groundColor="#786048" intensity={0.8} />
      <directionalLight
        position={[0, 8, -20]}
        intensity={1.75}
        color="#ffbe73"
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <pointLight position={[-1.4, 1.2, 0.4]} intensity={2.0} distance={6} color="#ffd080" />
      <pointLight position={[1.4, 1.2, 0.4]} intensity={2.0} distance={6} color="#ffd080" />

      {/* Sunset Orb & Shimmering Ocean Horizon */}
      <mesh position={[0, 4.5, -36]}>
        <sphereGeometry args={[5.8, 24, 24]} />
        <meshBasicMaterial color="#ffe599" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.0, -24]}>
        <planeGeometry args={[120, 60]} />
        <meshStandardMaterial color="#e08f79" roughness={0.3} metalness={0.25} />
      </mesh>

      {/* Hilltop Meadow Grass */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#7da162" roughness={0.92} />
      </mesh>

      {/* Checkered Rose-and-Cream Picnic Blanket */}
      <group position={[0, 0.02, -0.2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.8, 3.0]} />
          <meshStandardMaterial color="#faf6f0" roughness={0.9} />
        </mesh>
        {/* Red/Rose Plaid Stripes */}
        {[-1.2, -0.4, 0.4, 1.2].map((bx, i) => (
          <mesh key={`v-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[bx, 0.004, 0]}>
            <planeGeometry args={[0.38, 3.0]} />
            <meshStandardMaterial color="#d98a8c" roughness={0.9} />
          </mesh>
        ))}
        {[-0.9, 0, 0.9].map((bz, i) => (
          <mesh key={`h-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, bz]}>
            <planeGeometry args={[3.8, 0.34]} />
            <meshStandardMaterial color="#c96b70" roughness={0.9} opacity={0.45} transparent />
          </mesh>
        ))}
      </group>

      {/* Woven Picnic Basket, Bouquet Vase, Teacups & Fairy Lanterns */}
      <group position={[-1.25, 0, -0.75]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.62, 0.4, 0.46]} />
          <meshStandardMaterial color="#a67746" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.43, 0]} castShadow>
          <boxGeometry args={[0.66, 0.06, 0.5]} />
          <meshStandardMaterial color="#8c5f32" roughness={0.85} />
        </mesh>
      </group>

      {/* Bouquet resting in Ceramic Vase on Picnic Blanket */}
      <group position={[1.1, 0.02, -0.55]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.15, 0.32, 10]} />
          <meshStandardMaterial color="#fdfbf7" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color="#e06d7d" roughness={0.65} />
        </mesh>
        <mesh position={[0.12, 0.34, 0.08]} castShadow>
          <dodecahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#ffd166" roughness={0.65} />
        </mesh>
      </group>

      {/* Two Glowing Fairy Lanterns */}
      {[-1.7, 1.7].map((lx, idx) => (
        <group key={idx} position={[lx, 0.02, 0.9]}>
          <mesh position={[0, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 0.34, 8]} />
            <meshStandardMaterial color="#38261e" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#fff3b0" emissive="#ffcc66" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}

      {/* Wildflowers & Trees in Background */}
      {[
        [-4.2, -3.5],
        [-5.5, 1.5],
        [4.8, -3.2],
        [5.2, 2.2],
      ].map(([tx, tz], i) => (
        <group key={i} position={[tx, 0, tz]}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.28, 1.6, 7]} />
            <meshStandardMaterial color="#593a28" />
          </mesh>
          <mesh position={[0, 2.2, 0]} castShadow>
            <coneGeometry args={[1.5, 2.3, 7]} />
            <meshStandardMaterial color="#597d4d" />
          </mesh>
        </group>
      ))}

      <DreiSparkles count={70} scale={[10, 4, 10]} size={3.2} speed={0.4} color="#ffe08a" />

      {/* =========================================================
          BOTH CHARACTERS TOGETHER ON THEIR FIRST DATE
      ========================================================= */}
      {dateStage === 'walking' ? (
        <group ref={walkPairRef} position={[0, 0, 3.2]}>
          <group position={[-0.48, 0, 0]} rotation={[0, Math.PI, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              tintVariant="colleague"
              animationState="walk"
            />
          </group>
          <group position={[0.48, 0, 0]} rotation={[0, Math.PI, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              animationState="walk"
              heldProp="bouquet"
            />
          </group>
        </group>
      ) : (
        <group position={[0, 0.04, -0.15]}>
          {/* Colleague sitting on Left */}
          <group position={[-0.64, 0, 0]} rotation={[0, 0.2, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              tintVariant="colleague"
              animationState="sit"
              heldProp={dateStage === 'photo' ? 'camera' : 'none'}
            />
          </group>
          {/* Investigator sitting beside him on Right */}
          <group position={[0.64, 0, 0]} rotation={[0, -0.2, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              animationState="sit"
              heldProp={dateStage === 'photo' ? 'bouquet' : 'none'}
            />
          </group>
        </group>
      )}
    </group>
  );
};
