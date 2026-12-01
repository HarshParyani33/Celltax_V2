import React from 'react';
import { motion } from 'framer-motion';
import { STORYBOOK_BACKGROUNDS, STORYBOOK_HERO_SPRITES } from '../../data/storybookAssets';

interface IllustratedCarSceneProps {
  dialogueStep: number;
}

export const IllustratedCarScene: React.FC<IllustratedCarSceneProps> = ({ dialogueStep }) => {
  // Subtle cinematic camera framing variation per dialogue line
  const isCloseUp = dialogueStep % 2 === 1;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#f5be96]">
      {/* Animated Scrolling Coastal Sunset Panorama */}
      <motion.div
        animate={{
          scale: isCloseUp ? 1.18 : 1.04,
          x: ['0%', '-4%', '0%'],
        }}
        transition={{
          scale: { duration: 1.4, ease: [0.22, 1, 0.36, 1] },
          x: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="absolute -inset-6 z-0"
      >
        <img
          src={STORYBOOK_BACKGROUNDS.carRoad}
          alt="Golden Hour Coastal Cliff Road"
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Soft Sunset Horizon Glow */}
      <div
        className="absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 38%, rgba(255,222,150,0.28), transparent 60%)',
        }}
      />

      {/* Animated Speed Streaks & Golden Breeze Motes */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ x: '110vw', opacity: 0 }}
            animate={{ x: '-25vw', opacity: [0, 0.45, 0] }}
            transition={{
              duration: 1.4 + (i % 4) * 0.35,
              repeat: Infinity,
              delay: i * 0.3,
              ease: 'linear',
            }}
            style={{ top: `${58 + (i % 5) * 8}%` }}
            className="absolute h-0.5 w-24 sm:w-40 rounded-full bg-gradient-to-r from-transparent via-[#fff3cf] to-transparent"
          />
        ))}
      </div>

      {/* Illustrated Vintage Convertible Cruiser with Both Characters Seated Inside */}
      <motion.div
        animate={{
          y: [0, -3, 0, -2, 0],
          scale: isCloseUp ? 1.14 : 1.0,
        }}
        transition={{
          y: { duration: 0.45, repeat: Infinity, ease: 'easeInOut' },
          scale: { duration: 1.2, ease: [0.22, 1, 0.36, 1] },
        }}
        className="absolute bottom-[12%] sm:bottom-[14%] left-1/2 -translate-x-1/2 z-20 w-[86vw] max-w-[740px] flex items-end justify-center"
      >
        <div className="relative w-full aspect-[1248/422]">
          {/* Soft Moving Car Shadow on Road */}
          <div className="absolute -bottom-2 left-[10%] right-[10%] h-6 rounded-full bg-[#2d2016]/45 blur-md z-0" />

          {/* Seated Boyfriend (Driver / Back-right cockpit) */}
          <div
            className="absolute z-10 overflow-hidden"
            style={{
              left: '40%',
              bottom: '54%',
              width: '14%',
              height: '48%',
            }}
          >
            <img
              src={STORYBOOK_HERO_SPRITES.boy.detective}
              alt="Partner driving"
              className="w-full h-auto object-cover object-top scale-110 origin-top"
            />
          </div>

          {/* Seated Girl (Passenger / Foreground cockpit) */}
          <div
            className="absolute z-20 overflow-hidden"
            style={{
              left: '31%',
              bottom: '53%',
              width: '16%',
              height: '50%',
            }}
          >
            <motion.img
              src={STORYBOOK_HERO_SPRITES.girl.detectiveHappy}
              alt="Investigator enjoying sunset drive"
              animate={{ rotate: [-1.5, 1.5, -1.5] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-full h-auto object-cover object-top scale-110 origin-top"
            />
          </div>

          {/* Convertible Car Body Foreground Cutout */}
          <img
            src={STORYBOOK_HERO_SPRITES.props.carCruiser}
            alt="Vintage Sunset Convertible Car"
            className="relative z-30 w-full h-full object-contain drop-shadow-xl"
          />
        </div>
      </motion.div>
    </div>
  );
};
