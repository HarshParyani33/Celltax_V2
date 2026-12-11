import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Heart, Camera, Sparkles, RotateCcw } from 'lucide-react';
import {
  DATE_BIRTHDAY_LETTER,
  DATE_GALLERY_PLACEHOLDERS,
} from '../../data/witnessGameData';
import { soundFx } from '../../utils/audio';

interface FinalBirthdayOverlayProps {
  acceptedProposal: boolean;
  datePhotoTaken: boolean;
  onClose: () => void;
  onReplay: () => void;
  onReturnToProposal?: () => void;
}

export const FinalBirthdayOverlay: React.FC<FinalBirthdayOverlayProps> = ({
  acceptedProposal,
  datePhotoTaken,
  onClose,
  onReplay,
  onReturnToProposal,
}) => {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#2d2016]/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Final Birthday Letter and Gallery"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#fdfbf7] texture-paper border-2 border-[#d4af37] shadow-2xl p-6 sm:p-10 space-y-8"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#e4d8c8] pb-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#fae8e6] text-[#8b3a2b] text-[11px] font-mono font-bold mb-2">
              <Heart className="w-3.5 h-3.5 fill-[#c25e5e] text-[#c25e5e]" />
              <span>
                {acceptedProposal
                  ? 'CASE CLOSED // FIRST DATE & BIRTHDAY CELEBRATION'
                  : 'CASE CLOSED // HAPPY BIRTHDAY CELEBRATION'}
              </span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#38261e]">
              {DATE_BIRTHDAY_LETTER.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              onClose();
            }}
            aria-label="Close letter"
            className="p-2 rounded-full hover:bg-[#e8dcce] text-[#6d5b52] hover:text-[#38261e]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Final Birthday Letter Stationery */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#fffdfa] border border-[#dfd2c0] shadow-inner space-y-4">
          <div className="font-handwriting text-3xl text-[#8b3a2b] font-bold">
            {DATE_BIRTHDAY_LETTER.salutation}
          </div>
          <div className="space-y-3 font-serif text-base sm:text-lg text-[#38261e] leading-relaxed italic">
            {DATE_BIRTHDAY_LETTER.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="pt-3 font-handwriting text-2xl text-[#8b3a2b] text-right">
            — {DATE_BIRTHDAY_LETTER.signOff}
          </div>
        </div>

        {/* Keepsake Photo Gallery (Placeholder Safe) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-bold text-[#38261e] flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-[#d4af37]" />
              <span>
                {acceptedProposal ? 'Date, Momos & Club Keepsake Gallery' : 'Friends & Birthday Keepsake Gallery'}
              </span>
            </h3>
            {datePhotoTaken && acceptedProposal && (
              <span className="px-2.5 py-1 rounded-full bg-[#eef3ea] text-[#3b5239] text-[11px] font-mono font-bold">
                ✓ Sunset Photo Saved
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {DATE_GALLERY_PLACEHOLDERS.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3 pb-5 rounded-xl border border-[#e4d8c8] shadow-md transform hover:-rotate-1 transition-transform"
              >
                <div
                  className="aspect-[4/3] rounded-lg flex flex-col items-center justify-center overflow-hidden text-center border border-[#e4d8c8]"
                  style={{ backgroundColor: item.tint }}
                >
                  {item.imageUrl && !failedIds[item.id] ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      onError={() =>
                        setFailedIds((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-3 flex flex-col items-center justify-center">
                      <Camera className="w-7 h-7 text-[#38261e]/45 mb-1.5" />
                      <div className="text-[10px] font-mono font-bold text-[#38261e]/75 uppercase">
                        {item.tag}
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-3 text-center space-y-1">
                  <div className="font-serif font-bold text-sm text-[#38261e]">
                    {item.title}
                  </div>
                  <p className="font-handwriting text-base text-[#6d5b52] leading-snug">
                    {item.caption}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[#e4d8c8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onReplay();
              }}
              className="px-5 py-2.5 rounded-full bg-[#f5ede2] hover:bg-[#ebdccb] border border-[#d8c8b4] text-[#38261e] font-mono text-xs font-bold flex items-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>REPLAY ADVENTURE</span>
            </button>

            {!acceptedProposal && onReturnToProposal && (
              <button
                type="button"
                onClick={onReturnToProposal}
                className="px-5 py-2.5 rounded-full bg-[#fae8e6] hover:bg-[#f5d3cf] border border-[#d98a8c] text-[#8b3a2b] font-mono text-xs font-bold flex items-center space-x-2"
              >
                <Heart className="w-4 h-4 fill-[#c25e5e] text-[#c25e5e]" />
                <span>BACK TO PROPOSAL</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              onClose();
            }}
            className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold uppercase tracking-wider shadow-md"
          >
            {acceptedProposal ? 'RETURN TO CLUB PARTY' : 'CLOSE LETTER'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
