import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { StorybookParallaxStage } from './StorybookParallaxStage';
import { StorybookSprite } from './StorybookSprite';
import { STORYBOOK_BACKGROUNDS, STORYBOOK_HERO_SPRITES } from '../../data/storybookAssets';
import { soundFx } from '../../utils/audio';

export type OverlookProposalStep =
  | 'walking'
  | 'kneeling'
  | 'accepted'
  | 'not_yet'
  | 'declined';

interface IllustratedOverlookSceneProps {
  mode: 'identity_reveal' | 'overlook_explore' | 'proposal' | 'proposal_declined_ending';
  revealDialogueStep: number;
  proposalStep: OverlookProposalStep;
  onWalkArrived: () => void;
  onStartProposalFromExplore: () => void;
}

export const IllustratedOverlookScene: React.FC<IllustratedOverlookSceneProps> = ({
  mode,
  revealDialogueStep,
  proposalStep,
  onWalkArrived,
  onStartProposalFromExplore,
}) => {
  // Playable girl position during overlook_explore mode
  const [explorePos, setExplorePos] = useState({ x: 30, y: 74 });
  const [exploreFacing, setExploreFacing] = useState<'left' | 'right'>('right');
  const [exploreWalking, setExploreWalking] = useState(false);

  // Trigger walk-to-kneel arrival cleanly when entering 'walking' step
  useEffect(() => {
    if (mode === 'proposal' && proposalStep === 'walking') {
      const timer = setTimeout(() => {
        onWalkArrived();
      }, 1750);
      return () => clearTimeout(timer);
    }
  }, [mode, proposalStep, onWalkArrived]);

  // Brief WASD / Arrow / E controls during overlook_explore
  useEffect(() => {
    if (mode !== 'overlook_explore') return;

    const keys: { [k: string]: boolean } = {};
    let rafId = 0;
    let last = performance.now();

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'KeyE') {
        soundFx.playInspect();
        onStartProposalFromExplore();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let dx = 0;
      let dy = 0;
      if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;

      const moving = dx !== 0 || dy !== 0;
      setExploreWalking(moving);
      if (moving) {
        if (dx !== 0) setExploreFacing(dx < 0 ? 'left' : 'right');
        setExplorePos((prev) => ({
          x: Math.max(16, Math.min(54, prev.x + dx * 24 * dt)),
          y: Math.max(64, Math.min(86, prev.y + dy * 18 * dt)),
        }));
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, onStartProposalFromExplore]);

  // Choose Girl's expressive sprite (surprised emotional moment on Identity Reveal lines 3+ and Kneeling Proposal!)
  const isSurprisedOrTouched =
    (mode === 'identity_reveal' && revealDialogueStep >= 2) ||
    (mode === 'proposal' && (proposalStep === 'kneeling' || proposalStep === 'accepted'));

  const girlSpriteSrc = isSurprisedOrTouched
    ? STORYBOOK_HERO_SPRITES.girl.detectiveSurprised
    : STORYBOOK_HERO_SPRITES.girl.detectiveHappy;

  const isCloseReveal = mode === 'identity_reveal' && revealDialogueStep >= 2;

  return (
    <div className="relative w-full h-full overflow-hidden">
      <StorybookParallaxStage
        backgroundSrc={STORYBOOK_BACKGROUNDS.scenicOverlook}
        backgroundAlt="Golden Hour Scenic Overlook Terrace"
        particleType={proposalStep === 'accepted' ? 'sparkles' : 'petals'}
        cameraZoom={mode === 'proposal' ? 1.12 : isCloseReveal ? 1.09 : 1.0}
        cameraPanY={mode === 'proposal' ? -2 : 0}
        warmTint={
          proposalStep === 'accepted'
            ? 'rgba(255, 200, 150, 0.35)'
            : 'rgba(255, 210, 140, 0.18)'
        }
      >
        {/* Celebratory Confetti/Petal Burst when YES! is selected */}
        {proposalStep === 'accepted' && (
          <div className="absolute inset-0 pointer-events-none z-30">
            {Array.from({ length: 18 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 1, y: '50%', x: '50%', scale: 0.4 }}
                animate={{
                  opacity: [1, 1, 0],
                  y: `${10 + (i % 5) * 14}%`,
                  x: `${15 + ((i * 19) % 72)}%`,
                  scale: [0.6, 1.3, 0.9],
                  rotate: [0, 180 + i * 35],
                }}
                transition={{ duration: 2.4, repeat: Infinity, delay: (i % 4) * 0.25 }}
                className={`absolute w-3 h-3 rounded-full ${
                  i % 2 === 0 ? 'bg-[#f497ad]' : 'bg-[#ffd66b]'
                }`}
              />
            ))}
          </div>
        )}

        {/* GIRL INVESTIGATOR */}
        <motion.div
          animate={{
            left: mode === 'overlook_explore' ? `${explorePos.x}%` : '34%',
            top: mode === 'overlook_explore' ? `${explorePos.y}%` : '73%',
          }}
          transition={{ duration: mode === 'overlook_explore' ? 0.08 : 0.7 }}
          className="absolute -translate-x-1/2 -translate-y-[84%] z-20 flex flex-col items-center"
        >
          <StorybookSprite
            src={girlSpriteSrc}
            alt="Girl Investigator at Overlook"
            pose={
              proposalStep === 'accepted'
                ? 'celebrate'
                : mode === 'overlook_explore' && exploreWalking
                ? 'walk'
                : isSurprisedOrTouched
                ? 'surprised'
                : 'idle'
            }
            facing={mode === 'overlook_explore' ? exploreFacing : 'right'}
            imgClassName="h-60 sm:h-80 lg:h-[360px] w-auto object-contain"
          />

          {/* Bouquet appears beside/in her hands once she accepts YES! */}
          {proposalStep === 'accepted' && (
            <motion.img
              initial={{ opacity: 0, scale: 0.4, x: 40 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              src={STORYBOOK_HERO_SPRITES.props.bouquet}
              alt="Wildflower Bouquet Received"
              className="absolute right-[-18%] bottom-[38%] w-24 sm:w-28 drop-shadow-lg pointer-events-none"
            />
          )}
        </motion.div>

        {/* BOYFRIEND / COLLEAGUE */}
        <motion.div
          initial={false}
          animate={{
            left:
              mode === 'proposal' && (proposalStep === 'walking' || proposalStep === 'kneeling')
                ? proposalStep === 'walking'
                  ? ['70%', '56%']
                  : '56%'
                : mode === 'proposal' && proposalStep === 'accepted'
                ? '56%'
                : '66%',
            top: mode === 'overlook_explore' ? '72%' : '74%',
          }}
          transition={{ duration: proposalStep === 'walking' ? 1.7 : 0.6, ease: 'easeInOut' }}
          onClick={() => {
            if (mode === 'overlook_explore') {
              soundFx.playInspect();
              onStartProposalFromExplore();
            }
          }}
          className={`absolute -translate-x-1/2 -translate-y-[84%] z-20 flex flex-col items-center ${
            mode === 'overlook_explore' ? 'cursor-pointer' : ''
          }`}
        >
          {mode === 'overlook_explore' && (
            <div className="mb-2 px-3.5 py-1 rounded-full bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] text-[10px] sm:text-xs font-mono font-bold shadow-lg animate-bounce flex items-center space-x-1.5 whitespace-nowrap">
              <Heart className="w-3.5 h-3.5 fill-[#d4af37] text-[#d4af37]" />
              <span>PRESS [E] OR CLICK TO APPROACH PARTNER</span>
            </div>
          )}

          {mode === 'proposal' && proposalStep === 'kneeling' ? (
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45 }}
            >
              <StorybookSprite
                src={STORYBOOK_HERO_SPRITES.boy.kneelingProposal}
                alt="Partner Kneeling with Bouquet"
                pose="kneel"
                imgClassName="h-52 sm:h-68 lg:h-[315px] w-auto object-contain"
              />
            </motion.div>
          ) : (
            <StorybookSprite
              src={STORYBOOK_HERO_SPRITES.boy.detective}
              alt="Partner at Scenic Overlook"
              pose={
                proposalStep === 'walking'
                  ? 'walk'
                  : proposalStep === 'accepted'
                  ? 'celebrate'
                  : mode === 'identity_reveal' || proposalStep === 'not_yet' || proposalStep === 'declined'
                  ? 'talk'
                  : 'idle'
              }
              facing="left"
              isHighlighted={mode === 'overlook_explore'}
              imgClassName="h-60 sm:h-80 lg:h-[360px] w-auto object-contain"
            />
          )}
        </motion.div>
      </StorybookParallaxStage>
    </div>
  );
};
