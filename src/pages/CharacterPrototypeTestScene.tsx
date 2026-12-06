import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Canvas, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ArrowLeft, Camera, Play, Sparkles } from 'lucide-react';
import { Character } from '../components/game/Character';
import type { AnimationState, CharacterVariationId } from '../types/game';

interface PrototypeCharacterCard {
  id: CharacterVariationId;
  title: string;
  subtitle: string;
  x: number;
  ringColor: string;
  badgeBg: string;
  badgeText: string;
}

const PROTOTYPE_SHOWCASE_ITEMS: PrototypeCharacterCard[] = [
  {
    id: 'girl_investigator',
    title: 'Girl — Investigator',
    subtitle: 'Pink Jacket • Berry Boots • Auburn Hair',
    x: -2.85,
    ringColor: '#e86f93',
    badgeBg: 'bg-[#fde8ef] border-[#e86f93]',
    badgeText: 'text-[#8e294b]',
  },
  {
    id: 'girl_prom_dress',
    title: 'Girl — Pink Prom Dress',
    subtitle: 'Layered Flared Skirt • Puff Sleeves • Bow',
    x: -0.95,
    ringColor: '#f693b6',
    badgeBg: 'bg-[#fff0f6] border-[#f693b6]',
    badgeText: 'text-[#9e2b58]',
  },
  {
    id: 'boy_investigator',
    title: 'Boy — Investigator',
    subtitle: 'Cobalt Coat • Sky Scarf • Swept Hair',
    x: 0.95,
    ringColor: '#3b6ea5',
    badgeBg: 'bg-[#e8f2fc] border-[#3b6ea5]',
    badgeText: 'text-[#1f4875]',
  },
  {
    id: 'boy_formal_suit',
    title: 'Boy — Formal Suit',
    subtitle: 'Tuxedo Lapels • White V-Shirt • Rose Pin',
    x: 2.85,
    ringColor: '#283142',
    badgeBg: 'bg-[#eceff4] border-[#283142]',
    badgeText: 'text-[#1c222e]',
  },
];

type CameraPresetKey = 'lineup' | 'three_quarter' | 'back' | 'girl_closeup' | 'boy_closeup';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  lineup: {
    label: 'Front Lineup',
    pos: [0, 1.9, 6.7],
    target: [0, 0.98, 0],
  },
  three_quarter: {
    label: '3/4 Studio',
    pos: [4.3, 2.35, 5.4],
    target: [0, 0.98, 0],
  },
  back: {
    label: 'Back Details',
    pos: [0, 2.0, -6.2],
    target: [0, 1.0, 0],
  },
  girl_closeup: {
    label: 'Girl Focus',
    pos: [-1.9, 1.55, 3.45],
    target: [-1.9, 1.02, 0],
  },
  boy_closeup: {
    label: 'Boy Focus',
    pos: [1.9, 1.55, 3.45],
    target: [1.9, 1.02, 0],
  },
};

const CameraRig: React.FC<{
  preset: CameraPresetKey;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ preset, controlsRef }) => {
  const { camera } = useThree();

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    camera.position.set(...cfg.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...cfg.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...cfg.target);
    }
  }, [preset, camera, controlsRef]);

  return null;
};

