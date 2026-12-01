import React from 'react';
import { motion } from 'framer-motion';

export type SpritePose = 'idle' | 'walk' | 'talk' | 'surprised' | 'celebrate' | 'kneel' | 'sit';

interface StorybookSpriteProps {
  src: string;
  alt: string;
  pose?: SpritePose;
  facing?: 'left' | 'right';
  className?: string;
  imgClassName?: string;
  isHighlighted?: boolean;
  onClick?: () => void;
}

export const StorybookSprite: React.FC<StorybookSpriteProps> = ({
  src,
  alt,
  pose = 'idle',
  facing = 'right',
  className = '',
  imgClassName = 'h-64 sm:h-80 w-auto object-contain',
  isHighlighted = false,
  onClick,
}) => {
  const getAnimation = () => {
    switch (pose) {
      case 'walk':
        return {
          y: [0, -10, 0, -10, 0],
          rotate: [-1.8, 1.8, -1.8],
        };
      case 'talk':
        return {
          y: [0, -5, 0, -3, 0],
          scaleY: [1, 1.018, 0.995, 1.012, 1],
        };
      case 'surprised':
        return {
          y: [0, -14, 0],
          scale: [1, 1.04, 1],
        };
      case 'celebrate':
        return {
          y: [0, -18, 0, -12, 0],
          rotate: [-2.5, 2.5, -2.5],
        };
      case 'kneel':
        return {
          y: [0, -3, 0],
        };
      case 'sit':
        return {
          y: [0, -2, 0],
        };
      case 'idle':
      default:
        return {
          y: [0, -3, 0],
          scaleY: [1, 1.01, 1],
        };
    }
  };

  const getTransition = () => {
    switch (pose) {
      case 'walk':
        return { duration: 0.55, repeat: Infinity, ease: 'easeInOut' as const };
      case 'talk':
        return { duration: 1.1, repeat: Infinity, ease: 'easeInOut' as const };
      case 'celebrate':
        return { duration: 0.9, repeat: Infinity, ease: 'easeInOut' as const };
      case 'surprised':
        return { duration: 0.65, repeat: 1, ease: 'easeOut' as const };
      default:
        return { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const };
    }
  };

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex flex-col items-center select-none ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <motion.div
        animate={getAnimation()}
        transition={getTransition()}
        style={{
          transformOrigin: 'bottom center',
        }}
        className="relative z-10 flex flex-col items-center"
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
            filter: isHighlighted
              ? 'drop-shadow(0 0 16px rgba(212,175,55,0.85)) drop-shadow(0 10px 16px rgba(45,32,22,0.35))'
              : 'drop-shadow(0 12px 18px rgba(45,32,22,0.32))',
          }}
          className={`transition-[filter] duration-300 ${imgClassName}`}
        />
      </motion.div>

      {/* Soft grounded floor shadow beneath character */}
      <div
        className="w-28 sm:w-36 h-4 -mt-3 rounded-full bg-[#2d2016]/30 blur-[3px] pointer-events-none z-0"
      />
    </div>
  );
};
