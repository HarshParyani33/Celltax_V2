import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, FolderOpen, Link2, MessageCircle, Sparkles } from 'lucide-react';
import { StorybookParallaxStage } from './StorybookParallaxStage';
import { StorybookSprite } from './StorybookSprite';
import {
  STORYBOOK_BACKGROUNDS,
  STORYBOOK_HERO_SPRITES,
  STORYBOOK_WITNESS_SPRITES,
} from '../../data/storybookAssets';
import { EVIDENCE_CONNECTION_RULES, SCRAPBOOK_BOOK_PAGES, WITNESS_NPCS } from '../../data/witnessGameData';
import type { GameProgressionState, InteractiveStationType, WitnessData } from '../../types/game';
import { soundFx } from '../../utils/audio';

interface IllustratedInvestigationRoomProps {
  gameState: GameProgressionState;
  isControlLocked: boolean;
  isColleagueTalking: boolean;
  onSelectStation: (station: InteractiveStationType) => void;
  onSelectWitness: (witness: WitnessData) => void;
}

interface RoomHotspot {
  id: string;
  station: InteractiveStationType;
  title: string;
  subtitle: string;
  xPct: number;
  yPct: number;
  icon: 'desk' | 'scrapbook' | 'board' | 'colleague';
}

const ROOM_HOTSPOTS: RoomHotspot[] = [
  {
    id: 'area-a-desk',
    station: 'witness_desk',
    title: 'AREA A: WITNESS DESK',
    subtitle: '8 Case Folders',
    xPct: 22,
    yPct: 58,
    icon: 'desk',
  },
  {
    id: 'area-c-board',
    station: 'evidence_board',
    title: 'AREA C: EVIDENCE BOARD',
    subtitle: 'Connect Matching Clues',
    xPct: 39,
    yPct: 26,
    icon: 'board',
  },
  {
    id: 'area-b-scrapbook',
    station: 'scrapbook',
    title: 'AREA B: SCRAPBOOK TABLE',
    subtitle: 'Open Memory Album',
    xPct: 72,
    yPct: 74,
    icon: 'scrapbook',
  },
  {
    id: 'colleague-hotspot',
    station: 'colleague',
    title: 'PARTNER (COLLEAGUE)',
    subtitle: 'Talk / Check Progress',
    xPct: 58,
    yPct: 60,
    icon: 'colleague',
  },
];

