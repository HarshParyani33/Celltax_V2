import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface SunsetSeasideBackdropProps {
  /** Slightly boosts foreground candle/lantern warmth during the dinner scene */
  warmDinnerMode?: boolean;
  /** Extra radiant celebration light when the proposal is accepted */
  celebrateGlow?: boolean;
}

const SKY_ZENITH = new THREE.Color('#1d2654');
const SKY_UPPER = new THREE.Color('#5a4478');
const SKY_MID = new THREE.Color('#b85f89');
const SKY_HORIZON = new THREE.Color('#f48a90');
const SKY_SUN_CORE = new THREE.Color('#ffcf91');

export const SunsetSeasideBackdrop: React.FC<SunsetSeasideBackdropProps> = ({
  warmDinnerMode = false,
  celebrateGlow = false,
}) => {
  const reflectionGroupRef = useRef<THREE.Group>(null);
  const cloudsGroupRef = useRef<THREE.Group>(null);

  // Vertex-colored sky dome transitioning smoothly from deep twilight indigo -> lavender -> pink/magenta -> warm horizon glow
  const skyDomeGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(95, 40, 28);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const dir = new THREE.Vector3();
    const sunDir = new THREE.Vector3(0, 0.08, -1).normalize();
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      dir.fromBufferAttribute(pos, i).normalize();
      const y = dir.y;
      const sunAlign = Math.max(0, dir.dot(sunDir));

      if (y > 0.48) {
        const t = THREE.MathUtils.clamp((y - 0.48) / 0.52, 0, 1);
        c.copy(SKY_UPPER).lerp(SKY_ZENITH, t);
      } else if (y > 0.18) {
        const t = THREE.MathUtils.clamp((y - 0.18) / 0.3, 0, 1);
        c.copy(SKY_MID).lerp(SKY_UPPER, t);
      } else {
        const t = THREE.MathUtils.clamp((y + 0.05) / 0.23, 0, 1);
        c.copy(SKY_HORIZON).lerp(SKY_MID, t);
      }

      // Golden-apricot atmospheric glow radiating near the horizon sun
      const horizonMask = 1 - THREE.MathUtils.clamp(Math.abs(y - 0.06) / 0.36, 0, 1);
      const sunGlowWeight = Math.pow(sunAlign, 3) * horizonMask * 0.88;
      c.lerp(SKY_SUN_CORE, sunGlowWeight);

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  // Deterministic flagstone terrace pattern tiles for rich ground depth
  const flagstoneTiles = useMemo(() => {
    const tiles: { x: number; z: number; w: number; d: number; color: string }[] = [];
    const shades = ['#d8cabd', '#d2c2b5', '#ded1c5', '#ccbcb0'];
    let idx = 0;
    for (let gx = -7.2; gx <= 7.2; gx += 1.8) {
      for (let gz = -6.0; gz <= 6.0; gz += 1.5) {
        const offsetX = Math.round(gz / 1.5) % 2 === 0 ? 0 : 0.45;
        tiles.push({
          x: gx + offsetX * 0.35,
          z: gz,
          w: 1.66,
          d: 1.38,
          color: shades[(idx * 7 + Math.abs(Math.round(gx + gz))) % shades.length],
        });
        idx++;
      }
    }
    return tiles;
  }, []);

  // Specular sun reflection strips across the ocean toward the overlook
  const waterShimmerStrips = useMemo(() => {
    return Array.from({ length: 16 }).map((_, i) => {
      const t = i / 15;
      const z = -52 + t * 41; // stretches from horizon sun toward cliff
      const width = 4.2 + (1 - t) * 5.2 - t * 1.4;
      const depth = 0.55 + (1 - t) * 0.85;
      return {
        z,
        baseWidth: Math.max(1.8, width),
        depth,
        phase: i * 0.72,
        color: t < 0.45 ? '#ffd69e' : '#f59cb4',
        opacity: 0.72 - t * 0.36,
      };
    });
  }, []);

  // Gentle water sparkle ripple + slow cloud drift
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (reflectionGroupRef.current) {
      reflectionGroupRef.current.children.forEach((child, idx) => {
        const wave = Math.sin(t * 1.8 + idx * 0.65);
        child.scale.x = 1 + wave * 0.14;
        child.position.x = Math.sin(t * 0.9 + idx * 0.8) * 0.22;
      });
    }
    if (cloudsGroupRef.current) {
      cloudsGroupRef.current.children.forEach((cloud, idx) => {
        cloud.position.y += Math.sin(t * 0.35 + idx) * 0.0008;
      });
    }
  });

  return (
    <group name="sunsetSeasideBackdrop">
      {/* Deep Twilight-Rose Atmospheric Fog */}
      <color attach="background" args={['#523c6c']} />
      <fog attach="fog" args={['#8d587f', 24, 78]} />

      {/* Balanced Sunset Lighting + Soft Key Fill for Crisp Character Readability */}
      <ambientLight intensity={warmDinnerMode ? 0.52 : 0.6} color="#e2b4d4" />
      <hemisphereLight
        color="#f59ab7"
        groundColor="#3d2c46"
        intensity={warmDinnerMode ? 0.62 : 0.72}
      />

      {/* Low Horizon Sunset Key Light casting long romantic golden shadows */}
      <directionalLight
        position={[0, 7.5, -24]}
        intensity={celebrateGlow ? 2.15 : warmDinnerMode ? 1.55 : 1.75}
        color="#ffad78"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={55}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />

      {/* Soft Pastel Front Fill Light so faces, outfits & expressions remain clear */}
      <directionalLight position={[5, 6, 12]} intensity={0.68} color="#f8d7e8" />

      {celebrateGlow && (
        <pointLight position={[0, 2.5, -1.0]} intensity={3.4} distance={11} color="#ffe08f" />
      )}

      {/* Sky Dome */}
      <mesh geometry={skyDomeGeo} renderOrder={-10}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {/* Glowing Horizon Sun & Layered Atmospheric Halos */}
      <group position={[0, 3.3, -58]}>
        <mesh>
          <sphereGeometry args={[4.4, 28, 24]} />
          <meshBasicMaterial color="#fff1be" fog={false} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <circleGeometry args={[7.4, 32]} />
          <meshBasicMaterial color="#ffba82" transparent opacity={0.34} fog={false} />
        </mesh>
        <mesh position={[0, 0, 0.2]}>
          <circleGeometry args={[12.4, 32]} />
          <meshBasicMaterial color="#ee7399" transparent opacity={0.18} fog={false} />
        </mesh>
      </group>

      {/* Stylized Sunset Cloud Banks Tinted in Rose-Coral & Dusk Violet */}
      <group ref={cloudsGroupRef}>
        {[
          { x: -24, y: 11.5, z: -48, scale: 1.5, color: '#a56793' },
          { x: -13, y: 8.6, z: -44, scale: 1.15, color: '#ea8d9a' },
          { x: -6, y: 13.0, z: -50, scale: 1.35, color: '#7e5589' },
          { x: 11, y: 9.2, z: -45, scale: 1.25, color: '#eb8f9d' },
          { x: 24, y: 12.2, z: -49, scale: 1.55, color: '#8f5f91' },
          { x: 18, y: 7.4, z: -42, scale: 0.95, color: '#f3a39a' },
        ].map((cl, i) => (
          <group key={i} position={[cl.x, cl.y, cl.z]} scale={cl.scale}>
            <mesh position={[0, 0, 0]}>
              <dodecahedronGeometry args={[2.1, 1]} />
              <meshBasicMaterial color={cl.color} transparent opacity={0.82} fog={false} />
            </mesh>
            <mesh position={[-1.9, -0.35, 0.2]} scale={[1.1, 0.75, 0.8]}>
              <dodecahedronGeometry args={[1.6, 1]} />
              <meshBasicMaterial color={cl.color} transparent opacity={0.78} fog={false} />
            </mesh>
            <mesh position={[2.0, -0.3, 0.1]} scale={[1.15, 0.72, 0.8]}>
              <dodecahedronGeometry args={[1.55, 1]} />
              <meshBasicMaterial color={cl.color} transparent opacity={0.78} fog={false} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Deep Twilight Ocean Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.9, -42]} receiveShadow>
        <planeGeometry args={[200, 120]} />
        <meshStandardMaterial color="#313963" roughness={0.26} metalness={0.42} />
      </mesh>

      {/* Animated Golden-Pink Sunset Reflection Path on Water */}
      <group ref={reflectionGroupRef} position={[0, -3.86, 0]}>
        {waterShimmerStrips.map((strip, idx) => (
          <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, strip.z]}>
            <planeGeometry args={[strip.baseWidth, strip.depth]} />
            <meshBasicMaterial
              color={strip.color}
              transparent
              opacity={strip.opacity}
              fog={false}
            />
          </mesh>
        ))}
      </group>

      {/* Distant Layered Coastal Cliffs & Mountains Framing the Sunset Bay */}
      {[
        // Left far mountain ridge
        { x: -34, y: -1.8, z: -50, sx: 18, sy: 9.5, sz: 12, color: '#453964' },
        { x: -22, y: -2.4, z: -40, sx: 12, sy: 6.2, sz: 9, color: '#54416d' },
        { x: -13.5, y: -2.5, z: -24, sx: 7.5, sy: 4.5, sz: 7.5, color: '#5e4667' },
        // Right far mountain ridge
        { x: 35, y: -1.6, z: -52, sx: 19, sy: 10.2, sz: 12, color: '#3f355f' },
        { x: 22, y: -2.3, z: -41, sx: 13, sy: 6.4, sz: 9.5, color: '#513f6b' },
        { x: 14, y: -2.6, z: -25, sx: 7.2, sy: 4.2, sz: 7.0, color: '#5d4665' },
      ].map((cliff, idx) => (
        <mesh
          key={idx}
          position={[cliff.x, cliff.y, cliff.z]}
          scale={[cliff.sx, cliff.sy, cliff.sz]}
        >
          <coneGeometry args={[1, 1.4, 6]} />
          <meshStandardMaterial color={cliff.color} roughness={0.95} />
        </mesh>
      ))}

      {/* Subtle Foam/Cliff Base Shores Below the Overlook */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-13.5, -3.75, -18]}>
        <circleGeometry args={[5.5, 16]} />
        <meshBasicMaterial color="#9e7f9f" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14, -3.75, -19]}>
        <circleGeometry args={[5.2, 16]} />
        <meshBasicMaterial color="#9e7f9f" transparent opacity={0.32} />
      </mesh>

      {/* =========================================================
          SPACIOUS STONE CLIFF TERRACE OVERLOOKING THE SEA
      ========================================================= */}
      {/* Cliff Foundation Rock Wall Descending into Sea */}
      <mesh position={[0, -2.0, 0]} receiveShadow>
        <boxGeometry args={[19.6, 3.8, 16.4]} />
        <meshStandardMaterial color="#675863" roughness={0.94} />
      </mesh>

      {/* Raised Outer Stone Terrace Slab & Dressed Coping Edge */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[18.8, 0.22, 15.6]} />
        <meshStandardMaterial color="#b4a39e" roughness={0.86} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, 0]} receiveShadow>
        <planeGeometry args={[18.2, 15.0]} />
        <meshStandardMaterial color="#cbb9b0" roughness={0.88} />
      </mesh>

      {/* Architectural Flagstone Pavers */}
      {flagstoneTiles.map((tile, idx) => (
        <mesh
          key={idx}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[tile.x, 0.036, tile.z]}
          receiveShadow
        >
          <planeGeometry args={[tile.w, tile.d]} />
          <meshStandardMaterial color={tile.color} roughness={0.86} />
        </mesh>
      ))}

      {/* =========================================================
          ELEGANT SEASIDE STONE & IRON BALUSTRADE + WARM LANTERNS
      ========================================================= */}
      {/* North Cliff Edge Balustrade overlooking Sunset Ocean */}
      <group position={[0, 0.03, -7.25]}>
        {/* Lower stone curb */}
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[17.8, 0.2, 0.34]} />
          <meshStandardMaterial color="#dfd1c8" roughness={0.84} />
        </mesh>
        {/* Sculpted stone handrail cap */}
        <mesh position={[0, 1.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[17.8, 0.14, 0.3]} />
          <meshStandardMaterial color="#e8dcd4" roughness={0.78} />
        </mesh>

        {/* Corner & Flanking Stone Piers with Warm Glowing Lanterns (open center view to setting sun!) */}
        {[-8.4, -4.2, 4.2, 8.4].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.44, 1.22, 0.44]} />
              <meshStandardMaterial color="#d8c9c0" roughness={0.82} />
            </mesh>
            <mesh position={[0, 1.26, 0]} castShadow>
              <boxGeometry args={[0.52, 0.1, 0.52]} />
              <meshStandardMaterial color="#e8dcd4" roughness={0.78} />
            </mesh>
            {/* Warm Brass Terrace Lantern mounted on Piers */}
            <group position={[0, 1.5, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.13, 0.11, 0.32, 6]} />
                <meshStandardMaterial color="#3c2f36" roughness={0.5} metalness={0.35} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.095, 10, 8]} />
                <meshStandardMaterial
                  color="#fff2bd"
                  emissive="#ffbe5c"
                  emissiveIntensity={2.1}
                />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <coneGeometry args={[0.17, 0.12, 6]} />
                <meshStandardMaterial color="#3c2f36" roughness={0.5} metalness={0.35} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Slim Dark-Iron Balusters between Piers (clear view across center to ocean sunset!) */}
        {Array.from({ length: 29 }).map((_, bIdx) => {
          const bx = -7.8 + bIdx * 0.555;
          // Skip pier positions cleanly
          if ([4.2, 8.4].some((p) => Math.abs(Math.abs(bx) - p) < 0.38)) return null;
          return (
            <mesh key={bIdx} position={[bx, 0.58, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.78, 6]} />
              <meshStandardMaterial color="#3a3340" roughness={0.55} metalness={0.3} />
            </mesh>
          );
        })}

        {/* Warm Point Lights near West & East Lantern Piers */}
        <pointLight position={[-4.2, 1.85, 0.6]} intensity={2.2} distance={9} color="#ffc475" />
        <pointLight position={[4.2, 1.85, 0.6]} intensity={2.2} distance={9} color="#ffc475" />
      </group>

      {/* East & West Low Return Railings for Architectural Containment */}
      {[-8.85, 8.85].map((rx, idx) => (
        <group key={idx} position={[rx, 0.03, -2.5]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[0.32, 0.2, 9.6]} />
            <meshStandardMaterial color="#dfd1c8" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.0, 0]} castShadow>
            <boxGeometry args={[0.26, 0.12, 9.6]} />
            <meshStandardMaterial color="#e8dcd4" roughness={0.8} />
          </mesh>
          {[-2.2, 2.2].map((pz, pIdx) => (
            <mesh key={pIdx} position={[0, 0.56, pz]} castShadow>
              <boxGeometry args={[0.36, 1.0, 0.36]} />
              <meshStandardMaterial color="#d8c9c0" roughness={0.82} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Subtle Stone Flower Planters along Terrace Corners (uncluttered, frames view) */}
      {[
        { x: -6.4, z: -6.45, color: '#e87a98' },
        { x: 6.4, z: -6.45, color: '#f5b996' },
        { x: -7.7, z: -2.2, color: '#e57b97' },
        { x: 7.7, z: -2.2, color: '#f29eb3' },
      ].map((pl, idx) => (
        <group key={idx} position={[pl.x, 0.03, pl.z]}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.42, 0.65]} />
            <meshStandardMaterial color="#dfd2c9" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.54, 0]} scale={[1.25, 0.85, 0.9]} castShadow>
            <dodecahedronGeometry args={[0.38, 0]} />
            <meshStandardMaterial color="#4a694f" roughness={0.88} />
          </mesh>
          {[-0.28, 0, 0.26].map((fx, fIdx) => (
            <mesh key={fIdx} position={[fx, 0.72 + (fIdx % 2) * 0.06, 0.1]}>
              <dodecahedronGeometry args={[0.12, 0]} />
              <meshStandardMaterial color={pl.color} roughness={0.62} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
