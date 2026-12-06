import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { RoomObstacle } from '../../types/game';

export const HALLWAY_OBSTACLES: RoomObstacle[] = [
  // Side wooden waiting benches tucked neatly near walls
  { id: 'hall-bench-west', kind: 'box', minX: -3.05, maxX: -2.25, minZ: 1.4, maxZ: 3.8 },
  { id: 'hall-bench-east', kind: 'box', minX: 2.25, maxX: 3.05, minZ: -5.4, maxZ: -3.0 },
  // Potted corridor ferns at corners
  { id: 'hall-plant-sw', kind: 'circle', x: -2.45, z: 9.8, radius: 0.45 },
  { id: 'hall-plant-se', kind: 'circle', x: 2.45, z: 9.8, radius: 0.45 },
  { id: 'hall-plant-nw', kind: 'circle', x: -2.45, z: -10.8, radius: 0.45 },
  { id: 'hall-plant-ne', kind: 'circle', x: 2.45, z: -10.8, radius: 0.45 },
];

interface HallwaySceneProps {
  doorOpen: boolean;
  onSelectDoor: () => void;
  showDoorPrompt: boolean;
}

const CORRIDOR_DOORS = [
  { side: -1, z: 7.4, roomNum: '201', label: 'FORENSICS' },
  { side: 1, z: 4.8, roomNum: '202', label: 'CASE FILES' },
  { side: -1, z: -0.2, roomNum: '203', label: 'PHOTO LAB' },
  { side: 1, z: -0.4, roomNum: '204', label: 'RECORDS' },
  { side: -1, z: -7.2, roomNum: '205', label: 'ARCHIVE' },
  { side: 1, z: -7.4, roomNum: '206', label: 'LOUNGE' },
];

const FRAMED_PHOTOS = [
  { side: -1, z: 3.6, tint: '#f3d0b5', accent: '#c96c5d', tilt: 0.03 },
  { side: 1, z: 8.0, tint: '#d9e5d6', accent: '#6f9c91', tilt: -0.02 },
  { side: 1, z: 2.0, tint: '#e4dff2', accent: '#7189b2', tilt: 0.02 },
  { side: -1, z: -3.6, tint: '#f6d8ae', accent: '#d6a64d', tilt: -0.03 },
  { side: 1, z: -4.2, tint: '#f2c8d2', accent: '#b86e83', tilt: 0.02 },
  { side: -1, z: -9.4, tint: '#e6d7c3', accent: '#8b3a2b', tilt: 0.01 },
];

const CEILING_LAMPS_Z = [9.0, 5.0, 1.0, -3.0, -7.0, -11.0];

