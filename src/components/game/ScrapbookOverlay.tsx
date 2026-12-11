import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Camera,
  Sparkles,
  CheckCircle2,
  Bookmark,
} from 'lucide-react';
import { SCRAPBOOK_BOOK_PAGES } from '../../data/witnessGameData';
import { soundFx } from '../../utils/audio';

interface ScrapbookOverlayProps {
  inspectedPageIds: string[];
  onInspectPage: (pageId: string, clueId?: string) => void;
  onClose: () => void;
}

export const ScrapbookOverlay: React.FC<ScrapbookOverlayProps> = ({
  inspectedPageIds,
  onInspectPage,
  onClose,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const page = SCRAPBOOK_BOOK_PAGES[pageIdx];

  // Record current page & any clue on it as inspected
  useEffect(() => {
    setImgFailed(false);
    if (page) {
      onInspectPage(page.id, page.revealsClueId);
    }
  }, [page?.id]);

  const turnPage = (dir: 'next' | 'prev') => {
    if (isFlipping) return;
    if (dir === 'next' && pageIdx >= SCRAPBOOK_BOOK_PAGES.length - 1) return;
    if (dir === 'prev' && pageIdx <= 0) return;

    soundFx.playPageTurn();
    setFlipDirection(dir);
    setIsFlipping(true);

    setTimeout(() => {
      setPageIdx((prev) => (dir === 'next' ? prev + 1 : prev - 1));
      setFlipDirection(null);
      setIsFlipping(false);
    }, 440);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playKeypress();
        onClose();
      } else if (e.key === 'ArrowRight') {
        turnPage('next');
      } else if (e.key === 'ArrowLeft') {
        turnPage('prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pageIdx, isFlipping, onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#2d2016]/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Physical Scrapbook Table"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        className="w-full max-w-5xl space-y-4"
      >
        {/* Top Close & Title Strip */}
        <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#fdfbf7]/95 border border-[#c5a059] shadow-lg">
          <div className="flex items-center space-x-2 text-xs font-mono font-bold text-[#8b3a2b]">
            <Bookmark className="w-4 h-4 text-[#d4af37]" />
            <span>AREA B: PHYSICAL SCRAPBOOK // {page.dateLabel.toUpperCase()}</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="hidden sm:inline text-xs font-mono text-[#6d5b52]">
              Pages Inspected: {inspectedPageIds.length} / {SCRAPBOOK_BOOK_PAGES.length}
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onClose();
              }}
              className="px-3 py-1 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] text-xs font-mono font-bold flex items-center space-x-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>CLOSE BOOK</span>
            </button>
          </div>
        </div>

        {/* Open Physical 3D Leather Scrapbook Spread */}
        <div className="relative p-4 sm:p-6 rounded-3xl bg-[#5c3026] border-4 border-[#3e1e17] shadow-2xl perspective-1500">
          {/* Stitched Gold Book Rim */}
          <div className="border-2 border-dashed border-[#c5a059]/45 rounded-2xl p-2 sm:p-3 bg-[#f7efe4]">
            <div className="relative grid grid-cols-1 md:grid-cols-2 min-h-[420px] sm:min-h-[470px] rounded-xl overflow-hidden shadow-inner bg-[#fdfbf7]">
              {/* Book Central Spine Shadow */}
              <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-10 -translate-x-1/2 bg-gradient-to-r from-black/10 via-black/25 to-black/10 pointer-events-none z-20" />

              {/* Left Verso Page: Chapter Notes & Clues */}
              <div className="p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-r from-[#f8f1e6] to-[#fdfbf7] border-b md:border-b-0 md:border-r border-[#e4d8c8]">
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8a7667]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f0e4d7] text-[#8b3a2b] font-bold">
                      {page.dateLabel}
                    </span>
                    {page.relatedWitnessId && (
                      <span>Linked: {page.relatedWitnessId.replace('witness-', 'Friend ')}</span>
                    )}
                  </div>

                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#38261e]">
                    {page.chapterTitle}
                  </h2>

                  <div className="p-4 rounded-xl bg-[#fffdf9] border border-[#e4d8c8] shadow-xs space-y-2">
                    <div className="text-[10px] font-mono font-bold text-[#8a7667] uppercase">
                      HANDWRITTEN MARGIN NOTE
                    </div>
                    <p className="font-handwriting text-xl sm:text-2xl text-[#5c3d2e] leading-snug">
                      "{page.handwrittenNote}"
                    </p>
                  </div>

                  {page.revealsClueId && page.clueTitle && (
                    <div className="p-4 rounded-xl bg-[#eef3ea] border-2 border-[#9caf88] space-y-1.5 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#3b5239]">
                        <span className="flex items-center space-x-1.5">
                          <Sparkles className="w-4 h-4 text-[#d4af37]" />
                          <span>CLUE UNLOCKED FOR EVIDENCE BOARD!</span>
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-[#4f772d]" />
                      </div>
                      <div className="font-serif font-bold text-sm text-[#38261e]">
                        {page.clueTitle}
                      </div>
                      <p className="text-xs text-[#4f614b] leading-relaxed">
                        {page.clueSummary}
                      </p>
                    </div>
                  )}
                </div>

                {/* Page Navigation Controls */}
                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={pageIdx === 0 || isFlipping}
                    onClick={() => turnPage('prev')}
                    className="px-4 py-2 rounded-full bg-[#f5ede2] hover:bg-[#eadbc8] disabled:opacity-40 border border-[#d8c8b4] text-[#38261e] text-xs font-mono font-bold flex items-center space-x-1.5 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>PREVIOUS PAGE</span>
                  </button>

                  <span className="text-xs font-mono text-[#8a7667]">
                    {pageIdx + 1} / {SCRAPBOOK_BOOK_PAGES.length}
                  </span>
                </div>
              </div>

              {/* Right Recto Page: Polaroid Photo Placeholder & Captions */}
              <div className="p-6 sm:p-8 flex flex-col justify-between bg-gradient-to-l from-[#f8f1e6] to-[#fdfbf7] relative">
                <div className="flex-1 flex flex-col items-center justify-center">
                  {/* Polaroid Frame with Washi Tape */}
                  <div className="relative w-full max-w-sm bg-white p-4 pb-8 rounded-lg border border-[#dfd2c0] shadow-xl transform rotate-1">
                    {/* Decorative Washi Tape Strip */}
                    <div className="w-24 h-5 bg-[#d99b9b]/75 absolute -top-2.5 left-1/2 -translate-x-1/2 transform -rotate-2 rounded-xs" />

                    {/* Polaroid Photo Area */}
                    <div
                      className="aspect-[4/3] w-full rounded flex flex-col items-center justify-center overflow-hidden text-center border border-[#e4d8c8]"
                      style={{ backgroundColor: page.photoTint }}
                    >
                      {page.imageUrl && !imgFailed ? (
                        <img
                          src={page.imageUrl}
                          alt={page.chapterTitle}
                          onError={() => setImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="p-4 flex flex-col items-center justify-center">
                          <Camera className="w-10 h-10 text-[#38261e]/45 mb-2" />
                          <div className="font-mono text-xs font-bold text-[#38261e]/80">
                            {page.photoLabel}
                          </div>
                          <div className="text-[10px] font-sans text-[#38261e]/65 mt-1">
                            Add photo at {page.imageUrl ?? `/images/memories/${page.id}.jpeg`}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Handwritten Caption Placeholder */}
                    <p className="mt-4 text-center font-handwriting text-xl text-[#5c3d2e]">
                      {page.captionPlaceholder}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end">
                  <button
                    type="button"
                    disabled={pageIdx === SCRAPBOOK_BOOK_PAGES.length - 1 || isFlipping}
                    onClick={() => turnPage('next')}
                    className="px-4 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] disabled:opacity-40 text-[#faf6f0] text-xs font-mono font-bold flex items-center space-x-1.5 shadow-sm transition-all"
                  >
                    <span>NEXT PAGE</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Animated 3D Page Turning Leaf Overlay */}
              {isFlipping && (
                <motion.div
                  initial={{ rotateY: flipDirection === 'next' ? 0 : -180 }}
                  animate={{ rotateY: flipDirection === 'next' ? -180 : 0 }}
                  transition={{ duration: 0.44, ease: [0.45, 0.05, 0.55, 0.95] }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="hidden md:block absolute top-0 bottom-0 right-0 w-1/2 origin-left bg-gradient-to-r from-[#ede3d5] to-[#fdfbf7] border-l border-[#d8c8b4] shadow-2xl z-30 pointer-events-none"
                />
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
