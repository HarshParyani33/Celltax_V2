import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HallwayNarrationCue } from '../../types/game';

interface CinematicSubtitlesProps {
  cue: HallwayNarrationCue | null;
}

/**
 * Movie-style bottom-center subtitles: no opaque dialogue card,
 * max two lines, no Next button, and smooth fade transitions.
 */
export const CinematicSubtitles: React.FC<CinematicSubtitlesProps> = ({ cue }) => {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 pointer-events-none flex flex-col items-center justify-end px-6 pb-8 sm:pb-10 bg-gradient-to-t from-black/45 via-black/15 to-transparent min-h-[120px]"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {cue && (
          <motion.div
            key={cue.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="max-w-4xl text-center space-y-1 px-2"
          >
            <div
              className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#f5d5a7]/95"
              style={{
                textShadow: '0 1px 6px rgba(0, 0, 0, 0.9)',
              }}
            >
              {cue.speaker}
            </div>
            <p
              className="font-serif text-base sm:text-lg text-[#faf6f0] leading-snug line-clamp-2"
              style={{
                textShadow:
                  '0 2px 10px rgba(18, 10, 6, 0.95), 0 1px 3px rgba(0, 0, 0, 0.9)',
              }}
            >
              {cue.text}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
