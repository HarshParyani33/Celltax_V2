import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Heart,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DATE_BIRTHDAY_LETTER,
  DATE_GALLERY_PLACEHOLDERS,
} from '../../data/witnessGameData';
import {
  STORYBOOK_BACKGROUNDS,
  STORYBOOK_HERO_SPRITES,
} from '../../data/storybookAssets';
import { soundFx } from '../../utils/audio';

interface FinalBirthdayOverlayProps {
  acceptedProposal: boolean;
  datePhotoTaken: boolean;
  onClose: () => void;
  onReplay: () => void;
}

type KeepsakePage = 'gallery' | 'letter';

export const FinalBirthdayOverlay: React.FC<FinalBirthdayOverlayProps> = ({
  acceptedProposal,
  datePhotoTaken,
  onClose,
  onReplay,
}) => {
  const [activePage, setActivePage] = useState<KeepsakePage>('gallery');

  const handleSwitchPage = (target: KeepsakePage) => {
    if (target === activePage) return;
    soundFx.playPageTurn();
    setActivePage(target);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231410]/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
      data-testid="final-birthday-overlay"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative w-full max-w-4xl rounded-[28px] bg-gradient-to-br from-[#fcf7ef] via-[#faf3e6] to-[#f3e6d3] border-2 border-[#d4af37]/50 shadow-[0_30px_80px_rgba(0,0,0,0.55)] overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Top Illustrated Ribbon Header */}
        <div className="relative bg-gradient-to-r from-[#8b3a2b] via-[#9c4536] to-[#7c2d20] text-[#faf6f0] px-5 sm:px-8 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#d4af37]/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#faf6f0]/15 border border-[#f5d5a7]/40 flex items-center justify-center shadow-inner">
              <Heart className="w-5 h-5 text-[#f7c8c8] fill-[#f7c8c8]/50" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-[#f5d5a7]">
                {acceptedProposal
                  ? 'Birthday Edition • Keepsake Album'
                  : 'Warmest Wishes • Keepsake Album'}
              </p>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold leading-tight">
                {DATE_BIRTHDAY_LETTER.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Page Tabs */}
            <div className="flex items-center rounded-full bg-[#2a1611]/35 p-1 border border-white/15">
              <button
                type="button"
                onClick={() => handleSwitchPage('gallery')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                  activePage === 'gallery'
                    ? 'bg-[#faf6f0] text-[#7c2d20] font-bold shadow'
                    : 'text-[#f5e3d3] hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gallery</span>
                <span className="sm:hidden">1</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPage('letter')}
                className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                  activePage === 'letter'
                    ? 'bg-[#faf6f0] text-[#7c2d20] font-bold shadow'
                    : 'text-[#f5e3d3] hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Letter</span>
                <span className="sm:hidden">2</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onClose();
              }}
              aria-label="Close birthday gallery and letter"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Inner Scrollable Book Spread */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
          <AnimatePresence mode="wait">
            {activePage === 'gallery' ? (
              <motion.div
                key="page-gallery"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.28 }}
                className="space-y-6"
              >
                {/* Illustrated Hero Banner */}
                <div className="relative rounded-2xl overflow-hidden border border-[#e2d1ba] shadow-md bg-[#2a1912]">
                  <img
                    src={STORYBOOK_BACKGROUNDS.sunsetMeadowDate}
                    alt="Sunset meadow keepsake backdrop"
                    className="w-full h-36 sm:h-44 object-cover object-center opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#231410]/85 via-[#231410]/55 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-between px-5 sm:px-7">
                    <div className="max-w-md space-y-1.5 text-[#faf6f0]">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#d4af37]/25 border border-[#f5d5a7]/45 text-[10px] font-mono uppercase tracking-[0.2em] text-[#fce7b2]">
                        <Sparkles className="w-3 h-3" />
                        Case Closed • Chapter Complete
                      </div>
                      <h3 className="font-editorial text-xl sm:text-2xl font-bold leading-snug">
                        {acceptedProposal
                          ? 'Happy Birthday! Our Memories & First Date'
                          : 'Happy Birthday, Chief Investigator'}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#f3e1ce] font-serif italic">
                        {datePhotoTaken
                          ? 'Sunset Polaroid saved in your keepsake scrapbook alongside your gift frames.'
                          : 'Flip through the Polaroid scrapbook slots and open your personal birthday letter.'}
                      </p>
                    </div>

                    {/* Paired Illustrated Portraits */}
                    <div className="hidden sm:flex items-end gap-1 h-full pt-3 shrink-0 pointer-events-none">
                      <img
                        src={
                          acceptedProposal
                            ? STORYBOOK_HERO_SPRITES.girl.promDress
                            : STORYBOOK_HERO_SPRITES.girl.detectiveHappy
                        }
                        alt="Her illustrated portrait"
                        className="h-32 md:h-36 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                      />
                      <img
                        src={
                          acceptedProposal
                            ? STORYBOOK_HERO_SPRITES.boy.formalSuit
                            : STORYBOOK_HERO_SPRITES.boy.detective
                        }
                        alt="His illustrated portrait"
                        className="h-36 md:h-40 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  </div>
                </div>

                {/* Staggered Polaroid Gallery Grid */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#8b3a2b]" />
                      <h4 className="font-mono text-xs uppercase tracking-[0.22em] text-[#6d594b] font-bold">
                        Birthday Keepsake Polaroids (Placeholders Ready for Real Photos)
                      </h4>
                    </div>
                    <span className="text-[11px] font-mono text-[#9c8472]">
                      Page 1 of 2
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {DATE_GALLERY_PLACEHOLDERS.map((photo, idx) => {
                      const isJustCapturedDateCard = idx === 0 && acceptedProposal;
                      const tiltClass =
                        idx === 0
                          ? 'sm:-rotate-1'
                          : idx === 1
                            ? 'sm:rotate-1'
                            : 'sm:-rotate-1';

                      return (
                        <motion.div
                          key={photo.id}
                          initial={{ opacity: 0, y: 18, rotate: idx % 2 === 0 ? -2 : 2 }}
                          animate={{ opacity: 1, y: 0, rotate: idx === 1 ? 1 : -1 }}
                          transition={{ delay: 0.08 * idx, duration: 0.35 }}
                          whileHover={{ y: -4, rotate: 0, scale: 1.02 }}
                          className={`relative bg-white p-3 pb-4 rounded-xl border border-[#e4d4bf] shadow-[0_12px_28px_rgba(56,38,30,0.12)] transition-shadow hover:shadow-[0_16px_34px_rgba(139,58,43,0.18)] ${tiltClass}`}
                        >
                          {/* Decorative Washi Tape */}
                          <div
                            className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-sm opacity-85 shadow-sm pointer-events-none"
                            style={{
                              backgroundColor:
                                idx === 0 ? '#f3bfa8' : idx === 1 ? '#ebd39e' : '#bfd4bc',
                              transform: `translateX(-50%) rotate(${idx % 2 === 0 ? '-3deg' : '3deg'})`,
                            }}
                          />

                          {/* Photo Window */}
                          <div
                            className="relative h-36 rounded-lg overflow-hidden border border-[#dfd0bc] flex flex-col items-center justify-center p-2.5 text-center"
                            style={{ backgroundColor: photo.tint }}
                          >
                            {isJustCapturedDateCard ? (
                              <>
                                <img
                                  src={STORYBOOK_BACKGROUNDS.sunsetMeadowDate}
                                  alt="First Date Sunset Portrait"
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#2a150e]/65 via-transparent to-transparent" />
                                <div className="relative z-10 flex items-end justify-center gap-1 h-full pt-2 pointer-events-none">
                                  <img
                                    src={STORYBOOK_HERO_SPRITES.girl.promDress}
                                    alt="Girl in blush pink prom dress"
                                    className="h-28 w-auto object-contain drop-shadow"
                                  />
                                  <img
                                    src={STORYBOOK_HERO_SPRITES.boy.formalSuit}
                                    alt="Boyfriend in formal suit"
                                    className="h-32 w-auto object-contain drop-shadow"
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <ImageIcon className="w-8 h-8 text-[#5d473a]/55 mb-1.5" />
                                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-white/75 text-[#5d473a] border border-white">
                                  {photo.tag}
                                </span>
                                <span className="text-[10px] font-serif italic text-[#5d473a]/75 mt-1.5 px-2">
                                  Insert Personal Photo
                                </span>
                              </>
                            )}

                            {/* Top status pill */}
                            <span
                              className={`absolute top-2 left-2 z-20 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full shadow-sm ${
                                isJustCapturedDateCard && datePhotoTaken
                                  ? 'bg-[#8b3a2b] text-[#faf6f0]'
                                  : 'bg-[#faf6f0]/90 text-[#6d594b]'
                              }`}
                            >
                              {isJustCapturedDateCard && datePhotoTaken
                                ? 'Just Captured'
                                : photo.tag}
                            </span>
                          </div>

                          {/* Polaroid Handwritten Caption */}
                          <div className="mt-3 space-y-1 px-1">
                            <p className="font-editorial text-base font-bold text-[#38261e] leading-snug">
                              {photo.title}
                            </p>
                            <p className="font-serif italic text-xs text-[#6d594b] leading-relaxed">
                              {photo.caption}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="page-letter"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.28 }}
                className="relative"
              >
                {/* Illustrated Parchment Letter Card */}
                <div className="relative bg-[#fffdf8] rounded-2xl border-2 border-[#e4d3bc] shadow-[0_14px_38px_rgba(56,38,30,0.1)] p-6 sm:p-9 overflow-hidden">
                  {/* Subtle Corner Bouquet Ornament */}
                  <img
                    src={STORYBOOK_HERO_SPRITES.props.bouquet}
                    alt=""
                    aria-hidden="true"
                    className="hidden sm:block absolute bottom-4 right-5 w-24 h-auto opacity-85 drop-shadow pointer-events-none select-none"
                  />

                  <div className="relative z-10 max-w-2xl space-y-5">
                    <div className="flex items-center justify-between flex-wrap gap-2 border-b border-[#efe2d0] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-[#8b3a2b] text-[#f5d5a7] flex items-center justify-center shadow">
                          <Heart className="w-4 h-4 fill-current" />
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8b3a2b] font-bold">
                          Handwritten Dedication
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#9c8472]">
                        Page 2 of 2
                      </span>
                    </div>

                    <p className="font-editorial text-2xl sm:text-3xl text-[#7c2d20] font-bold">
                      {DATE_BIRTHDAY_LETTER.salutation}
                    </p>

                    <div className="space-y-4">
                      {DATE_BIRTHDAY_LETTER.paragraphs.map((paragraph, index) => (
                        <motion.p
                          key={paragraph}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.08 * index, duration: 0.35 }}
                          className="font-serif text-base sm:text-lg text-[#433025] leading-relaxed"
                        >
                          {paragraph}
                        </motion.p>
                      ))}
                    </div>

                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.35 }}
                      className="pt-4 border-t border-[#efe2d0] flex items-center justify-between flex-wrap gap-3"
                    >
                      <p className="font-editorial text-xl text-[#8b3a2b] italic font-semibold">
                        {DATE_BIRTHDAY_LETTER.signOff}
                      </p>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#faf2e6] border border-[#e6d3ba] text-[11px] font-mono text-[#7c2d20]">
                        <Sparkles className="w-3.5 h-3.5 text-[#c88d2c]" />
                        {acceptedProposal ? 'Forever & Always' : 'With All Warmth'}
                      </span>
                    </motion.div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Storybook Footer Controls */}
        <div className="px-5 sm:px-8 py-4 bg-[#f5ebdc] border-t border-[#e2d1ba] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {activePage === 'letter' ? (
              <button
                type="button"
                onClick={() => handleSwitchPage('gallery')}
                className="px-4 py-2 rounded-full border border-[#cbb79f] bg-white hover:bg-[#faf4ea] text-xs font-mono uppercase tracking-wider font-bold text-[#38261e] flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Gallery
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSwitchPage('letter')}
                className="px-4 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#732d20] text-[#faf6f0] text-xs font-mono uppercase tracking-wider font-bold flex items-center gap-1.5 shadow transition-colors"
              >
                Read Birthday Letter
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onClose();
              }}
              className="px-4 py-2 rounded-full border border-[#d6c2aa] text-xs font-mono uppercase tracking-wider font-bold text-[#5c483a] hover:bg-[#efe3d1] transition-colors"
            >
              Stay on Scene
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-[#d4af37] to-[#b5742c] hover:brightness-105 text-white text-xs font-mono uppercase tracking-wider font-bold flex items-center gap-1.5 shadow transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay Adventure
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