export const IllustratedInvestigationRoom: React.FC<IllustratedInvestigationRoomProps> = ({
  gameState,
  isControlLocked,
  isColleagueTalking,
  onSelectStation,
  onSelectWitness,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);

  // Player position & movement state in percentage coordinates across the floor plane
  const playerPosRef = useRef({ x: 47, y: 74 });
  const clickTargetRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});

  const [renderPos, setRenderPos] = useState({ x: 47, y: 74 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [nearbyHotspot, setNearbyHotspot] = useState<RoomHotspot | null>(null);

  // Track keyboard inputs cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      keysRef.current[e.code] = true;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        clickTargetRef.current = null;
      }

      if (e.code === 'KeyE' && !isControlLocked && nearbyHotspot) {
        soundFx.playInspect();
        onSelectStation(nearbyHotspot.station);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onBlur = () => {
      keysRef.current = {};
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isControlLocked, nearbyHotspot, onSelectStation]);

  // Clear keys when locked
  useEffect(() => {
    if (isControlLocked) {
      keysRef.current = {};
      clickTargetRef.current = null;
      setIsWalking(false);
    }
  }, [isControlLocked]);

  // Smooth 60fps animation loop for keyboard / click-to-walk movement + proximity checks
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let prevWalkState = false;
    let prevNearId: string | null = null;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let dx = 0;
      let dy = 0;

      if (!isControlLocked) {
        if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) dy -= 1;
        if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) dy += 1;
        if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) dx -= 1;
        if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) dx += 1;

        if (dx === 0 && dy === 0 && clickTargetRef.current) {
          const tx = clickTargetRef.current.x - playerPosRef.current.x;
          const ty = clickTargetRef.current.y - playerPosRef.current.y;
          const dist = Math.hypot(tx, ty);
          if (dist > 1.2) {
            dx = tx / dist;
            dy = ty / dist;
          } else {
            clickTargetRef.current = null;
          }
        }
      }

      const moving = dx !== 0 || dy !== 0;
      if (moving !== prevWalkState) {
        prevWalkState = moving;
        setIsWalking(moving);
      }

      if (moving) {
        const len = Math.hypot(dx, dy) || 1;
        const speedMult = keysRef.current['ShiftLeft'] || keysRef.current['ShiftRight'] ? 28 : 19;
        const nextX = Math.max(14, Math.min(86, playerPosRef.current.x + (dx / len) * speedMult * dt));
        const nextY = Math.max(52, Math.min(87, playerPosRef.current.y + (dy / len) * (speedMult * 0.7) * dt));

        if (Math.abs(dx) > 0.05) {
          setFacing(dx < 0 ? 'left' : 'right');
        }

        playerPosRef.current = { x: nextX, y: nextY };
        setRenderPos({ x: nextX, y: nextY });
      }

      // Update debug telemetry for E2E movement verification
      if (typeof window !== 'undefined') {
        (window as unknown as { __ADVENTURE_DEBUG__?: unknown }).__ADVENTURE_DEBUG__ = {
          x: Number(playerPosRef.current.x.toFixed(2)),
          y: Number(playerPosRef.current.y.toFixed(2)),
          anim: moving ? 'walk' : 'idle',
        };
      }

      // Compute closest discoverable hotspot (ignoring vertical wall height gap for Evidence Board)
      let closest: RoomHotspot | null = null;
      let bestDist = 17;
      for (const h of ROOM_HOTSPOTS) {
        const effectiveY = h.station === 'evidence_board' ? 56 : h.yPct;
        const d = Math.hypot(playerPosRef.current.x - h.xPct, playerPosRef.current.y - effectiveY);
        if (d < bestDist) {
          bestDist = d;
          closest = h;
        }
      }

      const nearId = closest?.id ?? null;
      if (nearId !== prevNearId) {
        prevNearId = nearId;
        setNearbyHotspot(closest);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isControlLocked]);

  const handleFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isControlLocked || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(14, Math.min(86, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(52, Math.min(87, ((e.clientY - rect.top) / rect.height) * 100));
    clickTargetRef.current = { x, y };
  };

  return (
    <div
      ref={stageRef}
      onClick={handleFloorClick}
      className="relative w-full h-full cursor-pointer"
    >
      <StorybookParallaxStage
        backgroundSrc={STORYBOOK_BACKGROUNDS.investigationRoom}
        backgroundAlt="Illustrated Detective Investigation Study Room"
        particleType="dust"
        cameraZoom={isControlLocked ? 1.06 : 1.0}
      >
        {/* Interactive Furniture Hotspots (Area A, B, C) */}
        {ROOM_HOTSPOTS.filter((h) => h.station !== 'colleague').map((spot) => {
          const isNear = nearbyHotspot?.id === spot.id;
          const badgeDetail =
            spot.station === 'witness_desk'
              ? `${gameState.interviewedWitnessIds.length}/8`
              : spot.station === 'scrapbook'
              ? `${gameState.inspectedScrapbookPageIds.length}/${SCRAPBOOK_BOOK_PAGES.length}`
              : `${gameState.completedConnectionIds.length}/${EVIDENCE_CONNECTION_RULES.length}`;

          return (
            <div
              key={spot.id}
              style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
              onClick={(e) => {
                e.stopPropagation();
                soundFx.playInspect();
                onSelectStation(spot.station);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
            >
              {/* Soft Pulsing Discoverable Aura */}
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full mx-auto transition-all duration-300 flex items-center justify-center ${
                  isNear
                    ? 'bg-[#d4af37]/35 ring-4 ring-[#d4af37]/70 scale-110'
                    : 'bg-[#fdfbf7]/20 ring-2 ring-[#fff1c9]/60 hover:bg-[#d4af37]/30'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-[#fdfbf7]/95 border-2 border-[#c5a059] shadow-lg flex items-center justify-center text-[#8b3a2b] group-hover:scale-110 transition-transform">
                  {spot.icon === 'desk' && <FolderOpen className="w-5 h-5" />}
                  {spot.icon === 'board' && <Link2 className="w-5 h-5 text-[#c23b3b]" />}
                  {spot.icon === 'scrapbook' && <BookOpen className="w-5 h-5 text-[#c5a059]" />}
                </div>
              </div>

              {/* Clean Floating Label Pill */}
              <div
                className={`mt-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono font-bold whitespace-nowrap shadow-lg flex items-center space-x-1.5 transition-all ${
                  isNear
                    ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-105'
                    : 'bg-[#fdfbf7]/95 text-[#38261e] border border-[#c5a059]'
                }`}
              >
                <span>{spot.title}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[#fae8e6] text-[#8b3a2b] text-[9px]">
                  {badgeDetail}
                </span>
                {isNear && (
                  <span className="bg-[#d4af37] text-[#38261e] px-1.5 py-0.5 rounded font-black text-[9px]">
                    [E]
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Boyfriend / Colleague Sprite Standing Beside the Study Rug */}
        <div
          style={{ left: '58%', top: '66%' }}
          onClick={(e) => {
            e.stopPropagation();
            soundFx.playInspect();
            onSelectStation('colleague');
          }}
          className="absolute -translate-x-1/2 -translate-y-[82%] z-20 flex flex-col items-center cursor-pointer"
        >
          <div
            className={`mb-1 px-3 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap shadow-md flex items-center space-x-1.5 ${
              gameState.puzzleSolved
                ? 'bg-[#d4af37] text-[#38261e] border-2 border-[#8b3a2b] animate-bounce'
                : nearbyHotspot?.station === 'colleague'
                ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37]'
                : 'bg-[#fdfbf7]/95 text-[#38261e] border border-[#3f5b76]'
            }`}
          >
            <MessageCircle className="w-3 h-3" />
            <span>{gameState.puzzleSolved ? 'PARTNER: WAIT—!' : 'PARTNER (COLLEAGUE)'}</span>
          </div>

          <StorybookSprite
            src={STORYBOOK_HERO_SPRITES.boy.detective}
            alt="Detective Partner"
            pose={isColleagueTalking || gameState.puzzleSolved ? 'talk' : 'idle'}
            isHighlighted={nearbyHotspot?.station === 'colleague' || gameState.puzzleSolved}
            imgClassName="h-52 sm:h-72 lg:h-80 w-auto object-contain"
          />
        </div>

        {/* Playable Girl Investigator Sprite (Moves cleanly with WASD or Click-to-Walk) */}
        <motion.div
          style={{
            left: `${renderPos.x}%`,
            top: `${renderPos.y}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-[84%] z-30 pointer-events-none flex flex-col items-center"
        >
          <div className="mb-1 px-2.5 py-0.5 rounded-full bg-[#8b3a2b]/90 text-[#faf6f0] text-[9px] font-mono font-bold tracking-wider shadow-sm">
            YOU (DETECTIVE)
          </div>
          <StorybookSprite
            src={STORYBOOK_HERO_SPRITES.girl.detectiveHappy}
            alt="Investigator Heroine"
            pose={isWalking ? 'walk' : 'idle'}
            facing={facing}
            imgClassName="h-52 sm:h-72 lg:h-80 w-auto object-contain"
          />
        </motion.div>
      </StorybookParallaxStage>

      {/* Bottom Center Quick Witness Portraits Bar (All 8 Illustrated Friend Sprites!) */}
      {!isControlLocked && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[95vw] overflow-x-auto px-3 py-2 rounded-2xl bg-[#fdfbf7]/95 backdrop-blur-md border border-[#c5a059] shadow-xl flex items-center space-x-2"
        >
          <span className="text-[10px] font-mono font-bold text-[#8b3a2b] uppercase whitespace-nowrap pr-1">
            FRIENDS:
          </span>
          {WITNESS_NPCS.map((w) => {
            const done = gameState.interviewedWitnessIds.includes(w.id);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  soundFx.playInspect();
                  onSelectWitness(w);
                }}
                title={`Talk to ${w.displayName}`}
                className={`relative shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 overflow-hidden transition-all hover:scale-110 ${
                  done
                    ? 'border-[#4f772d] bg-[#eef3ea]'
                    : 'border-[#d8c8b4] bg-[#f5ede2] hover:border-[#8b3a2b]'
                }`}
              >
                <img
                  src={STORYBOOK_WITNESS_SPRITES[w.index]}
                  alt={w.shortName}
                  className="w-full h-full object-cover object-top"
                />
                {done && (
                  <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#4f772d] text-white text-[8px] font-bold flex items-center justify-center rounded-tl">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Contextual Near-Station Prompt */}
      {nearbyHotspot && !isControlLocked && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            soundFx.playInspect();
            onSelectStation(nearbyHotspot.station);
          }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 cursor-pointer animate-bounce"
        >
          <button
            type="button"
            className="px-5 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] border-2 border-[#d4af37] font-mono text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-xl"
          >
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>PRESS [E] OR CLICK — {nearbyHotspot.title}</span>
          </button>
        </div>
      )}
    </div>
  );
};
