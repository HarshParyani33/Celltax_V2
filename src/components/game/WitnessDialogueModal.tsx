import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  FolderOpen,
  MessageCircle,
  Sparkles,
  Volume2,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Play,
  Pause,
  Square,
  FileText,
} from 'lucide-react';
import type { WitnessData } from '../../types/game';
import { WITNESS_NPCS, MYSTERY_RECORDING_FILE } from '../../data/witnessGameData';
import { soundFx } from '../../utils/audio';
import { witnessAudioPlayer, WitnessPlaybackSnapshot } from '../../utils/witnessAudioPlayer';

interface WitnessDialogueModalProps {
  mode: 'witness' | 'desk';
  activeWitness: WitnessData | null;
  interviewedIds: string[];
  mysteryRecordingPlayed?: boolean;
  onSelectWitness: (w: WitnessData) => void;
  onMarkInterviewed: (witness: WitnessData) => void;
  onOpenMysteryRecording?: () => void;
  onClose: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

const StylizedPortraitSVG: React.FC<{ witness: WitnessData }> = ({ witness }) => {
  const hasCap = /cap/i.test(witness.accessoryLabel);
  const hasBeanie = /beanie/i.test(witness.accessoryLabel);
  const hasGlasses = /glasses/i.test(witness.accessoryLabel);
  const hasScarf = /scarf/i.test(witness.accessoryLabel);

  return (
    <svg viewBox="0 0 120 120" className="w-full h-full bg-[#f5ede2]">
      <circle cx="60" cy="60" r="52" fill={witness.accentColor} fillOpacity="0.18" />
      <path d="M22 115 C24 82, 96 82, 98 115 Z" fill={witness.accentColor} />
      {hasScarf && <rect x="38" y="78" width="44" height="14" rx="7" fill="#e9b95e" />}
      <rect x="52" y="68" width="16" height="16" rx="4" fill="#f3ccb0" />
      <circle cx="60" cy="52" r="24" fill="#f3ccb0" />
      <path d="M36 48 C36 28, 84 28, 84 48 C82 38, 38 38, 36 48 Z" fill="#4a3529" />
      <circle cx="51" cy="52" r="2.8" fill="#2d2016" />
      <circle cx="69" cy="52" r="2.8" fill="#2d2016" />
      {hasGlasses && (
        <g stroke="#38261e" strokeWidth="2.2" fill="none">
          <circle cx="51" cy="52" r="7" />
          <circle cx="69" cy="52" r="7" />
          <line x1="58" y1="52" x2="62" y2="52" />
        </g>
      )}
      <path d="M53 62 Q60 68 67 62" stroke="#8b3a2b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {hasCap && (
        <g>
          <path d="M35 38 C35 20, 85 20, 85 38 Z" fill={witness.accentColor} />
          <path d="M35 37 L92 39 L84 44 L36 41 Z" fill="#38261e" />
        </g>
      )}
      {hasBeanie && (
        <g>
          <path d="M36 38 C36 16, 84 16, 84 38 Z" fill={witness.accentColor} />
          <circle cx="60" cy="17" r="6" fill="#fdfbf7" />
        </g>
      )}
    </svg>
  );
};

const WitnessPhotoOrAvatar: React.FC<{ witness: WitnessData }> = ({ witness }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [witness.id, witness.photoUrl]);

  if (witness.photoUrl && !failed) {
    return (
      <img
        src={witness.photoUrl}
        alt={witness.displayName}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    );
  }
  return <StylizedPortraitSVG witness={witness} />;
};

