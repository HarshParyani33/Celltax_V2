import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Lock,
  Radio,
  Play,
  Square,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  Volume2,
} from 'lucide-react';
import { MYSTERY_RECORDING_FILE } from '../../data/witnessGameData';
import type { GameProgressionState } from '../../types/game';
import { isMysteryRecordingDecrypted } from '../../utils/gameProgression';
import { soundFx } from '../../utils/audio';

interface MysteryRecordingModalProps {
  gameState: GameProgressionState;
  onMarkPlayed: () => void;
  onClose: () => void;
}

const TAPE_FALLBACK_DURATION_SEC = 7.5;

export const MysteryRecordingModal: React.FC<MysteryRecordingModalProps> = ({
  gameState,
  onMarkPlayed,
  onClose,
}) => {
  const recording = MYSTERY_RECORDING_FILE;
  const decrypted = isMysteryRecordingDecrypted(gameState, recording);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0); // 0..1
  const [playCount, setPlayCount] = useState(gameState.mysteryRecordingPlayed ? 1 : 0);
  const timerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const registeredSrcRef = useRef<string | null>(null);
  const manifestCheckedRef = useRef(false);

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setPlayProgress(0);
  };

  useEffect(() => {
    if (manifestCheckedRef.current || typeof fetch === 'undefined') return;
    manifestCheckedRef.current = true;
    fetch('/audio/tracks.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { availableEvidenceAudio?: Record<string, string> } | null) => {
        const src = data?.availableEvidenceAudio?.[recording.id];
        if (src) {
          registeredSrcRef.current = src;
        }
      })
      .catch(() => {});

    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (audioElRef.current) audioElRef.current.pause();
    };
  }, [recording.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playKeypress();
        stopPlayback();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const startPlayback = () => {
    if (!decrypted) {
      soundFx.playGentleError();
      return;
    }
    stopPlayback();
    soundFx.playInspect();
    setIsPlaying(true);
    setPlayCount((c) => c + 1);
    onMarkPlayed();

    const realSrc = registeredSrcRef.current || recording.audioAssetPath;
    if (realSrc && typeof Audio !== 'undefined') {
      const el = new Audio(realSrc);
      el.muted = soundFx.getMuted();
      el.volume = Math.max(0, Math.min(1, soundFx.getSfxVolume()));
      audioElRef.current = el;
      el.play().catch(() => {});
    }

    const startedAt = performance.now();
    timerRef.current = window.setInterval(() => {
      const audioEl = audioElRef.current;
      let nextProg: number;
      if (audioEl && audioEl.duration && Number.isFinite(audioEl.duration)) {
        nextProg = Math.min(1, audioEl.currentTime / audioEl.duration);
      } else {
        const elapsedSec = (performance.now() - startedAt) / 1000;
        nextProg = Math.min(1, elapsedSec / TAPE_FALLBACK_DURATION_SEC);
      }
      setPlayProgress(nextProg);
      if (nextProg >= 1) {
        stopPlayback();
      }
    }, 60);
  };

  const activeLineIndex = isPlaying
    ? Math.min(
        recording.transcriptLines.length - 1,
        Math.floor(playProgress * recording.transcriptLines.length)
      )
    : -1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#140e0b]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={recording.label}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-3xl max-h-[90vh] overflow-hidden rounded-3xl bg-[#1f1916] text-[#faf6f0] border-2 border-[#d4af37]/80 shadow-2xl flex flex-col"
      >
        {/* Top Classified Evidence Header */}
        <div className="px-6 py-4 bg-[#15110f] border-b border-[#d4af37]/30 flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5 text-xs font-mono font-bold text-[#f5cf6e]">
            <Radio className={`w-4 h-4 ${isPlaying ? 'animate-pulse text-[#ff8a7a]' : 'text-[#d4af37]'}`} />
            <span>{recording.label}</span>
          </div>

          <div className="flex items-center space-x-2.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase flex items-center space-x-1 ${
                decrypted
                  ? 'bg-[#2a3b29] text-[#b4e3ad] border border-[#5b8a57]'
                  : 'bg-[#452420] text-[#ffb4a8] border border-[#a84b42]'
              }`}
            >
              {decrypted ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>{decrypted ? 'DECRYPTED AUDIO' : 'RESTRICTED // LOCKED'}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                stopPlayback();
                onClose();
              }}
              aria-label="Close mystery recording file"
              className="p-1.5 rounded-full hover:bg-[#352a24] text-[#c7b8a8] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {/* Unknown Caller Source &Tape Metadata */}
          <div className="p-3.5 rounded-2xl bg-[#2a221d] border border-[#d4af37]/25 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[10px] font-mono font-bold text-[#d4af37] uppercase tracking-widest flex items-center space-x-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{recording.classification}</span>
              </div>
              <div className="font-editorial text-xl font-bold text-[#faf6f0]">
                {recording.sourceLabel}
              </div>
              <div className="text-xs font-mono text-[#b9aa9b]">
                Asset Slot: {recording.audioAssetPath} • Duration: {recording.duration}
              </div>
            </div>

            {/* Playback Action Buttons */}
            <div className="flex items-center space-x-2">
              {decrypted ? (
                <>
                  {isPlaying ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playKeypress();
                        stopPlayback();
                      }}
                      className="px-4 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#a64534] text-white font-mono text-xs font-bold flex items-center space-x-1.5 shadow-md"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>STOP TAPE</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startPlayback}
                      className="px-5 py-2 rounded-full bg-[#d4af37] hover:bg-[#e7c44d] text-[#1f1916] font-mono text-xs font-bold flex items-center space-x-1.5 shadow-md"
                    >
                      {playCount > 0 ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>REPLAY RECORDING</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>PLAY RECORDING</span>
                        </>
                      )}
                    </button>
                  )}
                </>
              ) : (
                <div className="px-4 py-2 rounded-full bg-[#382722] border border-[#a84b42]/60 text-[#ffb4a8] font-mono text-[11px] font-bold flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {gameState.interviewedWitnessIds.length} / {recording.unlockRequirement.minWitnessesInterviewed} WITNESSES
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Animated Stylized Tape Waveform Bar */}
          <div className="p-4 rounded-2xl bg-[#161210] border border-[#3a2f28] space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#b9aa9b]">
              <span className="flex items-center space-x-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>{isPlaying ? 'PLAYING RESTRICTED AUDIO...' : decrypted ? 'TAPE READY FOR PLAYBACK' : 'SIGNAL ENCRYPTED'}</span>
              </span>
              <span>{Math.round(playProgress * 100)}%</span>
            </div>
            <div className="flex items-end space-x-1 h-10 px-1">
              {Array.from({ length: 32 }).map((_, idx) => {
                const norm = idx / 32;
                const active = isPlaying && norm <= playProgress;
                const barHeight = decrypted
                  ? 22 + ((idx * 17) % 68)
                  : 14 + ((idx * 7) % 24);
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-full transition-all duration-150 ${
                      !decrypted
                        ? 'bg-[#463830]'
                        : active
                        ? 'bg-[#d4af37]'
                        : 'bg-[#5a4a3f]'
                    }`}
                    style={{
                      height: `${
                        isPlaying
                          ? Math.max(18, Math.min(100, barHeight + (idx % 2 === 0 ? 12 : -8)))
                          : barHeight
                      }%`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Synchronized Captions & Transcript / Redacted Lock Notice */}
          {!decrypted ? (
            <div className="p-5 rounded-2xl bg-[#2a201d] border border-dashed border-[#a84b42] space-y-2 text-center">
              <div className="text-xs font-mono font-bold text-[#ffb4a8] uppercase">
                DECRYPTION REQUIRED TO LISTEN
              </div>
              <p className="font-serif italic text-base text-[#dfd2c0]">
                "{recording.unlockRequirement.hint}"
              </p>
              <div className="text-[11px] font-mono text-[#8a7667] pt-1">
                [REDACTED TRANSCRIPT — INTERVIEW {recording.unlockRequirement.minWitnessesInterviewed} WITNESSES AROUND THE STUDIO TO UNLOCK]
              </div>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-2xl bg-[#261f1b] border border-[#4a3b31] space-y-2">
                <div className="text-[10px] font-mono font-bold text-[#d4af37] uppercase tracking-wider">
                  AUDIO CAPTIONS &amp; PLACEHOLDER TRANSCRIPT
                </div>
                <div className="space-y-2">
                  {recording.transcriptLines.map((line, idx) => {
                    const isHighlightedLine = idx === activeLineIndex;
                    return (
                      <div
                        key={line.id}
                        className={`px-3 py-2 rounded-xl border transition-all ${
                          isHighlightedLine
                            ? 'bg-[#3a2d23] border-[#d4af37] text-white'
                            : 'bg-[#1c1613] border-[#3a2f28] text-[#dfd2c0]'
                        }`}
                      >
                        <span className="text-[10px] font-mono font-bold text-[#d4af37] mr-2">
                          [{line.timeLabel}]
                        </span>
                        <span className="font-serif italic text-sm sm:text-base">{line.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#2c2519] border border-[#d4af37]/50 space-y-1.5">
                <div className="text-[10px] font-mono font-bold text-[#f5cf6e] uppercase flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>DETECTIVE ANALYSIS NOTE</span>
                </div>
                <p className="font-sans text-xs sm:text-sm text-[#f3eadc] leading-relaxed">
                  {recording.summaryClue}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#15110f] border-t border-[#d4af37]/25 flex justify-end">
          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              stopPlayback();
              onClose();
            }}
            className="px-6 py-2 rounded-full bg-[#d4af37] hover:bg-[#e5c24f] text-[#1f1916] font-mono text-xs font-bold uppercase tracking-wider"
          >
            RETURN TO STUDIO
          </button>
        </div>
      </motion.div>
    </div>
  );
};
