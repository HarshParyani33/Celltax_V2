import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  FolderOpen,
  Heart,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { IllustratedInvestigationRoom } from '../components/game/IllustratedInvestigationRoom';
import { IllustratedCarScene } from '../components/game/IllustratedCarScene';
import {
  IllustratedOverlookScene,
  OverlookProposalStep,
} from '../components/game/IllustratedOverlookScene';
import {
  IllustratedDateScene,
  DateStoryStage,
} from '../components/game/IllustratedDateScene';
import { WitnessDialogueModal } from '../components/game/WitnessDialogueModal';
import { ScrapbookOverlay } from '../components/game/ScrapbookOverlay';
import { EvidenceBoardOverlay } from '../components/game/EvidenceBoardOverlay';
import { FinalBirthdayOverlay } from '../components/game/FinalBirthdayOverlay';
import {
  CAR_JOURNEY_DIALOGUE,
  EVIDENCE_CONNECTION_RULES,
  IDENTITY_REVEAL_DIALOGUE,
  PROPOSAL_INTRO_DIALOGUE,
  DATE_SCENE_DIALOGUE,
  SCRAPBOOK_BOOK_PAGES,
} from '../data/witnessGameData';
import {
  ALL_STORYBOOK_PRELOAD_IMAGES,
  STORYBOOK_HERO_SPRITES,
} from '../data/storybookAssets';
import type {
  GameProgressionState,
  InteractiveStationType,
  WitnessData,
} from '../types/game';
import {
  advanceNotYetResponse,
  loadGameState,
  resetGameState,
  saveGameState,
  transitionChapterSafely,
} from '../utils/gameProgression';
import { soundFx } from '../utils/audio';

type RoomOverlay =
  | 'none'
  | 'witness'
  | 'witness_desk'
  | 'scrapbook'
  | 'evidence_board'
  | 'colleague';

