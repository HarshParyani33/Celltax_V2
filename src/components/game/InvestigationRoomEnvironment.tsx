import React from 'react';
import { Html, Line } from '@react-three/drei';
import {
  EVIDENCE_BOARD_CARDS,
  EVIDENCE_CONNECTION_RULES,
  STATION_COORDS,
  WITNESS_NPCS,
} from '../../data/witnessGameData';
import type { InteractiveStationType } from '../../types/game';

interface InvestigationRoomEnvironmentProps {
  nearbyTargetId: string | null;
  completedConnectionIds: string[];
  puzzleSolved: boolean;
  showLabels?: boolean;
  onSelectStation: (station: InteractiveStationType) => void;
}

export const InvestigationRoomEnvironment: React.FC<InvestigationRoomEnvironmentProps> = ({
  nearbyTargetId,
  completedConnectionIds,
  puzzleSolved,
  showLabels = true,
  onSelectStation,
}) => {
  const isDeskNear = nearbyTargetId === 'area-a-witness-desk';
  const isRecordingNear = nearbyTargetId === 'file-07-unidentified';
  const isScrapbookNear = nearbyTargetId === 'area-b-scrapbook-table';
  const isBoardNear = nearbyTargetId === 'area-c-evidence-board';

  // Map 2D board percentages onto 3D coordinates of the North Wall Corkboard
  const boardPosTo3D = (xPct: number, yPct: number): [number, number, number] => {
    const worldX = STATION_COORDS.evidenceBoardWall[0] + ((xPct - 50) / 100) * 4.4;
    const worldY = STATION_COORDS.evidenceBoardWall[1] + ((50 - yPct) / 100) * 2.3;
    const worldZ = STATION_COORDS.evidenceBoardWall[2] + 0.09;
    return [worldX, worldY, worldZ];
  };

  return (
    <group name="enclosedInvestigationRoom">
      {/* Warm Atmospheric Lighting */}
      <ambientLight intensity={0.58} color="#fff6eb" />
      <hemisphereLight color="#ffdcb8" groundColor="#7a5b47" intensity={0.62} />

      {/* Warm Golden Sunset Sunlight pouring through West & North windows */}
      <directionalLight
        position={[-16, 18, 10]}
        intensity={1.35}
        color="#ffd29d"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />

      {/* Overhead cozy ceiling pendant warm fill lights */}
      <pointLight position={[0, 4.1, 0.5]} intensity={1.8} distance={16} decay={2} color="#ffdfb3" />
      <pointLight position={[-5.5, 2.2, -2.5]} intensity={2.4} distance={9} decay={2} color="#ffd08a" />
      <pointLight position={[6.0, 2.2, 3.0]} intensity={2.1} distance={8} decay={2} color="#ffda9e" />
      <pointLight position={[1.8, 3.4, -7.2]} intensity={2.3} distance={9} decay={2} color="#ffe3b8" />

      <fog attach="fog" args={['#f5ebe0', 18, 42]} />

      {/* =========================================================
          ENCLOSED ROOM SHELL: Floor, Walls, Ceiling Beams, Rug
      ========================================================= */}
      {/* Hardwood Floor Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[20.2, 17.2]} />
        <meshStandardMaterial color="#b68a63" roughness={0.82} />
      </mesh>

      {/* Subtle floor plank stripes */}
      {Array.from({ length: 11 }).map((_, idx) => (
        <mesh
          key={idx}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.004, -7.5 + idx * 1.5]}
          receiveShadow
        >
          <planeGeometry args={[19.8, 0.04]} />
          <meshStandardMaterial color="#916845" roughness={0.9} />
        </mesh>
      ))}

      {/* Central Woven Cozy Rug */}
      <group position={[-0.2, 0.01, 0.6]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[7.4, 5.2]} />
          <meshStandardMaterial color="#e8d6c3" roughness={0.95} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
          <ringGeometry args={[2.1, 2.35, 32]} />
          <meshStandardMaterial color="#c27d73" roughness={0.9} />
        </mesh>
      </group>

      {/* NORTH WALL (z = -8.5) */}
      <group position={[0, 2.3, -8.55]}>
        <mesh receiveShadow>
          <boxGeometry args={[20.5, 4.6, 0.4]} />
          <meshStandardMaterial color="#efe3d4" roughness={0.85} />
        </mesh>
        {/* Lower Timber Wainscoting */}
        <mesh position={[0, -1.65, 0.22]} receiveShadow>
          <boxGeometry args={[20.1, 1.3, 0.08]} />
          <meshStandardMaterial color="#6e4a35" roughness={0.78} />
        </mesh>
      </group>

      {/* SOUTH WALL (z = +8.5, low-cut back framing or frosted glass exit door) */}
      <group position={[0, 2.3, 8.55]}>
        <mesh receiveShadow>
          <boxGeometry args={[20.5, 4.6, 0.4]} />
          <meshStandardMaterial color="#efe3d4" roughness={0.85} />
        </mesh>
        <mesh position={[0, -1.65, -0.22]} receiveShadow>
          <boxGeometry args={[20.1, 1.3, 0.08]} />
          <meshStandardMaterial color="#6e4a35" roughness={0.78} />
        </mesh>
        {/* Cozy Double Exit Door on South Wall (leads out to Scenic Overlook drive) */}
        <group position={[0, -0.45, -0.22]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.5, 3.1, 0.14]} />
            <meshStandardMaterial color="#573827" roughness={0.7} />
          </mesh>
          <mesh position={[-0.55, 0.2, -0.08]}>
            <planeGeometry args={[0.8, 1.4]} />
            <meshStandardMaterial color="#ffd89c" emissive="#ffd89c" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0.55, 0.2, -0.08]}>
            <planeGeometry args={[0.8, 1.4]} />
            <meshStandardMaterial color="#ffd89c" emissive="#ffd89c" emissiveIntensity={0.35} />
          </mesh>
        </group>
      </group>

      {/* WEST WALL (x = -10.0) with Two Warm Sunset Windows */}
      <group position={[-10.05, 2.3, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.4, 4.6, 17.5]} />
          <meshStandardMaterial color="#eae0d2" roughness={0.85} />
        </mesh>
        <mesh position={[0.22, -1.65, 0]} receiveShadow>
          <boxGeometry args={[0.08, 1.3, 17.0]} />
          <meshStandardMaterial color="#6e4a35" roughness={0.78} />
        </mesh>
        {/* Two Glowing Golden Sunset Window Panes */}
        {[-3.2, 2.2].map((wz, i) => (
          <group key={i} position={[0.24, 0.45, wz]}>
            <mesh>
              <boxGeometry args={[0.08, 2.3, 2.8]} />
              <meshStandardMaterial color="#593a28" roughness={0.7} />
            </mesh>
            <mesh position={[0.03, 0, 0]}>
              <boxGeometry args={[0.04, 2.0, 2.5]} />
              <meshStandardMaterial
                color="#ffe0a6"
                emissive="#ffbe6b"
                emissiveIntensity={0.55}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* EAST WALL (x = +10.0) with Tall Decorative Window */}
      <group position={[10.05, 2.3, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[0.4, 4.6, 17.5]} />
          <meshStandardMaterial color="#eae0d2" roughness={0.85} />
        </mesh>
        <mesh position={[-0.22, -1.65, 0]} receiveShadow>
          <boxGeometry args={[0.08, 1.3, 17.0]} />
          <meshStandardMaterial color="#6e4a35" roughness={0.78} />
        </mesh>
        <group position={[-0.24, 0.45, -1.6]}>
          <mesh>
            <boxGeometry args={[0.08, 2.3, 2.8]} />
            <meshStandardMaterial color="#593a28" roughness={0.7} />
          </mesh>
          <mesh position={[-0.03, 0, 0]}>
            <boxGeometry args={[0.04, 2.0, 2.5]} />
            <meshStandardMaterial
              color="#ffe5ba"
              emissive="#ffcb85"
              emissiveIntensity={0.45}
            />
          </mesh>
        </group>
      </group>

      {/* Overhead Decorative Ceiling Beams (High at y=4.55 so camera stays clear below) */}
      {[-5.5, 0, 5.5].map((bz, idx) => (
        <mesh key={idx} position={[0, 4.55, bz]} castShadow>
          <boxGeometry args={[20.0, 0.28, 0.36]} />
          <meshStandardMaterial color="#5c3d2e" roughness={0.8} />
        </mesh>
      ))}

      {/* =========================================================
          AREA A: WITNESS DESK ([-5.5, 0, -2.5])
          Large wooden desk + 8 folders + portraits + lamp + props
      ========================================================= */}
      <group
        position={STATION_COORDS.witnessDesk}
        name="areaAWitnessDesk"
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('witness_desk');
        }}
      >
        {/* Main Wooden Tabletop */}
        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 0.14, 1.8]} />
          <meshStandardMaterial color="#754c32" roughness={0.68} />
        </mesh>
        {/* Desk Front Modesty Panel */}
        <mesh position={[0, 0.44, 0.72]} castShadow receiveShadow>
          <boxGeometry args={[3.3, 0.76, 0.12]} />
          <meshStandardMaterial color="#5f3b24" roughness={0.75} />
        </mesh>
        {/* Drawer Pedestals Left & Right */}
        {[-1.35, 1.35].map((dx, i) => (
          <mesh key={i} position={[dx, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.84, 1.62]} />
            <meshStandardMaterial color="#664028" roughness={0.72} />
          </mesh>
        ))}

        {/* Desk Blotter */}
        <mesh position={[0, 0.96, 0.1]} receiveShadow>
          <boxGeometry args={[2.1, 0.02, 1.1]} />
          <meshStandardMaterial color="#3b5246" roughness={0.85} />
        </mesh>

        {/* 6 Physical Witness Folders spread neatly across Desk Right */}
        {WITNESS_NPCS.map((w, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const fx = -0.18 + col * 0.56;
          const fz = -0.16 + row * 0.44;
          return (
            <group key={w.id} position={[fx, 0.985, fz]} rotation={[0, (idx % 3 - 1) * 0.1, 0]}>
              {/* Kraft/Colored Folder */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.38, 0.025, 0.28]} />
                <meshStandardMaterial color="#e6c89c" roughness={0.8} />
              </mesh>
              {/* Colored Accent Tab & Mini Portrait */}
              <mesh position={[-0.08, 0.018, -0.02]}>
                <boxGeometry args={[0.14, 0.01, 0.16]} />
                <meshStandardMaterial color={w.accentColor} roughness={0.5} />
              </mesh>
              {/* White Paper Sheet poking out */}
              <mesh position={[0.05, 0.015, 0.02]}>
                <boxGeometry args={[0.24, 0.008, 0.2]} />
                <meshStandardMaterial color="#faf6f0" roughness={0.9} />
              </mesh>
            </group>
          );
        })}

        {/* Classified File 07 — Unidentified Audio Recording Binder + Tape Prop (Distinct Obsidian & Brass) */}
        <group
          position={[-1.22, 0.99, 0.36]}
          rotation={[0, 0.18, 0]}
          name="mysteryRecordingFile07"
          onClick={(e) => {
            e.stopPropagation();
            onSelectStation('mystery_recording');
          }}
        >
          {/* Obsidian Case Binder */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.46, 0.04, 0.34]} />
            <meshStandardMaterial color="#231c18" roughness={0.55} />
          </mesh>
          {/* Crimson Classified Seal Band */}
          <mesh position={[0, 0.022, 0]}>
            <boxGeometry args={[0.47, 0.008, 0.09]} />
            <meshStandardMaterial color="#8b3a2b" roughness={0.5} />
          </mesh>
          {/* Brushed Brass Clasp & Mini Reel/Cassette Tape Indicator */}
          <mesh position={[0.16, 0.024, 0]}>
            <boxGeometry args={[0.06, 0.012, 0.12]} />
            <meshStandardMaterial color="#d4af37" metalness={0.6} roughness={0.3} />
          </mesh>
          {[-0.06, 0.06].map((rx, i) => (
            <mesh key={i} position={[rx - 0.03, 0.026, -0.09]}>
              <cylinderGeometry args={[0.032, 0.032, 0.012, 10]} />
              <meshStandardMaterial color="#f5cf6e" emissive="#d4af37" emissiveIntensity={0.45} />
            </mesh>
          ))}
          {showLabels && (
            <Html position={[0, 0.55, 0]} center zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectStation('mystery_recording');
                }}
                className={`px-2.5 py-1 rounded-full text-[9px] font-mono font-bold tracking-wider whitespace-nowrap shadow-lg transition-all cursor-pointer flex items-center space-x-1 ${
                  isRecordingNear
                    ? 'bg-[#d4af37] text-[#1f1916] border-2 border-[#faf6f0] scale-110'
                    : 'bg-[#1f1916]/95 text-[#f5cf6e] border border-[#d4af37]/80 hover:bg-[#332722]'
                }`}
              >
                <span>FILE 07 // AUDIO CLUE</span>
                {isRecordingNear && (
                  <span className="bg-[#8b3a2b] text-white px-1 rounded text-[8px] font-black">
                    [E]
                  </span>
                )}
              </button>
            </Html>
          )}
        </group>

        {/* Desk Brass Lamp */}
        <group position={[-1.4, 0.95, -0.5]}>
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.08, 12]} />
            <meshStandardMaterial color="#c5a059" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.48, 8]} />
            <meshStandardMaterial color="#c5a059" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0.08, 0.5, 0.08]} rotation={[0.3, 0, -0.3]} castShadow>
            <coneGeometry args={[0.2, 0.22, 10]} />
            <meshStandardMaterial color="#4f772d" roughness={0.5} />
          </mesh>
          <mesh position={[0.08, 0.42, 0.08]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color="#ffe5a3" emissive="#ffcc66" emissiveIntensity={1.5} />
          </mesh>
        </group>

        {/* Framed Portrait + Coffee Mug + Magnifier */}
        <group position={[1.38, 0.96, -0.45]} rotation={[0, -0.35, 0]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.28, 0.34, 0.05]} />
            <meshStandardMaterial color="#c5a059" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.16, 0.03]}>
            <planeGeometry args={[0.2, 0.26]} />
            <meshStandardMaterial color="#fae8e6" />
          </mesh>
        </group>

        <mesh position={[1.25, 1.02, 0.35]} castShadow>
          <cylinderGeometry args={[0.08, 0.07, 0.16, 10]} />
          <meshStandardMaterial color="#d99b9b" roughness={0.5} />
        </mesh>

        {/* Wooden Chair behind Desk */}
        <group position={[0, 0, -1.6]}>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.1, 0.72]} />
            <meshStandardMaterial color="#8c5e58" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.92, -0.31]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.8, 0.1]} />
            <meshStandardMaterial color="#8c5e58" roughness={0.75} />
          </mesh>
        </group>

        {/* Overhead Interactive Area Label */}
        {showLabels && (
          <Html position={[0, 2.05, 0]} center zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={() => onSelectStation('witness_desk')}
              className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center space-x-1.5 ${
                isDeskNear
                  ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-110'
                  : 'bg-[#fdfbf7]/90 text-[#38261e] border border-[#c5a059]'
              }`}
            >
              <span>AREA A: WITNESS DESK</span>
              {isDeskNear && (
                <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded text-[9px] font-black">
                  [E]
                </span>
              )}
            </button>
          </Html>
        )}
      </group>

      {/* =========================================================
          AREA B: SCRAPBOOK TABLE ([6.0, 0, 3.0])
          Cozy round table + physical 3D leather Scrapbook + lamp + tea
      ========================================================= */}
      <group
        position={STATION_COORDS.scrapbookTable}
        name="areaBScrapbookTable"
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('scrapbook');
        }}
      >
        {/* Pedestal Table */}
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.32, 1.32, 0.1, 24]} />
          <meshStandardMaterial color="#8c5d3c" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.41, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.28, 0.82, 12]} />
          <meshStandardMaterial color="#633e25" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.7, 0.78, 0.1, 16]} />
          <meshStandardMaterial color="#633e25" roughness={0.75} />
        </mesh>

        {/* Physical 3D Leather Scrapbook resting open on the table */}
        <group position={[-0.1, 0.9, 0.15]} rotation={[0, -0.35, 0]}>
          {/* Leather Binding Cover */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.05, 0.64]} />
            <meshStandardMaterial color="#6b2e26" roughness={0.65} />
          </mesh>
          {/* Left Page Stack */}
          <mesh position={[-0.21, 0.04, 0]} rotation={[0, 0, 0.05]} castShadow>
            <boxGeometry args={[0.39, 0.04, 0.56]} />
            <meshStandardMaterial color="#faf3e6" roughness={0.9} />
          </mesh>
          {/* Right Page Stack */}
          <mesh position={[0.21, 0.04, 0]} rotation={[0, 0, -0.05]} castShadow>
            <boxGeometry args={[0.39, 0.04, 0.56]} />
            <meshStandardMaterial color="#fdfbf7" roughness={0.9} />
          </mesh>
          {/* Red Ribbon Bookmark */}
          <mesh position={[0, 0.065, 0.12]}>
            <boxGeometry args={[0.04, 0.01, 0.42]} />
            <meshStandardMaterial color="#d4af37" roughness={0.4} />
          </mesh>
          {/* Mini Polaroid tucked on right page */}
          <mesh position={[0.22, 0.068, -0.05]} rotation={[0, 0.1, 0]}>
            <boxGeometry args={[0.2, 0.01, 0.22]} />
            <meshStandardMaterial color="#f2c8cc" roughness={0.7} />
          </mesh>
        </group>

        {/* Cozy Table Lamp & Wildflower Vase */}
        <group position={[0.62, 0.87, -0.45]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, 0.32, 10]} />
            <meshStandardMaterial color="#d4af37" roughness={0.4} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, 0.24, 12]} />
            <meshStandardMaterial
              color="#fff1d6"
              emissive="#ffd699"
              emissiveIntensity={0.6}
              roughness={0.6}
            />
          </mesh>
        </group>

        {/* Tiny Teacup & Wildflower Bud Vase */}
        <mesh position={[-0.72, 0.94, -0.35]} castShadow>
          <cylinderGeometry args={[0.08, 0.06, 0.14, 10]} />
          <meshStandardMaterial color="#f5d5ce" roughness={0.4} />
        </mesh>
        <group position={[0.58, 0.97, 0.42]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.09, 0.2, 10]} />
            <meshStandardMaterial color="#9caf88" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <dodecahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#e07a8b" roughness={0.7} />
          </mesh>
        </group>

        {/* Cozy Reading Armchair beside table */}
        <group position={[1.8, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.36, 0.88]} />
            <meshStandardMaterial color="#b56c63" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.78, -0.34]} castShadow receiveShadow>
            <boxGeometry args={[0.92, 0.65, 0.2]} />
            <meshStandardMaterial color="#a35b52" roughness={0.85} />
          </mesh>
        </group>

        {/* Overhead Interactive Area Label */}
        {showLabels && (
          <Html position={[0, 1.95, 0]} center zIndexRange={[10, 0]}>
            <button
              type="button"
              onClick={() => onSelectStation('scrapbook')}
              className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center space-x-1.5 ${
                isScrapbookNear
                  ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-110'
                  : 'bg-[#fdfbf7]/90 text-[#38261e] border border-[#c5a059]'
              }`}
            >
              <span>AREA B: SCRAPBOOK TABLE</span>
              {isScrapbookNear && (
                <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded text-[9px] font-black">
                  [E]
                </span>
              )}
            </button>
          </Html>
        )}
      </group>

      {/* =========================================================
          AREA C: WALL EVIDENCE CORKBOARD ([1.8, 2.2, -8.2])
          With live 3D strings updated as connections are solved!
      ========================================================= */}
      <group
        name="areaCEvidenceBoard"
        onClick={(e) => {
          e.stopPropagation();
          onSelectStation('evidence_board');
        }}
      >
        <group position={STATION_COORDS.evidenceBoardWall}>
          {/* Wooden Outer Frame */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[5.0, 2.8, 0.12]} />
            <meshStandardMaterial color="#593825" roughness={0.75} />
          </mesh>
          {/* Cork Surface */}
          <mesh position={[0, 0, 0.05]} receiveShadow>
            <boxGeometry args={[4.7, 2.5, 0.05]} />
            <meshStandardMaterial color="#c99e6e" roughness={0.92} />
          </mesh>
          {/* Brass Gallery Sconce Light Bar above Board */}
          <mesh position={[0, 1.55, 0.35]} castShadow>
            <boxGeometry args={[1.4, 0.1, 0.15]} />
            <meshStandardMaterial color="#c5a059" roughness={0.35} metalness={0.4} />
          </mesh>
        </group>

        {/* 3D Pinned Cards on the Corkboard */}
        {EVIDENCE_BOARD_CARDS.map((card) => {
          const pos = boardPosTo3D(card.boardPos.x, card.boardPos.y);
          return (
            <group key={card.id} position={pos}>
              <mesh castShadow>
                <boxGeometry args={[0.42, 0.3, 0.02]} />
                <meshStandardMaterial color="#fdfbf7" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.11, 0.02]}>
                <sphereGeometry args={[0.032, 8, 8]} />
                <meshStandardMaterial color={card.pinColor} />
              </mesh>
            </group>
          );
        })}

        {/* 3D Connected Red/Gold Strings between Solved Evidence Pairs */}
        {EVIDENCE_CONNECTION_RULES.filter((r) => completedConnectionIds.includes(r.id)).map((rule) => {
          const cA = EVIDENCE_BOARD_CARDS.find((c) => c.id === rule.cardA);
          const cB = EVIDENCE_BOARD_CARDS.find((c) => c.id === rule.cardB);
          if (!cA || !cB) return null;
          const pA = boardPosTo3D(cA.boardPos.x, cA.boardPos.y);
          const pB = boardPosTo3D(cB.boardPos.x, cB.boardPos.y);
          const mid: [number, number, number] = [
            (pA[0] + pB[0]) / 2,
            (pA[1] + pB[1]) / 2 - 0.08,
            pA[2] + 0.03,
          ];
          return (
            <Line
              key={rule.id}
              points={[
                [pA[0], pA[1] + 0.11, pA[2] + 0.03],
                mid,
                [pB[0], pB[1] + 0.11, pB[2] + 0.03],
              ]}
              color="#c23b3b"
              lineWidth={2.5}
            />
          );
        })}

        {/* Low Credenza Cabinet below Evidence Board */}
        <mesh position={[1.8, 0.42, -7.6]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.84, 1.1]} />
          <meshStandardMaterial color="#6b442d" roughness={0.75} />
        </mesh>

        {/* Overhead Interactive Area Label */}
        {showLabels && (
          <Html
            position={[STATION_COORDS.evidenceBoardWall[0], 3.85, STATION_COORDS.evidenceBoardWall[2] + 0.4]}
            center
            zIndexRange={[10, 0]}
          >
            <button
              type="button"
              onClick={() => onSelectStation('evidence_board')}
              className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider whitespace-nowrap shadow-md transition-all cursor-pointer flex items-center space-x-1.5 ${
                isBoardNear
                  ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-110'
                  : puzzleSolved
                  ? 'bg-[#eef3ea] text-[#3b5239] border border-[#4f772d]'
                  : 'bg-[#fdfbf7]/90 text-[#38261e] border border-[#c5a059]'
              }`}
            >
              <span>
                AREA C: EVIDENCE BOARD ({completedConnectionIds.length}/{EVIDENCE_CONNECTION_RULES.length})
              </span>
              {isBoardNear && (
                <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded text-[9px] font-black">
                  [E]
                </span>
              )}
            </button>
          </Html>
        )}
      </group>

      {/* =========================================================
          COZY LOUNGE & STORYTELLING FURNITURE (Partner rendered dynamically via CompanionController)
      ========================================================= */}
      {/* South-West Reading Sofa */}
      <group position={[-6.2, 0, 4.75]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.4, 1.1]} />
          <meshStandardMaterial color="#c47c75" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.72, -0.4]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.65, 0.28]} />
          <meshStandardMaterial color="#b36861" roughness={0.85} />
        </mesh>
        {/* Cozy Throw Pillows */}
        <mesh position={[-0.85, 0.62, -0.1]} rotation={[0, 0.2, 0.25]} castShadow>
          <boxGeometry args={[0.38, 0.36, 0.18]} />
          <meshStandardMaterial color="#f2d6a2" roughness={0.85} />
        </mesh>
        <mesh position={[0.85, 0.62, -0.1]} rotation={[0, -0.2, -0.2]} castShadow>
          <boxGeometry args={[0.38, 0.36, 0.18]} />
          <meshStandardMaterial color="#9caf88" roughness={0.85} />
        </mesh>
      </group>

      {/* North-West Bookshelf */}
      <group position={[-9.0, 0, -5.8]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 2.8, 3.6]} />
          <meshStandardMaterial color="#613d29" roughness={0.78} />
        </mesh>
        {/* Colored Book Rows */}
        {[0.7, 1.35, 2.0].map((sy, r) => (
          <group key={r} position={[0.32, sy, 0]}>
            {[-1.2, -0.8, -0.4, 0.1, 0.5, 0.95, 1.3].map((bz, b) => (
              <mesh key={b} position={[0, 0, bz]} castShadow>
                <boxGeometry args={[0.35, 0.34 + ((b + r) % 3) * 0.05, 0.14]} />
                <meshStandardMaterial
                  color={['#c96c5d', '#6f9c91', '#d6a64d', '#7189b2', '#9878a8', '#b86e83', '#8c5e58'][b]}
                  roughness={0.7}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* North-East Archive Cabinet */}
      <group position={[8.9, 0, -6.0]}>
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 2.2, 3.2]} />
          <meshStandardMaterial color="#68432d" roughness={0.78} />
        </mesh>
      </group>

      {/* South-East Coffee Cart */}
      <group position={[3.6, 0, 6.4]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.1, 1.0]} />
          <meshStandardMaterial color="#875c3e" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.28, 0.68, 0.88]} />
          <meshStandardMaterial color="#f2e6d6" roughness={0.8} />
        </mesh>
        {/* Coffee Cups & Mini Birthday Pastry Stand */}
        <mesh position={[-0.3, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.08, 0.18, 10]} />
          <meshStandardMaterial color="#fdfbf7" roughness={0.4} />
        </mesh>
        <mesh position={[0.28, 0.88, 0.1]} castShadow>
          <cylinderGeometry args={[0.24, 0.16, 0.22, 12]} />
          <meshStandardMaterial color="#f5c6c0" roughness={0.6} />
        </mesh>
      </group>

      {/* Central-East Structural Pillar & Indoor Potted Plants */}
      <group position={[4.5, 0, -1.8]}>
        <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.42, 4.5, 12]} />
          <meshStandardMaterial color="#dfd2c0" roughness={0.85} />
        </mesh>
      </group>

      {[
        [8.6, 0, 0.2],
        [-8.8, 0, 0.2],
        [4.8, 0, -6.8],
      ].map(([px, py, pz], idx) => (
        <group key={idx} position={[px, py, pz]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.22, 0.56, 10]} />
            <meshStandardMaterial color="#b56b4d" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <dodecahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color="#588157" roughness={0.85} />
          </mesh>
          <mesh position={[0.16, 1.0, -0.1]} castShadow>
            <dodecahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color="#6a994e" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
