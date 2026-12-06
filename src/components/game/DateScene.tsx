import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Sparkles as DreiSparkles } from '@react-three/drei';
import { Character } from './Character';
import { SunsetSeasideBackdrop } from './SunsetSeasideBackdrop';

export type DateStage = 'walking' | 'sitting' | 'photo';

interface DateSceneProps {
  dateStage: DateStage;
  momoTasted?: boolean;
  onTasteMomo?: () => void;
}

const DiningChair: React.FC<{
  position: [number, number, number];
  rotationY: number;
}> = ({ position, rotationY }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Four Tapered Dark-Wood Legs */}
    {[
      [-0.22, 0.17, -0.22],
      [0.22, 0.17, -0.22],
      [-0.22, 0.17, 0.22],
      [0.22, 0.17, 0.22],
    ].map(([lx, ly, lz], i) => (
      <mesh key={i} position={[lx, ly, lz]} castShadow>
        <cylinderGeometry args={[0.032, 0.025, 0.34, 8]} />
        <meshStandardMaterial color="#4c3228" roughness={0.75} />
      </mesh>
    ))}
    {/* Sculpted Wooden Seat Frame & Upholstered Cream Cushion */}
    <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.56, 0.055, 0.54]} />
      <meshStandardMaterial color="#593a2e" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.5, 0.055, 0.48]} />
      <meshStandardMaterial color="#f5ebe0" roughness={0.85} />
    </mesh>
    {/* Tall Romantic Slatted Backrest */}
    {[-0.22, 0.22].map((bx, i) => (
      <mesh key={i} position={[bx, 0.72, -0.25]} castShadow>
        <boxGeometry args={[0.055, 0.74, 0.055]} />
        <meshStandardMaterial color="#4c3228" roughness={0.75} />
      </mesh>
    ))}
    <mesh position={[0, 1.05, -0.25]} castShadow>
      <boxGeometry args={[0.52, 0.09, 0.06]} />
      <meshStandardMaterial color="#593a2e" roughness={0.72} />
    </mesh>
    <mesh position={[0, 0.75, -0.25]} castShadow>
      <boxGeometry args={[0.42, 0.38, 0.04]} />
      <meshStandardMaterial color="#f2e6da" roughness={0.86} />
    </mesh>
  </group>
);

