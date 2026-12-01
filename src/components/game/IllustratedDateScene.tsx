import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { StorybookParallaxStage } from './StorybookParallaxStage';
import { StorybookSprite } from './StorybookSprite';
import { STORYBOOK_BACKGROUNDS, STORYBOOK_HERO_SPRITES } from '../../data/storybookAssets';

export type DateStoryStage = 'outfit_reveal' | 'walking' | 'picnic' | 'photo';

interface IllustratedDateSceneProps {
  dateStage: DateStoryStage;
}

export const IllustratedDateScene: React.FC<IllustratedDateSceneProps> = ({ dateStage }) => {
  return (
    <div className="relative w-full h-full overflow-hidden">
      <StorybookParallaxStage
        backgroundSrc={STORYBOOK_BACKGROUNDS.sunsetMeadowDate}
        backgroundAlt="Romantic Golden Sunset Meadow Picnic"
        particleType="sparkles"
        cameraZoom={dateStage === 'picnic' || dateStage === 'photo' ? 1.1 : 1.0}
        cameraPanY={dateStage === 'picnic' || dateStage === 'photo' ? -4 : 0}
        warmTint="rgba(255, 200, 145, 0.25)"
      >
        {/* Warm Glow Bloom over the Picnic Blanket */}
        <motion.div
          animate={{ opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[32%] bottom-[16%] w-72 h-40 rounded-full bg-[#ffd27d]/35 blur-2xl pointer-events-none z-10"
        />

        {/* Wardrobe Sparkle Banner on Outfit Reveal Step */}
        {dateStage === 'outfit_reveal' && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-[13%] left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-[#fdfbf7]/95 border border-[#d4af37] shadow-lg flex items-center space-x-2 text-xs font-mono font-bold text-[#8b3a2b]"
          >
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>DRESSED UP FOR OUR FIRST DATE ✨</span>
          </motion.div>
        )}

        {/* BOYFRIEND IN WELL-FITTED FORMAL SUIT */}
        <motion.div
          initial={false}
          animate={{
            left:
              dateStage === 'outfit_reveal'
                ? '58%'
                : dateStage === 'walking'
                ? ['66%', '55%']
                : '53%',
            top: dateStage === 'picnic' || dateStage === 'photo' ? '70%' : '71%',
          }}
          transition={{ duration: dateStage === 'walking' ? 2.4 : 0.85, ease: 'easeInOut' }}
          className="absolute -translate-x-1/2 -translate-y-[84%] z-20"
        >
          <StorybookSprite
            src={STORYBOOK_HERO_SPRITES.boy.formalSuit}
            alt="Partner in Formal Tuxedo Suit"
            pose={
              dateStage === 'walking'
                ? 'walk'
                : dateStage === 'photo'
                ? 'celebrate'
                : 'idle'
            }
            facing="left"
            imgClassName="h-56 sm:h-72 lg:h-[340px] w-auto object-contain"
          />
        </motion.div>

        {/* GIRL IN CUTE PINK PROM DRESS */}
        <motion.div
          initial={false}
          animate={{
            left:
              dateStage === 'outfit_reveal'
                ? '40%'
                : dateStage === 'walking'
                ? ['50%', '41%']
                : '39%',
            top: dateStage === 'picnic' || dateStage === 'photo' ? '71%' : '72%',
          }}
          transition={{ duration: dateStage === 'walking' ? 2.4 : 0.85, ease: 'easeInOut' }}
          className="absolute -translate-x-1/2 -translate-y-[84%] z-20"
        >
          <StorybookSprite
            src={STORYBOOK_HERO_SPRITES.girl.promDress}
            alt="Investigator in Cute Pink Prom Dress"
            pose={
              dateStage === 'walking'
                ? 'walk'
                : dateStage === 'photo'
                ? 'celebrate'
                : 'idle'
            }
            facing="right"
            imgClassName="h-56 sm:h-72 lg:h-[340px] w-auto object-contain"
          />
        </motion.div>
      </StorybookParallaxStage>
    </div>
  );
};