export const WitnessDialogueModal: React.FC<WitnessDialogueModalProps> = ({
  mode,
  activeWitness,
  interviewedIds,
  mysteryRecordingPlayed = false,
  onSelectWitness,
  onMarkInterviewed,
  onOpenMysteryRecording,
  onClose,
}) => {
  const [playbackSnap, setPlaybackSnap] = useState<WitnessPlaybackSnapshot>(() =>
    witnessAudioPlayer.getSnapshot()
  );
  const [dossierPlayCount, setDossierPlayCount] = useState(0);

  useEffect(() => {
    const unsub = witnessAudioPlayer.subscribe(setPlaybackSnap);
    return () => {
      unsub();
      witnessAudioPlayer.stop();
    };
  }, []);

  // Stop any previous witness audio when switching folders, and log inspection
  useEffect(() => {
    witnessAudioPlayer.stop();
    setDossierPlayCount(0);
    if (activeWitness) {
      onMarkInterviewed(activeWitness);
    }
  }, [activeWitness?.id]);

  // Escape closes dossier & stops audio cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playKeypress();
        witnessAudioPlayer.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isThisWitnessLoaded = Boolean(
    activeWitness && playbackSnap.witnessId === activeWitness.id
  );
  const isPlayingHere = isThisWitnessLoaded && playbackSnap.isPlaying;
  const isPausedHere = isThisWitnessLoaded && playbackSnap.isPaused;
  const playProgressPct =
    isThisWitnessLoaded && playbackSnap.durationSec > 0
      ? Math.min(100, (playbackSnap.currentTimeSec / playbackSnap.durationSec) * 100)
      : 0;
  const activeSegmentId = isThisWitnessLoaded ? playbackSnap.activeSegment?.id ?? null : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#2d2016]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Witness Dossier and Transcript"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl bg-[#fdfbf7] texture-paper border-2 border-[#c5a059] shadow-2xl flex flex-col"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#f5ede2] border-b border-[#e4d8c8] flex items-center justify-between">
          <div className="flex items-center space-x-2.5 text-xs font-mono font-bold text-[#8b3a2b]">
            <FolderOpen className="w-4 h-4 text-[#8b3a2b]" />
            <span>
              {activeWitness
                ? `WITNESS DOSSIER #0${activeWitness.index} // ${activeWitness.shortName.toUpperCase()}`
                : `AREA A — WITNESS INVESTIGATION DESK (${WITNESS_NPCS.length} PHYSICAL FOLDERS)`}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {activeWitness && mode === 'desk' && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playKeypress();
                  witnessAudioPlayer.stop();
                  onSelectWitness(null as unknown as WitnessData);
                }}
                className="px-3 py-1 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] text-[11px] font-mono text-[#6d5b52] hover:text-[#38261e]"
              >
                ALL {WITNESS_NPCS.length} FOLDERS
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                witnessAudioPlayer.stop();
                onClose();
              }}
              aria-label="Close witness dossier"
              className="p-1.5 rounded-full hover:bg-[#e8dcce] text-[#6d5b52] hover:text-[#38261e] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          {!activeWitness ? (
            /* AREA A: DESK FOLDER GRID VIEW */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-[#38261e]">
                    Witness Investigation Folders
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6d5b52] mt-1">
                    Open any folder to replay a witness recording and read their full timestamped statement, or walk up to each friend around the room.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#eef3ea] border border-[#9caf88] text-[#3b5239] text-xs font-mono font-bold">
                  {interviewedIds.length} / {WITNESS_NPCS.length} INTERVIEWED
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {WITNESS_NPCS.map((w) => {
                  const done = interviewedIds.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        soundFx.playPageTurn();
                        onSelectWitness(w);
                      }}
                      className={`text-left p-4 rounded-2xl border-2 transition-all hover:shadow-md flex flex-col justify-between space-y-3 ${
                        done
                          ? 'bg-[#f4f8f1] border-[#9caf88]'
                          : 'bg-[#fdfbf7] border-[#e4d8c8] hover:border-[#8b3a2b]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white"
                            style={{ backgroundColor: w.accentColor }}
                          >
                            FILE 0{w.index} • {w.voiceRecording.durationLabel}
                          </span>
                          {done && (
                            <span className="text-[10px] font-mono font-bold text-[#4f772d] flex items-center space-x-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>LOGGED</span>
                            </span>
                          )}
                        </div>

                        <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#d8c8b4] mx-auto">
                          <WitnessPhotoOrAvatar witness={w} />
                        </div>

                        <div>
                          <div className="font-serif font-bold text-sm text-[#38261e] leading-snug">
                            {w.shortName}
                          </div>
                          <div className="text-[11px] font-mono text-[#8a7667] truncate">
                            {w.relationship}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#e8dcce] flex items-center justify-between text-[11px] font-mono text-[#8b3a2b] font-bold">
                        <span>OPEN FOLDER</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Separate Classified Audio Folder — NOT one of the 6 Witnesses */}
              {onOpenMysteryRecording && (
                <div className="pt-3 border-t border-[#d8c8b4]">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playInspect();
                      witnessAudioPlayer.stop();
                      onOpenMysteryRecording();
                    }}
                    className="w-full p-4 rounded-2xl bg-[#1f1916] hover:bg-[#2a211d] border-2 border-[#d4af37] text-left text-[#faf6f0] shadow-lg transition-all flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center space-x-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#8b3a2b] border border-[#d4af37]/70 flex items-center justify-center shrink-0">
                        <Volume2 className="w-5 h-5 text-[#f5cf6e]" />
                      </div>
                      <div>
                        <div className="text-[10px] font-mono font-bold text-[#f5cf6e] tracking-widest uppercase">
                          {MYSTERY_RECORDING_FILE.classification} • SEPARATE FROM WITNESSES
                        </div>
                        <div className="font-editorial text-lg font-bold text-[#faf6f0]">
                          {MYSTERY_RECORDING_FILE.label}
                        </div>
                        <div className="text-xs font-mono text-[#b9aa9b]">
                          {MYSTERY_RECORDING_FILE.sourceLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                          interviewedIds.length >=
                          MYSTERY_RECORDING_FILE.unlockRequirement.minWitnessesInterviewed
                            ? 'bg-[#2a3b29] text-[#b4e3ad] border border-[#5b8a57]'
                            : 'bg-[#452420] text-[#ffb4a8] border border-[#a84b42]'
                        }`}
                      >
                        {interviewedIds.length >=
                        MYSTERY_RECORDING_FILE.unlockRequirement.minWitnessesInterviewed
                          ? mysteryRecordingPlayed
                            ? '✓ TAPE HEARD'
                            : 'DECRYPTED'
                          : `LOCKED (${interviewedIds.length}/${MYSTERY_RECORDING_FILE.unlockRequirement.minWitnessesInterviewed} WITNESSES)`}
                      </span>
                      <span className="px-3 py-1.5 rounded-full bg-[#d4af37] text-[#1f1916] font-mono text-[11px] font-bold flex items-center space-x-1">
                        <span>OPEN FILE</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* INDIVIDUAL WITNESS DOSSIER & RECORDING PLAYER VIEW */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Column: Portrait, Status & Synchronized Audio Player */}
              <div className="md:col-span-4 space-y-4">
                <div className="p-3 bg-white rounded-2xl border-2 border-[#d8c8b4] shadow-sm space-y-2">
                  <div className="aspect-square rounded-xl overflow-hidden border border-[#e8dcce]">
                    <WitnessPhotoOrAvatar witness={activeWitness} />
                  </div>
                  <div className="text-center pt-1">
                    <div className="font-editorial font-bold text-base text-[#38261e]">
                      {activeWitness.displayName}
                    </div>
                    <div className="text-xs font-mono text-[#8b3a2b] font-semibold">
                      {activeWitness.relationship}
                    </div>
                    <div className="mt-1.5 inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#eef3ea] border border-[#9caf88] text-[10px] font-mono font-bold text-[#3b5239]">
                      <CheckCircle2 className="w-3 h-3 text-[#4f772d]" />
                      <span>INTERVIEW COMPLETED</span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#f5ede2] border border-[#e4d8c8] space-y-1.5 text-xs">
                  <div className="text-[10px] font-mono font-bold text-[#8a7667] uppercase">
                    WITNESS PROFILE
                  </div>
                  <p className="text-[#38261e] font-sans leading-relaxed">
                    {activeWitness.personality}
                  </p>
                  <div className="pt-1 text-[10px] font-mono text-[#6d5b52]">
                    {activeWitness.jacketColorName} • {activeWitness.accessoryLabel}
                  </div>
                </div>

                {/* Real Recording Playback + Replay Control */}
                <div className="p-3.5 rounded-2xl bg-[#eef3ea] border border-[#9caf88]/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold text-[#3b5239]">
                    <span className="flex items-center space-x-1.5">
                      <Volume2
                        className={`w-4 h-4 ${
                          isPlayingHere ? 'animate-pulse text-[#8b3a2b]' : ''
                        }`}
                      />
                      <span>RECORDING ({activeWitness.voiceRecording.durationLabel})</span>
                    </span>
                    <span className="text-[10px] text-[#5c6f59]">
                      {isThisWitnessLoaded
                        ? `${formatClock(playbackSnap.currentTimeSec)} / ${formatClock(
                            playbackSnap.durationSec
                          )}`
                        : `0:00 / ${activeWitness.voiceRecording.durationLabel}`}
                    </span>
                  </div>

                  {/* Playback Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-[#d7e3d1] overflow-hidden">
                    <div
                      className="h-full bg-[#3b5239] transition-all duration-100"
                      style={{ width: `${playProgressPct}%` }}
                    />
                  </div>

                  {/* Controls: Play / Pause / Resume / Replay / Stop */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {!isPlayingHere && !isPausedHere ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playInspect();
                          const isReplay = dossierPlayCount > 0 || (isThisWitnessLoaded && playbackSnap.playCount > 0);
                          setDossierPlayCount((c) => c + 1);
                          void witnessAudioPlayer.playWitness(activeWitness, {
                            countAsReplay: isReplay,
                          });
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#3b5239] hover:bg-[#2d402b] text-[#faf6f0] text-[10px] font-mono font-bold flex items-center space-x-1 shadow-xs"
                      >
                        {dossierPlayCount > 0 || (isThisWitnessLoaded && playbackSnap.playCount > 0) ? (
                          <>
                            <RotateCcw className="w-3 h-3" />
                            <span>REPLAY RECORDING</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            <span>PLAY RECORDING</span>
                          </>
                        )}
                      </button>
                    ) : isPlayingHere ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playKeypress();
                            witnessAudioPlayer.pause();
                          }}
                          className="px-3 py-1.5 rounded-full bg-[#c5a059] hover:bg-[#b28d47] text-[#1f1916] text-[10px] font-mono font-bold flex items-center space-x-1"
                        >
                          <Pause className="w-3 h-3" />
                          <span>PAUSE</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playKeypress();
                            witnessAudioPlayer.stop();
                          }}
                          className="px-2.5 py-1.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-white text-[10px] font-mono font-bold flex items-center space-x-1"
                        >
                          <Square className="w-3 h-3" />
                          <span>STOP</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playInspect();
                            witnessAudioPlayer.resume();
                          }}
                          className="px-3 py-1.5 rounded-full bg-[#3b5239] hover:bg-[#2d402b] text-white text-[10px] font-mono font-bold flex items-center space-x-1"
                        >
                          <Play className="w-3 h-3" />
                          <span>RESUME</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playInspect();
                            witnessAudioPlayer.replay();
                          }}
                          className="px-2.5 py-1.5 rounded-full bg-white border border-[#9caf88] text-[#3b5239] text-[10px] font-mono font-bold flex items-center space-x-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>REPLAY</span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="text-[10px] font-mono text-[#5c6f59] truncate">
                    Asset: {activeWitness.voiceRecording.assetPath}
                  </div>
                </div>
              </div>

              {/* Right Column: Full Verbatim Transcript & Evidence Collected */}
              <div className="md:col-span-8 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  {/* Full Dossier Transcript (synchronized highlight during replay) */}
                  <div className="p-5 rounded-2xl bg-[#fffdfa] border-2 border-[#d8c8b4] shadow-sm space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#8b3a2b] font-bold">
                      <span className="flex items-center space-x-1.5">
                        <MessageCircle className="w-4 h-4" />
                        <span>
                          FULL RECORDED TRANSCRIPT ({activeWitness.captionSegments.length} SEGMENTS)
                        </span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#eef3ea] text-[#3b5239] flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>VERIFIED</span>
                      </span>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {activeWitness.captionSegments.map((seg) => {
                        const isActiveLine = seg.id === activeSegmentId;
                        return (
                          <div
                            key={seg.id}
                            className={`px-3 py-2 rounded-xl border-l-2 transition-colors ${
                              isActiveLine
                                ? 'bg-[#fdf0dc] border-[#8b3a2b] text-[#2d2016] font-semibold'
                                : 'bg-[#fbf7f0] border-[#c5a059] text-[#38261e]'
                            }`}
                          >
                            <span className="text-[10px] font-mono font-bold text-[#8b3a2b] mr-2">
                              [{seg.timeLabel}]
                            </span>
                            <span className="font-serif text-sm leading-relaxed italic">
                              "{seg.text}"
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Evidence Summary Note */}
                  <div className="p-4 rounded-2xl bg-[#fae8e6]/65 border border-[#d99b9b]/60 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold text-[#8b3a2b] uppercase flex items-center space-x-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#8b3a2b]" />
                      <span>KEY DETAILS EXTRACTED</span>
                    </div>
                    <p className="font-sans text-xs sm:text-sm text-[#38261e] leading-relaxed">
                      {activeWitness.evidenceSummary}
                    </p>
                  </div>

                  {/* Collected Evidence Clue & Scrapbook Link */}
                  <div className="p-4 rounded-2xl bg-[#f5ede2] border border-[#c5a059] space-y-1.5">
                    <div className="text-[10px] font-mono font-bold text-[#8b3a2b] uppercase flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
                      <span>EVIDENCE RECORDED FOR BOARD</span>
                    </div>
                    <p className="font-sans text-xs sm:text-sm font-medium text-[#38261e]">
                      {activeWitness.evidenceClue}
                    </p>
                    <div className="text-[11px] font-mono text-[#6d5b52] flex items-center space-x-1 pt-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Connection: {activeWitness.scrapbookConnectionTitle}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e8dcce]">
                  <div className="flex items-center space-x-1.5">
                    {WITNESS_NPCS.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          soundFx.playKeypress();
                          witnessAudioPlayer.stop();
                          onSelectWitness(w);
                        }}
                        className={`w-7 h-7 rounded-full text-[11px] font-mono font-bold transition-all ${
                          w.id === activeWitness.id
                            ? 'bg-[#8b3a2b] text-white scale-110 shadow-sm'
                            : interviewedIds.includes(w.id)
                            ? 'bg-[#eef3ea] text-[#3b5239] border border-[#9caf88]'
                            : 'bg-[#f5ede2] text-[#6d5b52] border border-[#d8c8b4]'
                        }`}
                        title={w.displayName}
                      >
                        {w.index}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playKeypress();
                      witnessAudioPlayer.stop();
                      onClose();
                    }}
                    className="px-6 py-2.5 rounded-xl bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold uppercase tracking-wider shadow-sm"
                  >
                    RETURN TO ROOM
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