export const DateScene: React.FC<DateSceneProps> = ({
  dateStage,
  momoTasted = false,
  onTasteMomo,
}) => {
  const { camera } = useThree();
  const walkPairRef = useRef<THREE.Group>(null);
  const candleLightRef = useRef<THREE.PointLight>(null);
  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Gentle candle flicker contrasting warm tabletop light against dusk sky
    if (candleLightRef.current) {
      candleLightRef.current.intensity = 2.45 + Math.sin(t * 7.2) * 0.14 + Math.cos(t * 11.4) * 0.08;
    }
    flameRefs.current.forEach((flame, idx) => {
      if (flame) {
        flame.scale.y = 1 + Math.sin(t * 9.5 + idx * 1.9) * 0.14;
      }
    });

    if (dateStage === 'walking') {
      // Strolling side-by-side up the stone terrace promenade toward the candlelit table
      if (walkPairRef.current) {
        const progress = Math.min(1, (t % 11) / 11);
        walkPairRef.current.position.z = THREE.MathUtils.lerp(4.0, 0.75, progress);
      }
      camTarget.current.set(0.75, 1.82, 5.75);
      lookTarget.current.set(0, 1.05, -0.7);
    } else if (dateStage === 'sitting') {
      // Intimate centered shot looking across the candlelit dinner table toward the ocean sunset
      camTarget.current.set(0.0, 1.64, 1.35);
      lookTarget.current.set(0, 0.96, -2.15);
    } else {
      // Dinner photograph portrait angle framing both faces, candlelight, bouquet & ocean sun
      camTarget.current.set(0.28, 1.48, 1.05);
      lookTarget.current.set(0, 1.0, -1.95);
    }

    camera.position.lerp(camTarget.current, Math.min(1, delta * 3.4));
    camera.lookAt(lookTarget.current);
  });

  // Table center positioned on the seaside stone terrace facing the sunset bay
  const tablePos: [number, number, number] = [0, 0.03, -2.15];

  return (
    <group name="seasideDinnerDateScene">
      {/* Shared Romantic Pink-Purple Seaside Sunset Environment */}
      <SunsetSeasideBackdrop warmDinnerMode={true} />

      {/* Warm Overhead Terrace Fairy String Posts framing the Dinner Table */}
      <group position={[0, 0.03, -3.55]}>
        {[-2.45, 2.45].map((px, i) => (
          <mesh key={i} position={[px, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.075, 3.0, 8]} />
            <meshStandardMaterial color="#3c3035" roughness={0.6} metalness={0.25} />
          </mesh>
        ))}
        {/* Catenary draped fairy bulbs */}
        {Array.from({ length: 11 }).map((_, idx) => {
          const norm = idx / 10 - 0.5; // -0.5..+0.5
          const x = norm * 4.7;
          const sag = 2.65 + (norm * norm) * 1.15;
          return (
            <mesh key={idx} position={[x, sag, 0]}>
              <sphereGeometry args={[0.058, 8, 8]} />
              <meshStandardMaterial
                color="#fff3c4"
                emissive="#ffca6d"
                emissiveIntensity={2.2}
              />
            </mesh>
          );
        })}
      </group>

      {/* Subtle Decorative Terrace Urns beside Dinner Area */}
      {[-2.85, 2.85].map((ux, idx) => (
        <group key={idx} position={[ux, 0.03, -2.1]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.24, 0.18, 0.46, 10]} />
            <meshStandardMaterial color="#ded0c6" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.55, 0]} castShadow>
            <dodecahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial color="#4b6c50" roughness={0.88} />
          </mesh>
          <mesh position={[0.06, 0.72, 0.08]}>
            <dodecahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color={idx === 0 ? '#eb7f9b' : '#f5b898'} roughness={0.62} />
          </mesh>
        </group>
      ))}

      {/* =========================================================
          INTIMATE CANDLELIT DINNER TABLE FOR TWO
      ========================================================= */}
      <group position={tablePos} name="romanticDinnerTable">
        {/* Pedestal Foot & Turned Column */}
        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 0.45, 0.08, 16]} />
          <meshStandardMaterial color="#4a3126" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.39, 0]} castShadow>
          <cylinderGeometry args={[0.095, 0.125, 0.66, 12]} />
          <meshStandardMaterial color="#583a2d" roughness={0.72} />
        </mesh>

        {/* Rich Wooden Table Top */}
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.88, 0.88, 0.055, 24]} />
          <meshStandardMaterial color="#5e3e2f" roughness={0.65} />
        </mesh>

        {/* Crisp Ivory Tablecloth Drape */}
        <mesh position={[0, 0.71, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.895, 0.94, 0.17, 24]} />
          <meshStandardMaterial color="#fbf5eb" roughness={0.88} />
        </mesh>
        {/* Blush Gold Table Runner Ribbon */}
        <mesh position={[0, 0.798, 0]} receiveShadow>
          <boxGeometry args={[1.68, 0.008, 0.32]} />
          <meshStandardMaterial color="#ecc5cc" roughness={0.85} />
        </mesh>

        {/* Two Place Settings (Left & Right angled facing chairs) */}
        {[-0.5, 0.5].map((px, idx) => (
          <group key={idx} position={[px, 0.805, 0.14]} rotation={[0, idx === 0 ? -0.35 : 0.35, 0]}>
            {/* Gold Charger & Ivory Porcelain Dinner Plate */}
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.175, 0.175, 0.014, 18]} />
              <meshStandardMaterial color="#d4af37" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.01, 0]} castShadow>
              <cylinderGeometry args={[0.148, 0.135, 0.014, 18]} />
              <meshStandardMaterial color="#fffdf9" roughness={0.35} />
            </mesh>
            {/* Folded Rose Napkin resting beside Plate */}
            <mesh position={[-0.21, 0.012, 0.02]}>
              <boxGeometry args={[0.07, 0.016, 0.16]} />
              <meshStandardMaterial color="#e58fa2" roughness={0.86} />
            </mesh>
            {/* Silver Fork & Knife */}
            <mesh position={[-0.21, 0.024, 0.02]}>
              <boxGeometry args={[0.014, 0.006, 0.15]} />
              <meshStandardMaterial color="#dadde4" metalness={0.75} roughness={0.22} />
            </mesh>
            <mesh position={[0.21, 0.01, 0.02]}>
              <boxGeometry args={[0.016, 0.006, 0.16]} />
              <meshStandardMaterial color="#dadde4" metalness={0.75} roughness={0.22} />
            </mesh>
            {/* Crystal Wine Glass with Rosé Glow */}
            <group position={[0.15, 0, -0.14]}>
              <mesh position={[0, 0.006, 0]}>
                <cylinderGeometry args={[0.038, 0.04, 0.01, 10]} />
                <meshStandardMaterial color="#eef6fc" transparent opacity={0.75} roughness={0.1} />
              </mesh>
              <mesh position={[0, 0.055, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.09, 8]} />
                <meshStandardMaterial color="#eef6fc" transparent opacity={0.75} roughness={0.1} />
              </mesh>
              <mesh position={[0, 0.125, 0]}>
                <cylinderGeometry args={[0.048, 0.026, 0.09, 12]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.42} roughness={0.08} />
              </mesh>
              <mesh position={[0, 0.112, 0]}>
                <cylinderGeometry args={[0.036, 0.022, 0.045, 10]} />
                <meshStandardMaterial color="#e7869a" roughness={0.2} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Delicate Low Floral Centerpiece shifted slightly toward back edge so momos sit front-center */}
        <group position={[0, 0.805, -0.28]}>
          <mesh position={[0, 0.045, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.072, 0.085, 12]} />
            <meshStandardMaterial color="#fff9f2" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <dodecahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#507352" roughness={0.85} />
          </mesh>
          {[
            { p: [-0.04, 0.138, 0.03] as const, c: '#ea7594' },
            { p: [0.045, 0.134, 0.02] as const, c: '#fbd1c6' },
            { p: [0.0, 0.15, -0.02] as const, c: '#f293ab' },
          ].map((fl, fIdx) => (
            <mesh key={fIdx} position={fl.p}>
              <dodecahedronGeometry args={[0.046, 0]} />
              <meshStandardMaterial color={fl.c} roughness={0.55} />
            </mesh>
          ))}
        </group>

        {/* =========================================================
            STEAMIN' PLATE OF MOMOS + RED CHUTNEY + MAYO BOWLS
            Prominently centered between both characters
        ========================================================= */}
        <group
          position={[0, 0.805, 0.2]}
          name="dinnerMomosPlatter"
          onClick={(e) => {
            if (dateStage !== 'walking' && onTasteMomo) {
              e.stopPropagation();
              onTasteMomo();
            }
          }}
          onPointerOver={() => {
            if (dateStage !== 'walking' && onTasteMomo) {
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Glazed Ceramic Serving Platter */}
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.21, 0.175, 0.022, 22]} />
            <meshStandardMaterial color="#fffaf2" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.172, 0.195, 22]} />
            <meshStandardMaterial color="#d47d66" roughness={0.4} />
          </mesh>

          {/* Six Plump Steamed Momos Arranged Neatly on the Platter */}
          {[
            [0.0, 0.0, 0.0],
            [-0.088, 0.0, -0.045],
            [0.088, 0.0, -0.045],
            [-0.092, 0.0, 0.06],
            [0.092, 0.0, 0.06],
            [0.0, 0.0, 0.098],
          ].map(([mx, , mz], mIdx) => {
            // One momo is picked up while tasting
            if (momoTasted && mIdx === 5) return null;
            return (
              <group key={mIdx} position={[mx, 0.046, mz]}>
                {/* Soft pleated dumpling body */}
                <mesh scale={[1.15, 0.82, 1.1]} castShadow>
                  <sphereGeometry args={[0.038, 12, 10]} />
                  <meshStandardMaterial color="#f7efe1" roughness={0.5} />
                </mesh>
                {/* Pleated top pinch */}
                <mesh position={[0, 0.032, 0]} castShadow>
                  <coneGeometry args={[0.019, 0.022, 7]} />
                  <meshStandardMaterial color="#efe1ca" roughness={0.58} />
                </mesh>
              </group>
            );
          })}

          {/* Small Ceramic Bowl of Red Spicy Chutney (Left Front) */}
          <group position={[-0.21, 0.022, 0.14]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.062, 0.044, 0.044, 14]} />
              <meshStandardMaterial color="#f9f3ea" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.052, 0.048, 0.014, 14]} />
              <meshStandardMaterial color="#c92a2a" roughness={0.22} />
            </mesh>
          </group>

          {/* Small Ceramic Bowl of Creamy Mayonnaise / Garlic Dip (Right Front) */}
          <group position={[0.21, 0.022, 0.14]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.062, 0.044, 0.044, 14]} />
              <meshStandardMaterial color="#f9f3ea" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.014, 0]}>
              <cylinderGeometry args={[0.052, 0.048, 0.014, 14]} />
              <meshStandardMaterial color="#fff8df" roughness={0.28} />
            </mesh>
          </group>
        </group>

        {/* Three Warm Glowing Dinner Candles flanking Back Behind Platter */}
        {[
          { x: -0.2, z: -0.16, h: 0.13 },
          { x: 0.0, z: -0.1, h: 0.16 },
          { x: 0.2, z: -0.16, h: 0.11 },
        ].map((c, idx) => (
          <group key={idx} position={[c.x, 0.805, c.z]}>
            <mesh position={[0, 0.012, 0]}>
              <cylinderGeometry args={[0.036, 0.042, 0.024, 10]} />
              <meshStandardMaterial color="#d4af37" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.024 + c.h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.026, 0.028, c.h, 10]} />
              <meshStandardMaterial color="#fff4df" roughness={0.6} />
            </mesh>
            <mesh
              ref={(el) => {
                flameRefs.current[idx] = el;
              }}
              position={[0, 0.045 + c.h, 0]}
            >
              <coneGeometry args={[0.018, 0.048, 8]} />
              <meshStandardMaterial
                color="#fff3b0"
                emissive="#ffaa3b"
                emissiveIntensity={2.8}
              />
            </mesh>
          </group>
        ))}

        {/* Dynamic Candlelight Glow over Table & Faces */}
        <pointLight
          ref={candleLightRef}
          position={[0, 1.18, 0.12]}
          intensity={2.45}
          distance={7.5}
          color="#ffbe6d"
        />
      </group>

      {/* Two Terrace Dining Chairs Positioned Naturally with Clean Table Clearance */}
      <DiningChair position={[-1.12, 0.03, -1.62]} rotationY={1.04} />
      <DiningChair position={[1.12, 0.03, -1.62]} rotationY={-1.04} />

      {/* Gentle Ambient Fireflies / Dusk Sparkles */}
      <DreiSparkles count={40} scale={[11, 4, 10]} size={2.4} speed={0.32} color="#ffd89c" />

      {/* =========================================================
          CHARACTERS ON THEIR ROMANTIC SEASIDE DINNER DATE
      ========================================================= */}
      {dateStage === 'walking' ? (
        <group ref={walkPairRef} position={[0, 0.03, 3.2]}>
          <group position={[-0.48, 0, 0]} rotation={[0, Math.PI, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="boy_formal_suit"
              animationState="walk"
            />
          </group>
          <group position={[0.48, 0, 0]} rotation={[0, Math.PI, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="girl_prom_dress"
              animationState="walk"
              heldProp="bouquet"
            />
          </group>
        </group>
      ) : (
        <group name="seatedDinnerCouple">
          {/* Boyfriend Seated Naturally in Left Terrace Chair */}
          <group position={[-1.09, 0.07, -1.58]} rotation={[0, 1.04, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="boy_formal_suit"
              animationState={momoTasted && dateStage === 'sitting' ? 'talk' : 'sit'}
              heldProp={dateStage === 'photo' ? 'camera' : 'none'}
            />
          </group>
          {/* Girl Seated Naturally in Right Terrace Chair Wearing Pink Prom Dress */}
          <group position={[1.09, 0.07, -1.58]} rotation={[0, -1.04, 0]}>
            <Character
              modelPath="/models/characters/player_investigator.glb"
              characterVariation="girl_prom_dress"
              animationState="sit"
              heldProp={dateStage === 'photo' ? 'bouquet' : momoTasted ? 'momo' : 'none'}
            />
          </group>
        </group>
      )}
    </group>
  );
};