export const CharacterPrototypeTestScene: React.FC = () => {
  const [animState, setAnimState] = useState<AnimationState>('idle');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('lineup');
  const [showLabels, setShowLabels] = useState(true);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const animOptions: AnimationState[] = ['idle', 'walk', 'run', 'talk', 'celebrate', 'kneel'];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#f7eee4] select-none font-sans">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_PRESETS.lineup.pos, fov: 42 }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={['#f6ece1']} />
        <fog attach="fog" args={['#f6ece1', 12, 28]} />

        {/* Warm PEAK-inspired Studio Lighting */}
        <ambientLight intensity={0.78} color="#fff7ed" />
        <hemisphereLight args={['#fff5eb', '#d8c3ab', 0.65]} />
        <directionalLight
          position={[5, 8, 6]}
          intensity={1.35}
          color="#fff1d8"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={24}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-5, 4, -5]} intensity={0.55} color="#ffd9e8" />

        <Suspense fallback={null}>
          {/* Seamless Studio Floor (open 360 orbit visibility with no blocking back wall) */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
            <circleGeometry args={[18, 48]} />
            <meshStandardMaterial color="#efe3d3" roughness={0.92} />
          </mesh>

          {/* 4 Character Pedestals & Variations */}
          {PROTOTYPE_SHOWCASE_ITEMS.map((item) => (
            <group key={item.id} position={[item.x, 0, 0]}>
              {/* Low-poly Circular Showcase Plinth */}
              <mesh position={[0, -0.04, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[0.78, 0.85, 0.08, 24]} />
                <meshStandardMaterial color="#fcf7f0" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.7, 0.78, 28]} />
                <meshBasicMaterial color={item.ringColor} />
              </mesh>

              {/* Character Instance with Modular Customizations */}
              <Character
                modelPath="/models/characters/player_investigator.glb"
                characterVariation={item.id}
                animationState={animState}
                position={[0, 0, 0]}
                rotation={[0, 0, 0]}
              />

              {/* Clear Floating Identification Plaque */}
              {showLabels && (
                <Html position={[0, -0.34, 0.45]} center distanceFactor={6.5}>
                  <div
                    className={`w-[176px] px-2.5 py-1.5 rounded-xl border-2 shadow-md text-center ${item.badgeBg}`}
                  >
                    <div className={`text-[11px] font-mono font-bold leading-tight ${item.badgeText}`}>
                      {item.title}
                    </div>
                    <div className="text-[9px] font-sans text-[#5c4a3f] leading-snug mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </Html>
              )}
            </group>
          ))}
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.08}
          minDistance={2.2}
          maxDistance={12}
          maxPolarAngle={Math.PI / 2 - 0.03}
        />
        <CameraRig preset={cameraPreset} controlsRef={controlsRef} />
      </Canvas>

      {/* Top HUD Bar */}
      <header className="absolute top-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-3 p-3 sm:px-6 bg-gradient-to-b from-[#faf6f0]/95 via-[#faf6f0]/80 to-transparent">
        <div className="flex items-center gap-3">
          <Link
            to="/game"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] text-xs font-mono font-bold shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>BACK TO GAME</span>
          </Link>

          <div className="px-3.5 py-1.5 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] shadow-sm flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#8b3a2b]" />
            <span className="text-xs font-mono font-bold text-[#38261e]">
              PEAK CHARACTER CUSTOMIZATION PROTOTYPE (4 VARIATIONS)
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          className="px-3.5 py-1.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] hover:border-[#8b3a2b] text-xs font-mono font-bold text-[#38261e] shadow-sm"
        >
          {showLabels ? 'HIDE LABELS' : 'SHOW LABELS'}
        </button>
      </header>

      {/* Bottom Interactive Inspection Controls */}
      <div className="absolute bottom-4 inset-x-4 z-20 flex flex-wrap items-center justify-center gap-3 pointer-events-none">
        {/* Animation Tester */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#fdfbf7]/95 border border-[#c5a059] shadow-lg">
          <span className="flex items-center gap-1 text-[11px] font-mono font-bold text-[#8b3a2b] pr-1">
            <Play className="w-3.5 h-3.5" />
            <span>ANIMATION:</span>
          </span>
          {animOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setAnimState(opt)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase transition-all ${
                animState === opt
                  ? 'bg-[#8b3a2b] text-[#faf6f0] shadow-sm'
                  : 'bg-[#f5ede2] text-[#5c483a] hover:bg-[#eadbcc]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        {/* Camera Angles */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#fdfbf7]/95 border border-[#c5a059] shadow-lg">
          <span className="flex items-center gap-1 text-[11px] font-mono font-bold text-[#3f5b76] pr-1">
            <Camera className="w-3.5 h-3.5" />
            <span>VIEW:</span>
          </span>
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCameraPreset(key)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase transition-all ${
                cameraPreset === key
                  ? 'bg-[#3f5b76] text-[#faf6f0] shadow-sm'
                  : 'bg-[#edf2f8] text-[#33465a] hover:bg-[#dce6f2]'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