export const HallwayScene: React.FC<HallwaySceneProps> = ({
  doorOpen,
  onSelectDoor,
  showDoorPrompt,
}) => {
  const leftDoorPivotRef = useRef<THREE.Group>(null);
  const rightDoorPivotRef = useRef<THREE.Group>(null);
  const openAmtRef = useRef(0);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const targetOpen = doorOpen ? 1.05 : 0.08;
    openAmtRef.current += (targetOpen - openAmtRef.current) * Math.min(1, delta * 3.5);
    if (leftDoorPivotRef.current) {
      leftDoorPivotRef.current.rotation.y = openAmtRef.current;
    }
    if (rightDoorPivotRef.current) {
      rightDoorPivotRef.current.rotation.y = -openAmtRef.current;
    }
  });

  return (
    <group name="openingHallwayScene">
      {/* Warm Cozy Hallway Lighting */}
      <color attach="background" args={['#3b2a22']} />
      <fog attach="fog" args={['#efe1d1', 16, 36]} />

      <ambientLight intensity={1.05} color="#fff1dc" />
      <hemisphereLight args={['#fff6e6', '#7b5842', 0.8]} />
      <directionalLight
        position={[3, 7.5, 6]}
        intensity={1.35}
        color="#ffe8c8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {/* Overhead Pendant Lights down the Corridor */}
      {CEILING_LAMPS_Z.map((lz, i) => (
        <group key={`lamp-${i}`} position={[0, 4.15, lz]}>
          {/* Brass suspension rod */}
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.5, 8]} />
            <meshStandardMaterial color="#b89246" metalness={0.5} roughness={0.35} />
          </mesh>
          {/* Warm shade dome */}
          <mesh position={[0, 0.02, 0]}>
            <coneGeometry args={[0.38, 0.22, 14]} />
            <meshStandardMaterial color="#8b3a2b" roughness={0.55} />
          </mesh>
          {/* Warm glowing bulb */}
          <mesh position={[0, -0.09, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial
              color="#fff4d2"
              emissive="#ffca7a"
              emissiveIntensity={1.8}
              roughness={0.2}
            />
          </mesh>
          {i % 2 === 0 && (
            <pointLight
              position={[0, -0.35, 0]}
              intensity={1.7}
              distance={10}
              color="#ffdca4"
            />
          )}
        </group>
      ))}

      {/* =========================================================
          FLOOR, RUNNER CARPET & BASE ARCHITECTURE
      ========================================================= */}
      {/* Main Hardwood Corridor Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.5]} receiveShadow>
        <planeGeometry args={[6.6, 27]} />
        <meshStandardMaterial color="#8e6243" roughness={0.78} />
      </mesh>

      {/* Subtle Wood Plank Stripes */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh
          key={`plank-${i}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.005, 11.5 - i * 1.9]}
          receiveShadow
        >
          <planeGeometry args={[6.4, 0.04]} />
          <meshStandardMaterial color="#6e4830" roughness={0.9} />
        </mesh>
      ))}

      {/* Center Crimson-Terracotta Runner Carpet with Gold Trim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.4]} receiveShadow>
        <planeGeometry args={[2.35, 24.4]} />
        <meshStandardMaterial color="#8b3a2b" roughness={0.92} />
      </mesh>
      {[-1.08, 1.08].map((trimX, idx) => (
        <mesh
          key={`trim-${idx}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[trimX, 0.015, -0.4]}
          receiveShadow
        >
          <planeGeometry args={[0.09, 24.2]} />
          <meshStandardMaterial color="#d4af37" roughness={0.65} />
        </mesh>
      ))}

      {/* Coffered Ceiling & Transverse Oak Beams */}
      <mesh position={[0, 4.5, -0.5]}>
        <boxGeometry args={[6.8, 0.2, 27.2]} />
        <meshStandardMaterial color="#e8d8c5" roughness={0.9} />
      </mesh>
      {[10, 6.5, 3, -0.5, -4, -7.5, -11].map((bz, i) => (
        <mesh key={`beam-${i}`} position={[0, 4.35, bz]}>
          <boxGeometry args={[6.5, 0.24, 0.28]} />
          <meshStandardMaterial color="#68432b" roughness={0.8} />
        </mesh>
      ))}

      {/* Left & Right Corridor Walls + Oak Wainscoting */}
      {[-3.25, 3.25].map((wx, idx) => (
        <group key={`wall-${idx}`} position={[wx, 0, -0.5]}>
          {/* Plaster Upper Wall */}
          <mesh position={[0, 2.25, 0]} receiveShadow>
            <boxGeometry args={[0.25, 4.5, 27.2]} />
            <meshStandardMaterial color="#efe4d4" roughness={0.92} />
          </mesh>
          {/* Oak Wainscoting Lower Trim */}
          <mesh position={[idx === 0 ? 0.14 : -0.14, 0.65, 0]} receiveShadow>
            <boxGeometry args={[0.06, 1.3, 27]} />
            <meshStandardMaterial color="#6e4830" roughness={0.78} />
          </mesh>
          {/* Dado Rail */}
          <mesh position={[idx === 0 ? 0.17 : -0.17, 1.32, 0]}>
            <boxGeometry args={[0.08, 0.09, 27]} />
            <meshStandardMaterial color="#523421" roughness={0.65} />
          </mesh>
          {/* Baseboard */}
          <mesh position={[idx === 0 ? 0.17 : -0.17, 0.09, 0]}>
            <boxGeometry args={[0.08, 0.18, 27]} />
            <meshStandardMaterial color="#4a2e1d" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* South Back Wall (Behind Spawn) */}
      <mesh position={[0, 2.25, 13.0]} receiveShadow>
        <boxGeometry args={[6.8, 4.5, 0.3]} />
        <meshStandardMaterial color="#e5d5c3" roughness={0.9} />
      </mesh>

      {/* =========================================================
          NUMBERED OFFICE & ARCHIVE DOORS ALONG BOTH WALLS
      ========================================================= */}
      {CORRIDOR_DOORS.map((door) => {
        const wallX = door.side * 3.12;
        const inward = -door.side;
        return (
          <group
            key={door.roomNum}
            position={[wallX, 0, door.z]}
            rotation={[0, door.side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            {/* Outer Door Casing */}
            <mesh position={[0, 1.32, 0]} castShadow>
              <boxGeometry args={[1.38, 2.64, 0.14]} />
              <meshStandardMaterial color="#4e3120" roughness={0.7} />
            </mesh>
            {/* Recessed Door Leaf */}
            <mesh position={[0, 1.26, 0.05]} castShadow>
              <boxGeometry args={[1.18, 2.48, 0.08]} />
              <meshStandardMaterial color="#7b5236" roughness={0.68} />
            </mesh>
            {/* Frosted Upper Glass Pane */}
            <mesh position={[0, 1.85, 0.095]}>
              <boxGeometry args={[0.78, 0.65, 0.03]} />
              <meshStandardMaterial
                color="#fff3dc"
                emissive="#ffd699"
                emissiveIntensity={0.28}
                roughness={0.3}
              />
            </mesh>
            {/* Brass Doorknob */}
            <mesh position={[0.42, 1.05, 0.13]}>
              <sphereGeometry args={[0.055, 10, 10]} />
              <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Brass Room Number Placard */}
            <mesh position={[0, 2.38, 0.1]}>
              <boxGeometry args={[0.56, 0.2, 0.03]} />
              <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
            </mesh>
            <Html position={[0, 2.38, 0.13 * Math.abs(inward)]} center distanceFactor={9}>
              <div className="px-1.5 py-0.5 rounded bg-[#38261e]/90 text-[#f5e1a4] border border-[#d4af37]/60 text-[8px] font-mono font-bold tracking-wider whitespace-nowrap pointer-events-none">
                {door.roomNum} • {door.label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* =========================================================
          FRAMED INVESTIGATION PHOTOGRAPHS & CORK MEMO FRAMES
      ========================================================= */}
      {FRAMED_PHOTOS.map((frame, i) => (
        <group
          key={`frame-${i}`}
          position={[frame.side * 3.09, 2.05, frame.z]}
          rotation={[0, frame.side < 0 ? Math.PI / 2 : -Math.PI / 2, frame.tilt]}
        >
          {/* Brass Frame */}
          <mesh castShadow>
            <boxGeometry args={[0.92, 0.72, 0.06]} />
            <meshStandardMaterial color="#c5a059" metalness={0.45} roughness={0.35} />
          </mesh>
          {/* Warm Photo Mat */}
          <mesh position={[0, 0, 0.035]}>
            <boxGeometry args={[0.78, 0.58, 0.02]} />
            <meshStandardMaterial color="#fdfbf7" roughness={0.85} />
          </mesh>
          {/* Investigation Snapshot Motif */}
          <mesh position={[0, 0.03, 0.05]}>
            <boxGeometry args={[0.62, 0.4, 0.015]} />
            <meshStandardMaterial color={frame.tint} roughness={0.75} />
          </mesh>
          {/* Red Pushpin & Accent Detail */}
          <mesh position={[0, 0.06, 0.065]}>
            <boxGeometry args={[0.22, 0.18, 0.015]} />
            <meshStandardMaterial color={frame.accent} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.21, 0.065]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#b82929" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* =========================================================
          COZY CORRIDOR WAITING BENCHES & POTTED FERNS
      ========================================================= */}
      <group position={[-2.62, 0, 2.6]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.1, 2.2]} />
          <meshStandardMaterial color="#875c3e" roughness={0.7} />
        </mesh>
        {[-0.85, 0.85].map((lz, i) => (
          <mesh key={i} position={[0, 0.22, lz]} castShadow>
            <boxGeometry args={[0.56, 0.44, 0.12]} />
            <meshStandardMaterial color="#5c3c27" roughness={0.75} />
          </mesh>
        ))}
      </group>

      <group position={[2.62, 0, -4.2]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.1, 2.2]} />
          <meshStandardMaterial color="#875c3e" roughness={0.7} />
        </mesh>
        {[-0.85, 0.85].map((lz, i) => (
          <mesh key={i} position={[0, 0.22, lz]} castShadow>
            <boxGeometry args={[0.56, 0.44, 0.12]} />
            <meshStandardMaterial color="#5c3c27" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {[
        [-2.45, 0, 9.8],
        [2.45, 0, 9.8],
        [-2.45, 0, -10.8],
        [2.45, 0, -10.8],
      ].map(([px, py, pz], idx) => (
        <group key={`hall-plant-${idx}`} position={[px, py, pz]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.19, 0.56, 10]} />
            <meshStandardMaterial color="#b56b4d" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.75, 0]} castShadow>
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color="#588157" roughness={0.85} />
          </mesh>
          <mesh position={[0.12, 0.96, -0.08]} castShadow>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#6a994e" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* =========================================================
          DESTINATION: ROOM 207 — INVESTIGATION STUDIO DOUBLE DOORS
      ========================================================= */}
      <group position={[0, 0, -13.2]}>
        {/* Warm Studio Glow Backdrop behind the Double Doors */}
        <mesh position={[0, 1.8, -0.7]}>
          <planeGeometry args={[5.5, 4.2]} />
          <meshStandardMaterial
            color="#ffdfb3"
            emissive="#ffb86c"
            emissiveIntensity={1.15}
            roughness={0.4}
          />
        </mesh>
        <pointLight position={[0, 2.2, -0.2]} intensity={2.4} distance={9} color="#ffd08a" />

        {/* Surrounding Plaster Wall flanking Destination Doorway */}
        <mesh position={[-2.25, 2.25, 0]} receiveShadow>
          <boxGeometry args={[2.1, 4.5, 0.35]} />
          <meshStandardMaterial color="#efe4d4" roughness={0.9} />
        </mesh>
        <mesh position={[2.25, 2.25, 0]} receiveShadow>
          <boxGeometry args={[2.1, 4.5, 0.35]} />
          <meshStandardMaterial color="#efe4d4" roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.65, 0]} receiveShadow>
          <boxGeometry args={[2.5, 1.7, 0.35]} />
          <meshStandardMaterial color="#efe4d4" roughness={0.9} />
        </mesh>

        {/* Grand Wooden Doorway Arch Frame */}
        <mesh position={[-1.24, 1.4, 0.14]} castShadow>
          <boxGeometry args={[0.18, 2.9, 0.24]} />
          <meshStandardMaterial color="#4e3120" roughness={0.68} />
        </mesh>
        <mesh position={[1.24, 1.4, 0.14]} castShadow>
          <boxGeometry args={[0.18, 2.9, 0.24]} />
          <meshStandardMaterial color="#4e3120" roughness={0.68} />
        </mesh>
        <mesh position={[0, 2.86, 0.14]} castShadow>
          <boxGeometry args={[2.68, 0.24, 0.28]} />
          <meshStandardMaterial color="#4e3120" roughness={0.68} />
        </mesh>

        {/* Overhead Gold Sign Plate */}
        <mesh position={[0, 3.32, 0.2]}>
          <boxGeometry args={[2.15, 0.42, 0.08]} />
          <meshStandardMaterial color="#38261e" roughness={0.5} />
        </mesh>
        <Html position={[0, 3.32, 0.3]} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={onSelectDoor}
            className={`px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold tracking-wider whitespace-nowrap shadow-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
              showDoorPrompt
                ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-110 animate-pulse'
                : 'bg-[#38261e]/95 text-[#f5e1a4] border border-[#d4af37]'
            }`}
          >
            <span>ROOM 207 // INVESTIGATION STUDIO</span>
            {showDoorPrompt && (
              <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded text-[9px] font-black">
                [E]
              </span>
            )}
          </button>
        </Html>

        {/* Left Hinged Double Door */}
        <group ref={leftDoorPivotRef} position={[-1.12, 0, 0.12]}>
          <group position={[0.56, 0, 0]}>
            <mesh position={[0, 1.38, 0]} castShadow onClick={onSelectDoor}>
              <boxGeometry args={[1.1, 2.74, 0.09]} />
              <meshStandardMaterial color="#7b5236" roughness={0.65} />
            </mesh>
            <mesh position={[0, 1.92, 0.05]}>
              <boxGeometry args={[0.72, 0.88, 0.025]} />
              <meshStandardMaterial
                color="#ffebc7"
                emissive="#ffc978"
                emissiveIntensity={0.48}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0.42, 1.15, 0.09]}>
              <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
              <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        </group>

        {/* Right Hinged Double Door */}
        <group ref={rightDoorPivotRef} position={[1.12, 0, 0.12]}>
          <group position={[-0.56, 0, 0]}>
            <mesh position={[0, 1.38, 0]} castShadow onClick={onSelectDoor}>
              <boxGeometry args={[1.1, 2.74, 0.09]} />
              <meshStandardMaterial color="#7b5236" roughness={0.65} />
            </mesh>
            <mesh position={[0, 1.92, 0.05]}>
              <boxGeometry args={[0.72, 0.88, 0.025]} />
              <meshStandardMaterial
                color="#ffebc7"
                emissive="#ffc978"
                emissiveIntensity={0.48}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[-0.42, 1.15, 0.09]}>
              <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
              <meshStandardMaterial color="#d4af37" metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};
