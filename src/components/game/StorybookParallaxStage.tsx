import React, { useMemo } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface StorybookParallaxStageProps {
  backgroundSrc: string;
  backgroundAlt: string;
  particleType?: 'dust' | 'petals' | 'sparkles' | 'sunset';
  cameraZoom?: number;
  cameraPanX?: number; // percentage shift (-10..10)
  cameraPanY?: number;
  warmTint?: string;
  children?: React.ReactNode;
}

export const StorybookParallaxStage: React.FC<StorybookParallaxStageProps> = ({
  backgroundSrc,
  backgroundAlt,
  particleType = 'dust',
  cameraZoom = 1,
  cameraPanX = 0,
  cameraPanY = 0,
  warmTint = 'rgba(255, 224, 178, 0.08)',
  children,
}) => {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 70, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 70, damping: 20 });

  // Layered parallax offsets
  const bgX = useTransform(springX, [-0.5, 0.5], [14, -14]);
  const bgY = useTransform(springY, [-0.5, 0.5], [10, -10]);
  const midX = useTransform(springX, [-0.5, 0.5], [6, -6]);
  const midY = useTransform(springY, [-0.5, 0.5], [4, -4]);
  const fgX = useTransform(springX, [-0.5, 0.5], [-18, 18]);
  const fgY = useTransform(springY, [-0.5, 0.5], [-12, 12]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  // Precompute deterministic ambient particles (sunset motes / drifting rose petals / sparkles)
  const particles = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        left: `${(i * 19 + 7) % 94}%`,
        top: `${(i * 29 + 11) % 88}%`,
        size: particleType === 'petals' ? 8 + (i % 5) * 2 : 4 + (i % 4) * 2,
        duration: 5.5 + (i % 5) * 1.4,
        delay: (i % 6) * 0.6,
        driftX: ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12)),
        driftY: particleType === 'petals' ? 75 + (i % 4) * 25 : -45 - (i % 4) * 20,
      })),
    [particleType]
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        mouseX.set(0);
        mouseY.set(0);
      }}
      className="relative w-full h-full overflow-hidden bg-[#2d2016]"
    >
      {/* Camera Zoom + Smooth Pan Wrapper */}
      <motion.div
        animate={{
          scale: cameraZoom,
          x: `${cameraPanX}%`,
          y: `${cameraPanY}%`,
        }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full h-full"
      >
        {/* LAYER 0: Illustrated Background PNG with gentle parallax */}
        <motion.div
          style={{ x: bgX, y: bgY }}
          className="absolute -inset-4 z-0"
        >
          <img
            src={backgroundSrc}
            alt={backgroundAlt}
            draggable={false}
            className="w-full h-full object-cover select-none"
          />
          {/* Soft atmospheric lighting wash */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at 65% 28%, ${warmTint}, transparent 68%)`,
            }}
          />
        </motion.div>

        {/* LAYER 1: Soft Diagonal Sunbeam Overlay */}
        <div
          className="absolute inset-0 z-10 pointer-events-none opacity-45"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,244,214,0.22) 0%, transparent 45%, rgba(45,32,22,0.18) 100%)',
          }}
        />

        {/* LAYER 2: Interactive World Stage (Hotspots & Character Sprites) */}
        <motion.div
          style={{ x: midX, y: midY }}
          className="absolute inset-0 z-20"
        >
          {children}
        </motion.div>

        {/* LAYER 3: Foreground Drifting Atmospheric Particles (Motes / Petals / Sparkles) */}
        <motion.div
          style={{ x: fgX, y: fgY }}
          className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
        >
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, x: 0, y: 0, rotate: 0 }}
              animate={{
                opacity: [0, 0.75, 0.75, 0],
                x: [0, p.driftX, p.driftX * 1.4],
                y: [0, p.driftY * 0.6, p.driftY],
                rotate: particleType === 'petals' ? [0, 90, 210] : [0, 0, 0],
              }}
              transition={{
                duration: p.duration,
                repeat: Infinity,
                delay: p.delay,
                ease: 'easeInOut',
              }}
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: particleType === 'petals' ? p.size * 0.7 : p.size,
              }}
              className={`absolute ${
                particleType === 'petals'
                  ? 'rounded-tl-full rounded-br-full bg-[#f5a9b8]/85 shadow-sm'
                  : particleType === 'sparkles'
                  ? 'rounded-full bg-[#fff0a6] shadow-[0_0_8px_rgba(255,224,130,0.9)]'
                  : 'rounded-full bg-[#ffe8b8]/70 blur-[0.5px]'
              }`}
            />
          ))}

          {/* Gentle Storybook Framing Vignette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              boxShadow: 'inset 0 0 90px rgba(45,32,22,0.34)',
            }}
          />
        </motion.div>
      </motion.div>
    </div>
  );
};