const StorybookLoadingVeil: React.FC<{ progress: number; visible: boolean }> = ({
  progress,
  visible,
}) => {
  if (!visible) return null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#faf6f0] text-[#38261e] p-6">
      <div className="w-full max-w-sm space-y-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#8b3a2b] text-[#faf6f0] mx-auto flex items-center justify-center shadow-lg border-2 border-[#d4af37]/60">
          <Sparkles className="w-8 h-8 text-[#d4af37] animate-pulse" />
        </div>
        <h2 className="font-editorial text-2xl font-bold">Opening Storybook Studio...</h2>
        <div className="w-full h-2.5 rounded-full bg-[#e8dcce] overflow-hidden border border-[#d8c8b4]">
          <div
            className="h-full bg-gradient-to-r from-[#8b3a2b] to-[#d4af37] transition-all duration-300"
            style={{ width: `${Math.max(12, Math.round(progress))}%` }}
          />
        </div>
        <p className="text-xs font-mono text-[#8a7667]">
          Preparing illustrated scenes, characters &amp; clues... {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
};

export const AdventureGamePage: React.FC = () => {
  const [gameState, setGameState] = useState<GameProgressionState>(() => loadGameState());
  const [activeOverlay, setActiveOverlay] = useState<RoomOverlay>('none');
  const [selectedWitness, setSelectedWitness] = useState<WitnessData | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [muted, setMuted] = useState(soundFx.getMuted());

  // Asset Preloader State
  const [loadProgress, setLoadProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);

  // Sub-states for dialogue & cutscenes
  const [colleagueAlertStep, setColleagueAlertStep] = useState(0);
  const [carDialogueStep, setCarDialogueStep] = useState(0);
  const [revealDialogueStep, setRevealDialogueStep] = useState(0);

  // Proposal Choreography State
  const [proposalStep, setProposalStep] = useState<OverlookProposalStep>('walking');
  const [proposalLineIdx, setProposalLineIdx] = useState(0);
  const [notYetLine, setNotYetLine] = useState<string | null>(null);

  // Date Scene State (starts with animated outfit transition beat)
  const [dateStage, setDateStage] = useState<DateStoryStage>('outfit_reveal');
  const [dateDialogueIdx, setDateDialogueIdx] = useState(0);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [showFinalLetter, setShowFinalLetter] = useState(false);

  // Preload all storybook illustrations cleanly on mount
  useEffect(() => {
    let cancelled = false;
    const total = ALL_STORYBOOK_PRELOAD_IMAGES.length;
    if (total === 0) {
      setAssetsReady(true);
      return;
    }

    let settled = 0;
    const markSettled = () => {
      if (cancelled) return;
      settled += 1;
      setLoadProgress((settled / total) * 100);
      if (settled >= total) {
        setAssetsReady(true);
      }
    };

    ALL_STORYBOOK_PRELOAD_IMAGES.forEach((src) => {
      const img = new Image();
      img.onload = markSettled;
      img.onerror = markSettled;
      img.src = src;
    });

    // Safety fallback so slow network images never block gameplay
    const fallbackTimer = setTimeout(() => {
      if (!cancelled) {
        setLoadProgress(100);
        setAssetsReady(true);
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
    };
  }, []);

  // Persist gameState automatically
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  const updateGameState = useCallback((next: GameProgressionState) => {
    setGameState(next);
  }, []);

  const handleToggleSound = () => {
    const isNowMuted = soundFx.toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) {
      soundFx.playKeypress();
    }
  };

  // Play warm ambient sunset chord on scenic transitions when unmuted
  useEffect(() => {
    if (gameState.chapter === 'car_cutscene' || gameState.chapter === 'date_scene') {
      soundFx.playSunsetChord();
    }
  }, [gameState.chapter]);

  // Mark Witness Interviewed & Record Clue
  const handleMarkWitnessInterviewed = useCallback((w: WitnessData) => {
    setGameState((prev) => {
      if (prev.interviewedWitnessIds.includes(w.id)) return prev;
      return {
        ...prev,
        interviewedWitnessIds: [...prev.interviewedWitnessIds, w.id],
        collectedClueIds: prev.collectedClueIds.includes(w.associatedBoardCardId)
          ? prev.collectedClueIds
          : [...prev.collectedClueIds, w.associatedBoardCardId],
      };
    });
  }, []);

  // Mark Scrapbook Page & Clue
  const handleInspectScrapbookPage = useCallback((pageId: string, clueId?: string) => {
    setGameState((prev) => {
      const hasPage = prev.inspectedScrapbookPageIds.includes(pageId);
      const hasClue = !clueId || prev.collectedClueIds.includes(clueId);
      if (hasPage && hasClue) return prev;
      return {
        ...prev,
        inspectedScrapbookPageIds: hasPage
          ? prev.inspectedScrapbookPageIds
          : [...prev.inspectedScrapbookPageIds, pageId],
        collectedClueIds:
          clueId && !prev.collectedClueIds.includes(clueId)
            ? [...prev.collectedClueIds, clueId]
            : prev.collectedClueIds,
      };
    });
  }, []);

  const handleSelectStationFromRoom = useCallback(
    (station: InteractiveStationType) => {
      soundFx.playInspect();
      if (station === 'witness_desk') {
        setSelectedWitness(null);
        setActiveOverlay('witness_desk');
      } else if (station === 'scrapbook') {
        setActiveOverlay('scrapbook');
      } else if (station === 'evidence_board') {
        setActiveOverlay('evidence_board');
      } else if (station === 'colleague') {
        if (gameState.puzzleSolved) {
          setColleagueAlertStep(0);
          setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
        } else {
          setActiveOverlay('colleague');
        }
      }
    },
    [gameState.puzzleSolved]
  );

  const handleSelectWitnessFromRoom = useCallback((witness: WitnessData) => {
    soundFx.playInspect();
    setSelectedWitness(witness);
    setActiveOverlay('witness');
  }, []);

  // Triggered when Evidence Board puzzle is solved and player clicks Continue/Talk to Partner
  const handlePuzzleSolvedProceed = () => {
    soundFx.playAccessGranted();
    setActiveOverlay('none');
    setColleagueAlertStep(0);
    setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
  };

  // Start Proposal Sequence cleanly
  const startProposalSequence = useCallback(() => {
    soundFx.playSunsetChord();
    setProposalStep('walking');
    setProposalLineIdx(0);
    setNotYetLine(null);
    setGameState((prev) => transitionChapterSafely(prev, 'proposal'));
  }, []);

  // Proposal Choice Handlers
  const handleProposalAccept = () => {
    soundFx.playCelebration();
    setProposalStep('accepted');
    setGameState((prev) => ({
      ...prev,
      proposalOutcome: 'accepted',
    }));
  };

  const handleProposalNotYet = () => {
    soundFx.playGentleError();
    const result = advanceNotYetResponse(gameState);
    setNotYetLine(result.line);
    setProposalStep('not_yet');
    setGameState(result.nextState);
  };

  const handleProposalTryAgain = () => {
    soundFx.playKeypress();
    setNotYetLine(null);
    setProposalLineIdx(0);
    setProposalStep('walking');
  };

  const handleProposalDecline = () => {
    soundFx.playSunsetChord();
    setProposalStep('declined');
    setGameState((prev) => ({
      ...prev,
      proposalOutcome: 'declined',
      chapter: 'proposal_declined_ending',
    }));
  };

  // Enter Date Scene after YES (starts with celebratory outfit change beat)
  const handleEnterDateScene = () => {
    soundFx.playCelebration();
    setDateStage('outfit_reveal');
    setDateDialogueIdx(0);
    setShowFinalLetter(false);
    setGameState((prev) => transitionChapterSafely(prev, 'date_scene'));
  };

  // Date Camera Snap
  const handleTakeDatePhoto = () => {
    soundFx.playCameraShutter();
    setDateStage('photo');
    setDateDialogueIdx(2);
    setCameraFlash(true);
    setGameState((prev) => ({ ...prev, datePhotoTaken: true }));
    setTimeout(() => setCameraFlash(false), 320);
  };

  // Reset entire adventure
  const handleRestartAdventure = () => {
    soundFx.playKeypress();
    const clean = resetGameState();
    setGameState(clean);
    setActiveOverlay('none');
    setSelectedWitness(null);
    setIsPaused(false);
    setShowFinalLetter(false);
    setProposalStep('walking');
    setNotYetLine(null);
    setDateStage('outfit_reveal');
    setDateDialogueIdx(0);
  };

  // Global Pause shortcut ('KeyP')
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isControlLocked =
    isPaused || activeOverlay !== 'none' || gameState.chapter !== 'investigation';

  const isInRoomChapter =
    gameState.chapter === 'intro' ||
    gameState.chapter === 'investigation' ||
    gameState.chapter === 'colleague_alert';

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#faf6f0] select-none font-sans">
      {/* =========================================================
          2.5D ILLUSTRATED STORYBOOK CHAPTER STAGES
      ========================================================= */}
      <div className="w-full h-full relative">
        {isInRoomChapter && (
          <IllustratedInvestigationRoom
            gameState={gameState}
            isControlLocked={isControlLocked}
            isColleagueTalking={
              activeOverlay === 'colleague' || gameState.chapter === 'colleague_alert'
            }
            onSelectStation={handleSelectStationFromRoom}
            onSelectWitness={handleSelectWitnessFromRoom}
          />
        )}

        {gameState.chapter === 'car_cutscene' && (
          <IllustratedCarScene dialogueStep={carDialogueStep} />
        )}

        {(gameState.chapter === 'identity_reveal' ||
          gameState.chapter === 'overlook_explore' ||
          gameState.chapter === 'proposal' ||
          gameState.chapter === 'proposal_declined_ending') && (
          <IllustratedOverlookScene
            mode={gameState.chapter}
            revealDialogueStep={revealDialogueStep}
            proposalStep={proposalStep}
            onWalkArrived={() => setProposalStep('kneeling')}
            onStartProposalFromExplore={startProposalSequence}
          />
        )}

        {gameState.chapter === 'date_scene' && (
          <IllustratedDateScene dateStage={dateStage} />
        )}
      </div>

      {/* Initial Storybook Asset Preloading Veil */}
      <StorybookLoadingVeil progress={loadProgress} visible={!assetsReady} />

      {/* Camera Flash Effect for Date Scene Photograph */}
      {cameraFlash && (
        <div className="absolute inset-0 z-50 bg-white/90 pointer-events-none transition-opacity" />
      )}

      {/* =========================================================
          TOP HUD BAR (Progression Tracker, Pause & Audio)
      ========================================================= */}
      <header className="absolute top-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:px-6 bg-gradient-to-b from-[#faf6f0]/95 via-[#faf6f0]/75 to-transparent pointer-events-auto">
        <div className="flex items-center space-x-2">
          <Link
            to="/archive"
            onClick={() => soundFx.playKeypress()}
            className="flex items-center space-x-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] text-xs font-mono font-bold shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">EXIT TO ARCHIVE</span>
          </Link>

          {/* Compact Investigation Progress Pills (Visible Desktop & Tablet) */}
          {isInRoomChapter && (
            <div className="hidden md:flex items-center space-x-2 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => {
                  setSelectedWitness(null);
                  setActiveOverlay('witness_desk');
                }}
                className="px-3 py-1 rounded-full bg-[#fdfbf7]/95 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] flex items-center space-x-1.5 shadow-sm"
              >
                <Users className="w-3.5 h-3.5 text-[#8b3a2b]" />
                <span>Witnesses: {gameState.interviewedWitnessIds.length}/8</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOverlay('scrapbook')}
                className="px-3 py-1 rounded-full bg-[#fdfbf7]/95 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] flex items-center space-x-1.5 shadow-sm"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#c5a059]" />
                <span>
                  Scrapbook: {gameState.inspectedScrapbookPageIds.length}/
                  {SCRAPBOOK_BOOK_PAGES.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOverlay('evidence_board')}
                className={`px-3 py-1 rounded-full border flex items-center space-x-1.5 shadow-sm ${
                  gameState.puzzleSolved
                    ? 'bg-[#eef3ea] border-[#4f772d] text-[#3b5239] font-bold'
                    : 'bg-[#fdfbf7]/95 border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5 text-[#c23b3b]" />
                <span>
                  Board: {gameState.completedConnectionIds.length}/
                  {EVIDENCE_CONNECTION_RULES.length}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {/* Mobile Compact Quick Jumps (avoid overlapping bottom friends strip on narrow screens) */}
          {gameState.chapter === 'investigation' && activeOverlay === 'none' && (
            <div className="flex md:hidden items-center space-x-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedWitness(null);
                  setActiveOverlay('witness_desk');
                }}
                aria-label="Open Witness Desk"
                className="p-2 rounded-full bg-[#fdfbf7] border border-[#c5a059] text-[#8b3a2b] shadow-sm"
              >
                <FolderOpen className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveOverlay('scrapbook')}
                aria-label="Open Scrapbook"
                className="p-2 rounded-full bg-[#fdfbf7] border border-[#c5a059] text-[#c5a059] shadow-sm"
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveOverlay('evidence_board')}
                aria-label="Open Evidence Board"
                className="p-2 rounded-full bg-[#fdfbf7] border border-[#c5a059] text-[#c23b3b] shadow-sm"
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              setIsPaused(!isPaused);
            }}
            className="px-3 py-1.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] text-xs font-mono font-bold flex items-center space-x-1.5 shadow-sm"
            aria-label="Pause or resume game"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isPaused ? 'RESUME' : 'PAUSE'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={muted ? 'Enable sound effects' : 'Mute sound effects'}
            className="p-2 rounded-full border border-[#d8c8b4] hover:border-[#8b3a2b] bg-[#fdfbf7] text-[#6d5b52] hover:text-[#8b3a2b] transition-colors shadow-sm"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#8b3a2b]" />}
          </button>
        </div>
      </header>

      {/* =========================================================
          CHAPTER: INTRO BRIEFING OVERLAY
      ========================================================= */}
      {gameState.chapter === 'intro' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#2d2016]/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg w-full p-6 sm:p-8 rounded-3xl bg-[#fdfbf7] texture-paper border-2 border-[#c5a059] shadow-2xl space-y-5 text-center"
          >
            <div className="flex items-center justify-center gap-3">
              <img
                src={STORYBOOK_HERO_SPRITES.girl.detectiveHappy}
                alt="Lead Investigator"
                className="h-24 w-auto object-contain drop-shadow"
              />
              <div className="w-14 h-14 rounded-2xl bg-[#8b3a2b] text-[#faf6f0] flex items-center justify-center shadow-md border border-[#d4af37]/60">
                <Compass className="w-7 h-7 text-[#d4af37]" />
              </div>
              <img
                src={STORYBOOK_HERO_SPRITES.boy.detective}
                alt="Partner Colleague"
                className="h-24 w-auto object-contain drop-shadow"
              />
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold text-[#8b3a2b] uppercase tracking-widest">
                OPERATION: FIND HER // CASE BRIEFING
              </div>
              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#38261e]">
                "Detective, Someone Has Gone Missing."
              </h1>
              <p className="font-serif italic text-sm sm:text-base text-[#5c3d2e] leading-relaxed">
                "We have eight friends waiting around our studio with statements, a curious
                scrapbook on the reading table, and our corkboard ready to connect the clues.
                Shall we solve this mystery together?"
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#f5ede2] border border-[#e4d8c8] text-left text-xs font-mono text-[#6d5b52] space-y-1">
              <div>
                <strong className="text-[#38261e]">• Area A (Left):</strong> Witness Desk &amp; 8 Friend NPCs
              </div>
              <div>
                <strong className="text-[#38261e]">• Area B (Right):</strong> Physical Scrapbook Table
              </div>
              <div>
                <strong className="text-[#38261e]">• Area C (Center Wall):</strong> Interactive Evidence Board
              </div>
              <div>
                <strong className="text-[#38261e]">• Controls:</strong> WASD Move • Click Floor Walk • [E] Interact
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundFx.playAccessGranted();
                setGameState((prev) => ({ ...prev, chapter: 'investigation' }));
              }}
              className="w-full py-3.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg transition-all"
            >
              BEGIN INVESTIGATION &rarr;
            </button>
          </motion.div>
        </div>
      )}

      {/* =========================================================
          BOTTOM ROOM CONTROLS LEGEND (Desktop Wide Only)
      ========================================================= */}
      {(gameState.chapter === 'investigation' || gameState.chapter === 'overlook_explore') &&
        activeOverlay === 'none' && (
          <footer className="absolute bottom-3 left-4 z-20 pointer-events-none hidden xl:block">
            <div className="px-3.5 py-2.5 rounded-2xl bg-[#fdfbf7]/95 backdrop-blur-md border border-[#d8c8b4] shadow-md font-mono text-[10px] text-[#38261e] space-y-0.5">
              <div className="text-[#8b3a2b] font-bold">CONTROLS</div>
              <div className="text-[#6d5b52]">
                <strong className="text-[#38261e]">WASD / Arrows:</strong> Walk •{' '}
                <strong className="text-[#38261e]">Click:</strong> Walk / Inspect
              </div>
              <div className="text-[#6d5b52]">
                <strong className="text-[#38261e]">Shift:</strong> Sprint •{' '}
                <strong className="text-[#38261e]">E:</strong> Interact •{' '}
                <strong className="text-[#38261e]">P:</strong> Pause
              </div>
            </div>
          </footer>
        )}

      {/* Quick Station Jump Buttons on Bottom-Right for Desktop/Tablet */}
      {gameState.chapter === 'investigation' && activeOverlay === 'none' && (
        <div className="hidden md:flex absolute bottom-3 right-4 z-20 flex-wrap gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              setSelectedWitness(null);
              setActiveOverlay('witness_desk');
            }}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-[11px] font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#8b3a2b]" />
            <span>DESK</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveOverlay('scrapbook')}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-[11px] font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#c5a059]" />
            <span>SCRAPBOOK</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveOverlay('evidence_board')}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-[11px] font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <Link2 className="w-3.5 h-3.5 text-[#c23b3b]" />
            <span>BOARD</span>
          </button>
        </div>
      )}

      {/* =========================================================
          ROOM MODALS (Witness, Desk Folders, Scrapbook, Evidence Board, Colleague Hint)
      ========================================================= */}
      <AnimatePresence>
        {(activeOverlay === 'witness' || activeOverlay === 'witness_desk') && (
          <WitnessDialogueModal
            mode={activeOverlay === 'witness_desk' ? 'desk' : 'witness'}
            activeWitness={selectedWitness}
            interviewedIds={gameState.interviewedWitnessIds}
            onSelectWitness={(w) => setSelectedWitness(w)}
            onMarkInterviewed={handleMarkWitnessInterviewed}
            onClose={() => {
              setActiveOverlay('none');
              setSelectedWitness(null);
            }}
          />
        )}

        {activeOverlay === 'scrapbook' && (
          <ScrapbookOverlay
            inspectedPageIds={gameState.inspectedScrapbookPageIds}
            onInspectPage={handleInspectScrapbookPage}
            onClose={() => setActiveOverlay('none')}
          />
        )}

        {activeOverlay === 'evidence_board' && (
          <EvidenceBoardOverlay
            gameState={gameState}
            onUpdateGameState={updateGameState}
            onSolvedProceed={handlePuzzleSolvedProceed}
            onClose={() => setActiveOverlay('none')}
          />
        )}
      </AnimatePresence>

      {/* Casual Colleague Hint Modal (before puzzle solved) */}
      {activeOverlay === 'colleague' && gameState.chapter === 'investigation' && (
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[540px] z-40">
          <div className="p-6 rounded-3xl bg-[#fdfbf7] border-2 border-[#3f5b76] shadow-2xl space-y-4">
            <div className="flex items-center justify-between text-xs font-mono font-bold text-[#3f5b76]">
              <span>PARTNER (COLLEAGUE)</span>
              <span>{gameState.completedConnectionIds.length}/5 BOARD LINKS</span>
            </div>
            <p className="font-serif italic text-lg text-[#38261e]">
              {gameState.puzzleSolved
                ? '"Every connection on that corkboard fits together now!"'
                : '"Check with the eight witnesses around the room and flip through the Scrapbook on Area B—then connect the matching clues on the wall Evidence Board!"'}
            </p>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveOverlay('none')}
                className="px-5 py-2 rounded-full bg-[#3f5b76] text-white font-mono text-xs font-bold"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PART 4 TRIGGER: COLLEAGUE DISCOVERY DIALOGUE ("Wait... hold on.")
      ========================================================= */}
      {gameState.chapter === 'colleague_alert' && (
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[580px] z-40">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 sm:p-7 rounded-3xl bg-[#fdfbf7] border-2 border-[#d4af37] shadow-2xl space-y-4"
          >
            <div className="text-xs font-mono font-bold text-[#8b3a2b] uppercase">
              PARTNER (COLLEAGUE) // BREAKTHROUGH
            </div>
            <p className="font-serif text-xl sm:text-2xl text-[#38261e] italic leading-relaxed">
              {colleagueAlertStep === 0
                ? '"Wait... hold on. I think I know where she is."'
                : '"Come on. We need to go."'}
            </p>
            <div className="flex justify-end">
              {colleagueAlertStep === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playKeypress();
                    setColleagueAlertStep(1);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                >
                  <span>NEXT</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playAccessGranted();
                    setCarDialogueStep(0);
                    setGameState((prev) => transitionChapterSafely(prev, 'car_cutscene'));
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2 shadow-md"
                >
                  <span>HEAD TO THE CAR</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* =========================================================
          PART 5: CAR JOURNEY CUTSCENE SUBTITLES
      ========================================================= */}
      {gameState.chapter === 'car_cutscene' && (
        <div className="fixed inset-x-4 bottom-6 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <motion.div
            key={carDialogueStep}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 sm:p-6 rounded-3xl bg-[#2d2016]/90 backdrop-blur-md border border-[#d4af37]/60 text-[#faf6f0] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[#f5cf6e]">
              <span>
                SCENIC COASTAL DRIVE //{' '}
                {CAR_JOURNEY_DIALOGUE[carDialogueStep]?.speaker.toUpperCase()}
              </span>
              <span>
                LINE {carDialogueStep + 1} / {CAR_JOURNEY_DIALOGUE.length}
              </span>
            </div>
            <p className="font-serif italic text-lg sm:text-xl leading-relaxed">
              "{CAR_JOURNEY_DIALOGUE[carDialogueStep]?.line}"
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundFx.playKeypress();
                  if (carDialogueStep < CAR_JOURNEY_DIALOGUE.length - 1) {
                    setCarDialogueStep((s) => s + 1);
                  } else {
                    setRevealDialogueStep(0);
                    setGameState((prev) =>
                      transitionChapterSafely(prev, 'identity_reveal')
                    );
                  }
                }}
                className="px-6 py-2 rounded-full bg-[#d4af37] hover:bg-[#e5c24f] text-[#2d2016] font-mono text-xs font-bold flex items-center space-x-2"
              >
                <span>
                  {carDialogueStep < CAR_JOURNEY_DIALOGUE.length - 1
                    ? 'CONTINUE DRIVE'
                    : 'ARRIVE AT SCENIC OVERLOOK'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* =========================================================
          PART 6: IDENTITY REVEAL DIALOGUE & BRIEF EXPLORATION BANNER
      ========================================================= */}
      {gameState.chapter === 'identity_reveal' && (
        <div className="fixed inset-x-4 bottom-6 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <motion.div
            key={revealDialogueStep}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 sm:p-7 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] text-[#38261e] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#8b3a2b]">
              <span className="flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
                <span>THE IDENTITY REVEAL // SCENIC OVERLOOK</span>
              </span>
              <span>
                {revealDialogueStep + 1} / {IDENTITY_REVEAL_DIALOGUE.length}
              </span>
            </div>
            <p className="font-serif italic text-lg sm:text-xl leading-relaxed">
              "{IDENTITY_REVEAL_DIALOGUE[revealDialogueStep]?.line}"
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundFx.playInspect();
                  if (revealDialogueStep < IDENTITY_REVEAL_DIALOGUE.length - 1) {
                    setRevealDialogueStep((s) => s + 1);
                  } else {
                    setGameState((prev) =>
                      transitionChapterSafely(prev, 'overlook_explore')
                    );
                  }
                }}
                className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
              >
                <span>
                  {revealDialogueStep < IDENTITY_REVEAL_DIALOGUE.length - 1
                    ? 'NEXT'
                    : 'EXPLORE THE OVERLOOK'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {gameState.chapter === 'overlook_explore' && (
        <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-20 max-w-[92vw] px-4 sm:px-5 py-2.5 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] shadow-lg flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs font-serif italic text-[#38261e] text-center">
            Enjoy the sunset view—walk up to your Partner whenever you&apos;re ready!
          </span>
          <button
            type="button"
            onClick={startProposalSequence}
            className="px-4 py-1.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] text-xs font-mono font-bold shrink-0"
          >
            APPROACH PARTNER ♥
          </button>
        </div>
      )}

      {/* =========================================================
          PART 7: THE PROPOSAL SCENE & ALL THREE RESPONSES
      ========================================================= */}
      {gameState.chapter === 'proposal' && (
        <div className="fixed inset-x-4 bottom-6 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <div className="p-5 sm:p-7 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] shadow-2xl space-y-5">
            {proposalStep === 'walking' && (
              <div className="text-center space-y-2 py-2">
                <div className="text-xs font-mono font-bold text-[#8b3a2b] uppercase">
                  ONE MORE THING...
                </div>
                <p className="font-serif italic text-lg text-[#38261e]">
                  He walks slowly toward you, holding a fresh bouquet of wildflowers...
                </p>
              </div>
            )}

            {proposalStep === 'kneeling' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#8b3a2b]">
                  <span className="flex items-center space-x-1.5">
                    <Heart className="w-4 h-4 fill-[#c25e5e] text-[#c25e5e]" />
                    <span>PARTNER (ON ONE KNEE)</span>
                  </span>
                  <span>
                    {proposalLineIdx + 1} / {PROPOSAL_INTRO_DIALOGUE.length}
                  </span>
                </div>

                <p className="font-serif italic text-xl sm:text-2xl text-[#38261e] leading-relaxed">
                  "{PROPOSAL_INTRO_DIALOGUE[proposalLineIdx]}"
                </p>

                {proposalLineIdx < PROPOSAL_INTRO_DIALOGUE.length - 1 ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playKeypress();
                        setProposalLineIdx((i) => i + 1);
                      }}
                      className="px-6 py-2.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                    >
                      <span>LISTEN</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleProposalAccept}
                      className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#d98a8c] to-[#8b3a2b] hover:brightness-110 text-white font-mono text-sm font-bold shadow-lg transition-all"
                    >
                      YES!
                    </button>
                    <button
                      type="button"
                      onClick={handleProposalNotYet}
                      className="py-3 px-4 rounded-2xl bg-[#f5ede2] hover:bg-[#ebdccb] border-2 border-[#c5a059] text-[#38261e] font-mono text-sm font-bold transition-all"
                    >
                      NOT YET...
                    </button>
                    <button
                      type="button"
                      onClick={handleProposalDecline}
                      className="py-3 px-4 rounded-2xl bg-[#fdfbf7] hover:bg-[#f0e6dc] border border-[#d8c8b4] text-[#6d5b52] font-mono text-sm font-bold transition-all"
                    >
                      NO.
                    </button>
                  </div>
                )}
              </div>
            )}

            {proposalStep === 'not_yet' && (
              <div className="space-y-4">
                <div className="text-[11px] font-mono font-bold text-[#8b3a2b] uppercase">
                  ATTEMPT #{gameState.notYetCount} // PERSISTENCE LEVEL: MAX
                </div>
                <p className="font-serif italic text-xl text-[#38261e] leading-relaxed">
                  "{notYetLine}"
                </p>
                <div className="flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleProposalDecline}
                    className="px-4 py-2 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] text-[#6d5b52] font-mono text-xs font-bold"
                  >
                    NO, THANK YOU.
                  </button>
                  <button
                    type="button"
                    onClick={handleProposalTryAgain}
                    className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2 shadow-md"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>LET HIM ASK AGAIN</span>
                  </button>
                </div>
              </div>
            )}

            {proposalStep === 'accepted' && (
              <div className="space-y-4 text-center">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#fae8e6] text-[#8b3a2b] text-xs font-mono font-bold">
                  <Sparkles className="w-4 h-4 text-[#d4af37]" />
                  <span>SHE SAID YES!</span>
                </div>
                <p className="font-serif italic text-xl text-[#38261e]">
                  "Best birthday present I could ever ask for. Come on—let's get dressed up and go celebrate on our date!"
                </p>
                <button
                  type="button"
                  onClick={handleEnterDateScene}
                  className="px-8 py-3 rounded-full bg-gradient-to-r from-[#d98a8c] to-[#8b3a2b] text-white font-mono text-xs sm:text-sm font-bold uppercase tracking-wider shadow-lg inline-flex items-center space-x-2"
                >
                  <span>GO ON OUR DATE</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Kind, respectful NO response ending */}
      {gameState.chapter === 'proposal_declined_ending' && !showFinalLetter && (
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[600px] z-30">
          <div className="p-6 sm:p-7 rounded-3xl bg-[#fdfbf7] border-2 border-[#c5a059] shadow-2xl space-y-4">
            <div className="text-xs font-mono font-bold text-[#8b3a2b]">
              PARTNER // WITH WARMTH &amp; RESPECT
            </div>
            <p className="font-serif italic text-lg sm:text-xl text-[#38261e] leading-relaxed">
              "Thank you for being honest with me, Detective. No pressure at all—I'm just really
              grateful we shared this adventure, and today is still completely about celebrating you.
              Happy Birthday."
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundFx.playInspect();
                  setShowFinalLetter(true);
                }}
                className="px-6 py-2.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
              >
                <span>OPEN BIRTHDAY LETTER</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PART 8: THE DATE SCENE HUD & MOMENTS (WITH OUTFIT TRANSITION)
      ========================================================= */}
      {gameState.chapter === 'date_scene' && !showFinalLetter && (
        <div className="fixed inset-x-4 bottom-5 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[660px] z-30">
          <div className="p-5 sm:p-6 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold text-[#8b3a2b]">
              <span className="flex items-center space-x-1.5">
                <Heart className="w-4 h-4 fill-[#c25e5e] text-[#c25e5e]" />
                <span>OUR FIRST DATE // SUNSET MEADOW</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['outfit_reveal', 'walking', 'picnic', 'photo'] as DateStoryStage[]).map(
                  (stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => {
                        soundFx.playKeypress();
                        if (stage === 'photo') {
                          handleTakeDatePhoto();
                        } else {
                          setDateStage(stage);
                          setDateDialogueIdx(stage === 'picnic' ? 1 : 0);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] uppercase transition-colors ${
                        dateStage === stage
                          ? 'bg-[#8b3a2b] text-white'
                          : 'bg-[#f5ede2] text-[#6d5b52] hover:text-[#38261e]'
                      }`}
                    >
                      {stage === 'outfit_reveal'
                        ? 'OUTFITS'
                        : stage === 'walking'
                          ? 'WALK'
                          : stage === 'picnic'
                            ? 'PICNIC'
                            : 'PHOTO'}
                    </button>
                  )
                )}
              </div>
            </div>

            <p className="font-serif italic text-lg sm:text-xl text-[#38261e]">
              {dateStage === 'outfit_reveal'
                ? `"Look at us—trading our detective coats for a pink prom dress and formal suit for our very first real date!"`
                : `"${DATE_SCENE_DIALOGUE[dateDialogueIdx]?.line}"`}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {dateStage === 'outfit_reveal' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playKeypress();
                    setDateStage('walking');
                    setDateDialogueIdx(0);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                >
                  <span>WALK TO SUNSET MEADOW</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : dateStage === 'walking' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playKeypress();
                    setDateStage('picnic');
                    setDateDialogueIdx(1);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                >
                  <span>SIT TOGETHER ON BLANKET</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : dateStage === 'picnic' ? (
                <button
                  type="button"
                  onClick={handleTakeDatePhoto}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                >
                  <Camera className="w-4 h-4" />
                  <span>TAKE FIRST DATE PHOTO</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3 w-full justify-between">
                  <button
                    type="button"
                    onClick={handleTakeDatePhoto}
                    className="px-4 py-2 rounded-full bg-[#f5ede2] border border-[#c5a059] text-[#38261e] font-mono text-xs font-bold flex items-center space-x-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>SNAP ANOTHER PHOTO</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playCelebration();
                      setShowFinalLetter(true);
                    }}
                    className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#d98a8c] to-[#8b3a2b] text-white font-mono text-xs font-bold flex items-center space-x-2 shadow-lg"
                  >
                    <Sparkles className="w-4 h-4 text-[#ffe082]" />
                    <span>OPEN FINAL BIRTHDAY LETTER &amp; GALLERY</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Final Birthday Letter & Gallery Modal */}
      {showFinalLetter && (
        <FinalBirthdayOverlay
          acceptedProposal={gameState.proposalOutcome === 'accepted'}
          datePhotoTaken={gameState.datePhotoTaken}
          onClose={() => setShowFinalLetter(false)}
          onReplay={handleRestartAdventure}
        />
      )}

      {/* =========================================================
          PAUSE / RESUME OVERLAY MODAL
      ========================================================= */}
      {isPaused && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2d2016]/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#fdfbf7] border-2 border-[#c5a059] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[#e4d8c8] pb-3">
              <h2 className="font-editorial text-2xl font-bold text-[#38261e]">
                Investigation Paused
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#fae8e6] text-[#8b3a2b] text-[10px] font-mono font-bold uppercase">
                {gameState.chapter.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-[#f5ede2] border border-[#e4d8c8] space-y-2 text-xs font-mono text-[#38261e]">
              <div className="flex justify-between">
                <span>Witnesses Interviewed:</span>
                <span className="font-bold">{gameState.interviewedWitnessIds.length} / 8</span>
              </div>
              <div className="flex justify-between">
                <span>Scrapbook Pages Read:</span>
                <span className="font-bold">
                  {gameState.inspectedScrapbookPageIds.length} / {SCRAPBOOK_BOOK_PAGES.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Evidence Links Solved:</span>
                <span className="font-bold">
                  {gameState.completedConnectionIds.length} / {EVIDENCE_CONNECTION_RULES.length}{' '}
                  {gameState.puzzleSolved && <CheckCircle2 className="w-3.5 h-3.5 text-[#4f772d] inline" />}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="w-full py-3 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold uppercase tracking-wider"
              >
                RESUME ADVENTURE
              </button>

              <button
                type="button"
                onClick={handleToggleSound}
                className="w-full py-2.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] text-[#38261e] font-mono text-xs font-bold"
              >
                SOUND: {muted ? 'MUTED (CLICK TO UNMUTE)' : 'ACTIVE (CLICK TO MUTE)'}
              </button>

              <button
                type="button"
                onClick={handleRestartAdventure}
                className="w-full py-2.5 rounded-full bg-[#fae8e6] hover:bg-[#f2d0cc] border border-[#d99b9b] text-[#8b3a2b] font-mono text-xs font-bold"
              >
                RESTART FROM BEGINNING
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
