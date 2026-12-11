import React, { useState, useEffect, Suspense, useCallback, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  FolderOpen,
  Gamepad2,
  Heart,
  Link2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { AudioSettingsControl } from '../components/game/AudioSettingsControl';
import { InvestigationRoomEnvironment } from '../components/game/InvestigationRoomEnvironment';
import { CompanionController } from '../components/game/CompanionController';
import { HallwayScene, HALLWAY_OBSTACLES } from '../components/game/HallwayScene';
import { HallwayDirector, HallwayStage, RoomEntryDirector } from '../components/game/HallwayDirector';
import { CinematicSubtitles } from '../components/game/CinematicSubtitles';
import { PlayerController, CameraOverride, ScriptedPlayerMotion } from '../components/game/PlayerController';
import { WitnessNPC } from '../components/game/WitnessNPC';
import { WitnessDialogueModal } from '../components/game/WitnessDialogueModal';
import { MysteryRecordingModal } from '../components/game/MysteryRecordingModal';
import { ScrapbookOverlay } from '../components/game/ScrapbookOverlay';
import { EvidenceBoardOverlay } from '../components/game/EvidenceBoardOverlay';
import { CarJourneyScene } from '../components/game/CarJourneyScene';
import {
  OverlookRevealAndProposalScene,
  ProposalStep,
} from '../components/game/OverlookRevealAndProposalScene';
import { DateScene, DateStage } from '../components/game/DateScene';
import { ClubCelebrationScene } from '../components/game/ClubCelebrationScene';
import { FinalBirthdayOverlay } from '../components/game/FinalBirthdayOverlay';
import {
  COLLEAGUE_POSITION,
  HALLWAY_BOUNDS,
  HALLWAY_DOOR_TARGET,
  INVESTIGATION_ROOM_BOUNDS,
  INVESTIGATION_ROOM_OBSTACLES,
  SCRAPBOOK_BOOK_PAGES,
  STATION_COORDS,
  WITNESS_NPCS,
} from '../data/witnessGameData';
import { DETECTIVE_CROSSWORD } from '../data/crosswordData';
import {
  CAR_JOURNEY_CUES,
  CLUB_NO_CAPTION_CUE,
  CLUB_YES_CAPTION_CUE,
  COLLEAGUE_ALERT_CUES,
  DINNER_ARRIVE_CUE,
  DINNER_MOMO_COMMENT_CUE,
  DINNER_PHOTO_CUE,
  HALLWAY_FINAL_CUE_START_SEC,
  HALLWAY_NARRATION_CUES,
  IDENTITY_REVEAL_CUES,
  PROPOSAL_ACCEPTED_CUE,
  PROPOSAL_DECLINED_CUE,
  resolveActiveNarrationCue,
} from '../data/hallwayNarration';
import type {
  AnimationState,
  GameProgressionState,
  InteractiveStationType,
  NearbyTarget,
  VoiceCaptionCue,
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
import { bgmManager, resolveMusicScene } from '../utils/musicManager';
import { hallwayVoicePlayer } from '../utils/hallwayVoicePlayer';
import { witnessAudioPlayer } from '../utils/witnessAudioPlayer';

type RoomOverlay =
  | 'none'
  | 'witness'
  | 'witness_desk'
  | 'scrapbook'
  | 'evidence_board'
  | 'colleague'
  | 'mystery_recording';

const LoadingVeil: React.FC = () => {
  const { active, progress } = useProgress();
  if (!active && progress >= 100) return null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#faf6f0] text-[#38261e] p-6">
      <div className="w-full max-w-sm space-y-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#8b3a2b] text-[#faf6f0] mx-auto flex items-center justify-center shadow-lg">
          <Gamepad2 className="w-7 h-7 text-[#d4af37] animate-pulse" />
        </div>
        <h2 className="font-editorial text-2xl font-bold">Loading 3D Case Studio...</h2>
        <div className="w-full h-2.5 rounded-full bg-[#e8dcce] overflow-hidden border border-[#d8c8b4]">
          <div
            className="h-full bg-gradient-to-r from-[#8b3a2b] to-[#d4af37] transition-all duration-300"
            style={{ width: `${Math.max(10, Math.round(progress))}%` }}
          />
        </div>
        <p className="text-xs font-mono text-[#8a7667]">
          Preparing character rigs, props, and evidence... {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
};

export const AdventureGamePage: React.FC = () => {
  const [gameState, setGameState] = useState<GameProgressionState>(() => loadGameState());
  const [activeOverlay, setActiveOverlay] = useState<RoomOverlay>('none');
  const [selectedWitness, setSelectedWitness] = useState<WitnessData | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<NearbyTarget | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const hallwayCameraBounds = useMemo(
    () => ({
      minX: HALLWAY_BOUNDS.minX,
      maxX: HALLWAY_BOUNDS.maxX,
      minZ: HALLWAY_BOUNDS.minZ,
      maxZ: 12.6,
    }),
    []
  );

  // Live 60fps shared position/camera/script refs (zero React re-renders per frame)
  const playerPosRef = useRef(new THREE.Vector3(-0.5, 0, 5.4));
  const playerRotRef = useRef(Math.PI);
  const companionPosRef = useRef(new THREE.Vector3(...COLLEAGUE_POSITION));
  const hallwayCamOverrideRef = useRef<CameraOverride | null>(null);
  const hallwayScriptedMoveRef = useRef<ScriptedPlayerMotion | null>(null);
  const roomScriptedMoveRef = useRef<ScriptedPlayerMotion | null>(null);

  // Cinematic Opening Hallway & Door Transition State
  const [hallwayStage, setHallwayStage] = useState<HallwayStage>('establishing');
  const [hallwayRunId, setHallwayRunId] = useState(0);
  const [hallwayNearDoor, setHallwayNearDoor] = useState(false);
  const [doorReadyToOpen, setDoorReadyToOpen] = useState(false);
  const [thresholdVeilAlpha, setThresholdVeilAlpha] = useState(0);
  const [roomEntryActive, setRoomEntryActive] = useState(false);

  const narrationElapsedRef = useRef(0);
  const doorWaitStartRef = useRef<number | null>(null);
  const doorTriggeredRef = useRef(false);
  const enteredViaDoorRef = useRef(false);

  // Sub-states for cinematic captions, cutscenes, proposal & endings
  const [activeHallwayCue, setActiveHallwayCue] = useState<VoiceCaptionCue | null>(null);
  const [storyCaptionCue, setStoryCaptionCue] = useState<VoiceCaptionCue | null>(null);
  const [carAngleIndex, setCarAngleIndex] = useState(0);
  const [liveWitnessPaused, setLiveWitnessPaused] = useState(false);
  const [returnToCrosswordAfterScrapbook, setReturnToCrosswordAfterScrapbook] = useState(false);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const activeOverlayRef = useRef(activeOverlay);
  activeOverlayRef.current = activeOverlay;

  // Proposal Choreography State
  const [proposalStep, setProposalStep] = useState<ProposalStep>('walking');
  const [useAltBouquet, setUseAltBouquet] = useState(false);

  // Date Scene State
  const [dateStage, setDateStage] = useState<DateStage>('walking');
  const [momoTasted, setMomoTasted] = useState(false);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [showFinalLetter, setShowFinalLetter] = useState(false);
  const [clubDanceMove, setClubDanceMove] = useState<AnimationState>('dance_bounce');

  // Persist gameState automatically
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  const updateGameState = useCallback((next: GameProgressionState) => {
    setGameState(next);
  }, []);

  // Resolve active background soundtrack scene cleanly without modifying BGM catalog/manager
  const currentMusicScene =
    gameState.chapter === 'hallway'
      ? 'briefing'
      : gameState.chapter === 'club_celebration'
        ? showFinalLetter
          ? 'birthday_letter'
          : 'club_disco'
        : resolveMusicScene({
          chapter: gameState.chapter,
          activeOverlay,
          showFinalLetter,
          isPaused,
        });

  useEffect(() => {
    bgmManager.setScene(currentMusicScene);
  }, [currentMusicScene]);

  // Clean up background music, hallway narration & witness recordings cleanly on unmount
  useEffect(() => {
    hallwayVoicePlayer.loadManifest();
    witnessAudioPlayer.loadManifest();
    return () => {
      hallwayVoicePlayer.dispose();
      witnessAudioPlayer.dispose();
      bgmManager.stopAll();
    };
  }, []);

  // Frame-rate independent wall-clock timer for Mystery Man hallway narration & subtitles
  useEffect(() => {
    if (gameState.chapter !== 'hallway') {
      hallwayVoicePlayer.stop();
      setActiveHallwayCue(null);
      return;
    }

    let lastTickMs = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0, (now - lastTickMs) / 1000));
      lastTickMs = now;

      if (isPaused || hallwayStage === 'door_opening') {
        hallwayVoicePlayer.syncCue('hallway-scene', true);
        return;
      }

      hallwayVoicePlayer.syncCue('hallway-scene', false);
      const realTime =
        hallwayVoicePlayer.getActiveCueId() === 'hallway-scene'
          ? hallwayVoicePlayer.getCurrentTimeSec()
          : null;
      narrationElapsedRef.current =
        realTime !== null ? Math.max(narrationElapsedRef.current, realTime) : narrationElapsedRef.current + dt;

      // If player reached door early before final line starts, conclude gracefully onto Line 5
      if (hallwayNearDoor && narrationElapsedRef.current < HALLWAY_FINAL_CUE_START_SEC) {
        if (doorWaitStartRef.current === null) {
          doorWaitStartRef.current = now;
        } else if ((now - doorWaitStartRef.current) / 1000 >= 1.35) {
          narrationElapsedRef.current = HALLWAY_FINAL_CUE_START_SEC;
        }
      } else {
        doorWaitStartRef.current = null;
      }

      const elapsed = narrationElapsedRef.current;
      const cue = resolveActiveNarrationCue(elapsed, HALLWAY_NARRATION_CUES);
      setActiveHallwayCue((prev) => (prev?.id === cue?.id ? prev : cue));

      if (hallwayNearDoor && elapsed >= HALLWAY_FINAL_CUE_START_SEC) {
        setDoorReadyToOpen(true);
      }
    }, 65);

    return () => window.clearInterval(intervalId);
  }, [gameState.chapter, isPaused, hallwayStage, hallwayNearDoor, activeHallwayCue?.id]);

  // Subtle ambient sunset chord flourish on scenic transitions if audio is unmuted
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

  // Live 3D Witness Interview: play real voice recording synced via audio.currentTime -> bottom-center captions
  useEffect(() => {
    if (gameState.chapter !== 'investigation' || activeOverlay !== 'witness' || !selectedWitness) {
      return;
    }

    const targetWitness = selectedWitness;
    handleMarkWitnessInterviewed(targetWitness);
    setLiveWitnessPaused(false);

    const unsub = witnessAudioPlayer.subscribe((snap) => {
      if (snap.witnessId !== targetWitness.id) return;
      if (snap.activeSegment) {
        const seg = snap.activeSegment;
        setStoryCaptionCue((prev) =>
          prev?.id === seg.id
            ? prev
            : {
              id: seg.id,
              speaker: `${targetWitness.shortName} • ${targetWitness.relationship}`,
              text: seg.text,
              audioAssetPath: targetWitness.voiceRecording.assetPath,
              startTimeSec: seg.startTimeSec,
              endTimeSec: seg.endTimeSec,
              fallbackDurationSec: seg.endTimeSec - seg.startTimeSec,
            }
        );
      } else {
        setStoryCaptionCue(null);
      }
    });

    const unsubEnded = witnessAudioPlayer.onEnded((endedId) => {
      if (endedId !== targetWitness.id) return;
      setStoryCaptionCue(null);
      setActiveOverlay('none');
      setSelectedWitness(null);
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playKeypress();
        witnessAudioPlayer.stop();
        setStoryCaptionCue(null);
        setActiveOverlay('none');
        setSelectedWitness(null);
      }
    };
    window.addEventListener('keydown', onKey);

    void witnessAudioPlayer.playWitness(targetWitness);

    return () => {
      unsub();
      unsubEnded();
      window.removeEventListener('keydown', onKey);
      witnessAudioPlayer.stop();
      setStoryCaptionCue(null);
      setLiveWitnessPaused(false);
    };
  }, [gameState.chapter, activeOverlay, selectedWitness?.id, handleMarkWitnessInterviewed]);

  // Pause / resume active live witness audio cleanly without resetting playback timestamp
  useEffect(() => {
    if (gameState.chapter !== 'investigation' || activeOverlay !== 'witness' || !selectedWitness) {
      return;
    }
    if (isPaused || liveWitnessPaused) {
      witnessAudioPlayer.pause();
    } else {
      witnessAudioPlayer.resume();
    }
  }, [isPaused, liveWitnessPaused, gameState.chapter, activeOverlay, selectedWitness?.id]);

  // Unified pause-aware timed caption/cutscene runner for alert, car, reveal, date & club
  useEffect(() => {
    // 2. Casual Mystery Man room hint caption (auto-dismisses cleanly)
    if (gameState.chapter === 'investigation' && activeOverlay === 'colleague') {
      const hintCue: VoiceCaptionCue = {
        id: `room-hint-${Date.now()}`,
        speaker: 'Partner',
        text: `Talk to all six witnesses (${gameState.interviewedWitnessIds.length}/6) and read the scrapbook, then connect clues on the corkboard.`,
        audioAssetPath: '',
        startTimeSec: 0,
        endTimeSec: 4.5,
        fallbackDurationSec: 4.5,
      };
      setStoryCaptionCue(hintCue);
      const timer = window.setTimeout(() => {
        setStoryCaptionCue(null);
        setActiveOverlay('none');
      }, 4500);
      return () => window.clearTimeout(timer);
    }

    // 3. Colleague Discovery Breakthrough -> auto-advances to scenic car drive
    if (gameState.chapter === 'colleague_alert') {
      let elapsed = 0;
      let lastMs = performance.now();
      setStoryCaptionCue(COLLEAGUE_ALERT_CUES[0]);
      hallwayVoicePlayer.syncCue('alert-01', isPaused);
      const id = window.setInterval(() => {
        const now = performance.now();
        const dt = Math.min(0.25, Math.max(0, (now - lastMs) / 1000));
        lastMs = now;
          if (isPausedRef.current) {
            hallwayVoicePlayer.syncCue('alert-01', true);
            return;
          }
          hallwayVoicePlayer.syncCue('alert-01', false);
          const audioT =
            hallwayVoicePlayer.getActiveCueId() === 'alert-01'
              ? hallwayVoicePlayer.getCurrentTimeSec()
              : null;
          elapsed = audioT !== null ? Math.max(elapsed, audioT) : elapsed + dt;
          const cue = resolveActiveNarrationCue(elapsed, COLLEAGUE_ALERT_CUES);
          setStoryCaptionCue((prev) => (prev?.id === cue?.id ? prev : cue));
            if (elapsed >= 5.7 || hallwayVoicePlayer.hasEnded('alert-01')) {
              hallwayVoicePlayer.stop();
              setStoryCaptionCue(null);
              setCarAngleIndex(0);
              setGameState((prev) => transitionChapterSafely(prev, 'car_cutscene'));
            }
          }, 75);
      return () => {
        window.clearInterval(id);
        hallwayVoicePlayer.stop();
      };
    }

    // 4. Car Journey Cutscene — captions + camera cuts ONLY (no dialog box / Next button)
    if (gameState.chapter === 'car_cutscene') {
      let elapsed = 0;
      let lastMs = performance.now();
      setStoryCaptionCue(CAR_JOURNEY_CUES[0]);
      hallwayVoicePlayer.syncCue('car-scene', isPaused);
      const id = window.setInterval(() => {
        const now = performance.now();
        const dt = Math.min(0.25, Math.max(0, (now - lastMs) / 1000));
        lastMs = now;
          if (isPausedRef.current) {
            hallwayVoicePlayer.syncCue('car-scene', true);
            return;
          }
          hallwayVoicePlayer.syncCue('car-scene', false);
          const audioT =
            hallwayVoicePlayer.getActiveCueId() === 'car-scene'
              ? hallwayVoicePlayer.getCurrentTimeSec()
              : null;
          elapsed = audioT !== null ? Math.max(elapsed, audioT) : elapsed + dt;
          const cue = resolveActiveNarrationCue(elapsed, CAR_JOURNEY_CUES);
          setStoryCaptionCue((prev) => (prev?.id === cue?.id ? prev : cue));
          if (cue) {
            const idx = CAR_JOURNEY_CUES.findIndex((c) => c.id === cue.id);
            if (idx >= 0) setCarAngleIndex(idx);
          }
            if (elapsed >= 26.5 || hallwayVoicePlayer.hasEnded('car-scene')) {
              hallwayVoicePlayer.stop();
              setStoryCaptionCue(null);
              setGameState((prev) => transitionChapterSafely(prev, 'identity_reveal'));
            }
          }, 75);
      return () => {
        window.clearInterval(id);
        hallwayVoicePlayer.stop();
      };
    }

    // 5. Identity Reveal Cutscene — cinematic captions -> scenic overlook exploration
    if (gameState.chapter === 'identity_reveal') {
      let elapsed = 0;
      let lastMs = performance.now();
      setStoryCaptionCue(IDENTITY_REVEAL_CUES[0]);
      hallwayVoicePlayer.syncCue('reveal-scene', isPaused);
      const id = window.setInterval(() => {
        const now = performance.now();
        const dt = Math.min(0.25, Math.max(0, (now - lastMs) / 1000));
        lastMs = now;
          if (isPausedRef.current) {
            hallwayVoicePlayer.syncCue('reveal-scene', true);
            return;
          }
          hallwayVoicePlayer.syncCue('reveal-scene', false);
          const audioT =
            hallwayVoicePlayer.getActiveCueId() === 'reveal-scene'
              ? hallwayVoicePlayer.getCurrentTimeSec()
              : null;
          elapsed = audioT !== null ? Math.max(elapsed, audioT) : elapsed + dt;
          const cue = resolveActiveNarrationCue(elapsed, IDENTITY_REVEAL_CUES);
          setStoryCaptionCue((prev) => (prev?.id === cue?.id ? prev : cue));
            if (elapsed >= 22.6 || hallwayVoicePlayer.hasEnded('reveal-scene')) {
              hallwayVoicePlayer.stop();
              setStoryCaptionCue(null);
              setGameState((prev) => transitionChapterSafely(prev, 'overlook_explore'));
            }
          }, 75);
      return () => {
        window.clearInterval(id);
        hallwayVoicePlayer.stop();
      };
    }

    // 6. Proposal Kneeling ("Will you be my girlfriend?") voiceover (proposal-converted.mp3)
    if (gameState.chapter === 'proposal' && proposalStep === 'kneeling' && gameState.notYetCount === 0) {
      hallwayVoicePlayer.syncCue('proposal-ask', false);
      return;
    }

    // 7. Respectful NO Ending -> direct transition to Friendship Club Celebration (NO dinner)
    if (gameState.chapter === 'proposal_declined_ending') {
      setStoryCaptionCue(PROPOSAL_DECLINED_CUE);
      hallwayVoicePlayer.syncCue(PROPOSAL_DECLINED_CUE.id, isPaused);
      const timer = window.setTimeout(() => {
        hallwayVoicePlayer.stop();
        setStoryCaptionCue(null);
        setShowFinalLetter(false);
        setGameState((prev) => transitionChapterSafely(prev, 'club_celebration'));
      }, 4600);
      return () => window.clearTimeout(timer);
    }

    // 7. Romantic Date Scene auto-walk to candlelit seating
    if (gameState.chapter === 'date_scene' && dateStage === 'walking') {
      setStoryCaptionCue(DINNER_ARRIVE_CUE);
      hallwayVoicePlayer.syncCue(DINNER_ARRIVE_CUE.id, isPaused);
      const timer = window.setTimeout(() => {
        setDateStage('sitting');
        setStoryCaptionCue(null);
      }, 7100);
      return () => window.clearTimeout(timer);
    }

    // 8. Nightclub Celebration opening caption (distinct YES vs NO)
    if (gameState.chapter === 'club_celebration') {
      const cue =
        gameState.endingOutcome === 'yes' ? CLUB_YES_CAPTION_CUE : CLUB_NO_CAPTION_CUE;
      setStoryCaptionCue(cue);
      hallwayVoicePlayer.syncCue(cue.id, isPaused);
      const timer = window.setTimeout(() => setStoryCaptionCue(null), 6200);
      return () => window.clearTimeout(timer);
    }
  }, [
    gameState.chapter,
    gameState.endingOutcome,
    gameState.notYetCount,
    activeOverlay,
    selectedWitness,
    dateStage,
    proposalStep,
  ]);

  // Camera focus override when inspecting stations or conversing with a witness
  const getRoomCameraOverride = () => {
    if (activeOverlay === 'witness' && selectedWitness) {
      const [wx, , wz] = selectedWitness.position;
      const px = playerPosRef.current.x;
      const pz = playerPosRef.current.z;
      const dx = px - wx;
      const dz = pz - wz;
      const rawDist = Math.hypot(dx, dz);
      const nx = rawDist > 0.05 ? dx / rawDist : Math.sin(selectedWitness.rotation);
      const nz = rawDist > 0.05 ? dz / rawDist : Math.cos(selectedWitness.rotation);
      const frameDist = rawDist > 3.6 ? 1.85 : Math.max(1.1, rawDist);
      const anchorPx = wx + nx * frameDist;
      const anchorPz = wz + nz * frameDist;
      const perpX = -nz;
      const perpZ = nx;
      const camX = Math.max(
        INVESTIGATION_ROOM_BOUNDS.minX + 0.5,
        Math.min(INVESTIGATION_ROOM_BOUNDS.maxX - 0.5, anchorPx + nx * 1.9 + perpX * 1.15)
      );
      const camZ = Math.max(
        INVESTIGATION_ROOM_BOUNDS.minZ + 0.5,
        Math.min(INVESTIGATION_ROOM_BOUNDS.maxZ - 0.5, anchorPz + nz * 1.9 + perpZ * 1.15)
      );
      return {
        position: [camX, 1.92, camZ] as [number, number, number],
        lookAt: [(wx + anchorPx) * 0.5, 1.28, (wz + anchorPz) * 0.5] as [number, number, number],
      };
    }
    if (activeOverlay === 'witness_desk') {
      return {
        position: [STATION_COORDS.witnessDesk[0], 2.25, STATION_COORDS.witnessDesk[2] + 2.3] as [
          number,
          number,
          number,
        ],
        lookAt: [STATION_COORDS.witnessDesk[0], 0.95, STATION_COORDS.witnessDesk[2]] as [
          number,
          number,
          number,
        ],
      };
    }
    if (activeOverlay === 'mystery_recording') {
      return {
        position: [
          STATION_COORDS.witnessDesk[0] - 1.55,
          2.05,
          STATION_COORDS.witnessDesk[2] + 1.85,
        ] as [number, number, number],
        lookAt: [
          STATION_COORDS.witnessDesk[0] - 1.22,
          0.98,
          STATION_COORDS.witnessDesk[2] + 0.36,
        ] as [number, number, number],
      };
    }
    if (activeOverlay === 'scrapbook') {
      return {
        position: [STATION_COORDS.scrapbookTable[0] - 1.5, 2.2, STATION_COORDS.scrapbookTable[2] + 1.8] as [
          number,
          number,
          number,
        ],
        lookAt: [STATION_COORDS.scrapbookTable[0], 0.95, STATION_COORDS.scrapbookTable[2]] as [
          number,
          number,
          number,
        ],
      };
    }
    if (activeOverlay === 'evidence_board') {
      return {
        position: [STATION_COORDS.evidenceBoardWall[0], 2.2, STATION_COORDS.evidenceBoardWall[2] + 3.1] as [
          number,
          number,
          number,
        ],
        lookAt: STATION_COORDS.evidenceBoardWall,
      };
    }
    if (activeOverlay === 'colleague' || gameState.chapter === 'colleague_alert') {
      const cx = Math.max(-7.5, Math.min(7.5, companionPosRef.current.x));
      const cz = Math.max(-5.8, Math.min(5.8, companionPosRef.current.z));
      return {
        position: [cx + 1.25, 1.85, cz + 2.2] as [number, number, number],
        lookAt: [cx, 1.35, cz] as [number, number, number],
      };
    }
    return null;
  };

  const handleMarkMysteryRecordingPlayed = useCallback(() => {
    setGameState((prev) =>
      prev.mysteryRecordingPlayed ? prev : { ...prev, mysteryRecordingPlayed: true }
    );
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

  const hallwayDoorTargets = useMemo<NearbyTarget[]>(
    () =>
      doorReadyToOpen && hallwayStage === 'walk_and_talk'
        ? [
          {
            type: 'colleague',
            id: 'hallway-room-door',
            label: 'Open Door',
            focusPosition: [HALLWAY_DOOR_TARGET[0], 1.4, HALLWAY_DOOR_TARGET[2]],
          },
        ]
        : [],
    [doorReadyToOpen, hallwayStage]
  );

  const handleTriggerOpenHallwayDoor = useCallback(() => {
    if (
      gameState.chapter !== 'hallway' ||
      hallwayStage !== 'walk_and_talk' ||
      !doorReadyToOpen ||
      doorTriggeredRef.current
    ) {
      return;
    }
    doorTriggeredRef.current = true;
    soundFx.playInspect();
    setNearbyTarget(null);
    setActiveHallwayCue(null);
    hallwayVoicePlayer.stop();
    setHallwayStage('door_opening');
  }, [gameState.chapter, hallwayStage, doorReadyToOpen]);

  const handleDoorTransitionComplete = useCallback(() => {
    soundFx.playAccessGranted();
    enteredViaDoorRef.current = true;
    setRoomEntryActive(true);
    setThresholdVeilAlpha(1);
    setNearbyTarget(null);
    setHallwayNearDoor(false);
    setDoorReadyToOpen(false);
    setActiveHallwayCue(null);
    hallwayCamOverrideRef.current = null;
    hallwayScriptedMoveRef.current = null;
    setGameState((prev) => ({ ...prev, chapter: 'investigation' }));
  }, []);

  const handleSkipHallwayIntro = useCallback(() => {
    soundFx.playKeypress();
    doorTriggeredRef.current = true;
    enteredViaDoorRef.current = false;
    setRoomEntryActive(false);
    setThresholdVeilAlpha(0);
    setNearbyTarget(null);
    setHallwayNearDoor(false);
    setDoorReadyToOpen(false);
    setActiveHallwayCue(null);
    hallwayVoicePlayer.stop();
    hallwayCamOverrideRef.current = null;
    hallwayScriptedMoveRef.current = null;
    setGameState((prev) => ({ ...prev, chapter: 'investigation' }));
  }, []);

  const handleHallwayPositionUpdate = useCallback(
    (pos: [number, number, number]) => {
      if (hallwayStage !== 'walk_and_talk') return;
      const near = pos[2] <= -9.4;
      setHallwayNearDoor((prev) => (prev === near ? prev : near));
    },
    [hallwayStage]
  );

  // Room station/NPC interaction dispatcher
  const handleInteractTarget = useCallback((target: NearbyTarget) => {
    if (target.id === 'hallway-room-door') {
      handleTriggerOpenHallwayDoor();
      return;
    }
    soundFx.playInspect();
    if (target.type === 'witness' && target.witness) {
      handleMarkWitnessInterviewed(target.witness);
      setSelectedWitness(target.witness);
      setActiveOverlay('witness');
    } else if (target.type === 'witness_desk') {
      setSelectedWitness(null);
      setActiveOverlay('witness_desk');
    } else if (target.type === 'mystery_recording') {
      setSelectedWitness(null);
      setActiveOverlay('mystery_recording');
    } else if (target.type === 'scrapbook') {
      setActiveOverlay('scrapbook');
    } else if (target.type === 'evidence_board') {
      setActiveOverlay('evidence_board');
    } else if (target.type === 'colleague') {
      if (gameState.puzzleSolved) {
        setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
      } else {
        setActiveOverlay('colleague');
      }
    }
  }, [gameState.puzzleSolved, handleTriggerOpenHallwayDoor, handleMarkWitnessInterviewed]);

  const handleSelectStationFrom3D = useCallback((station: InteractiveStationType) => {
    soundFx.playInspect();
    if (station === 'witness_desk') {
      setSelectedWitness(null);
      setActiveOverlay('witness_desk');
    } else if (station === 'mystery_recording') {
      setSelectedWitness(null);
      setActiveOverlay('mystery_recording');
    } else if (station === 'scrapbook') {
      setActiveOverlay('scrapbook');
    } else if (station === 'evidence_board') {
      setActiveOverlay('evidence_board');
    } else if (station === 'colleague') {
      if (gameState.puzzleSolved) {
        setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
      } else {
        setActiveOverlay('colleague');
      }
    }
  }, [gameState.puzzleSolved]);

  // Triggered when Evidence Board puzzle is solved and player proceeds
  const handlePuzzleSolvedProceed = () => {
    soundFx.playAccessGranted();
    setActiveOverlay('none');
    setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
  };

  // Start Proposal Sequence cleanly
  const startProposalSequence = () => {
    soundFx.playSunsetChord();
    setProposalStep('walking');
    setStoryCaptionCue(null);
    setGameState((prev) => transitionChapterSafely(prev, 'proposal'));
  };

  // Proposal Choice Handlers (Rotating NOT YET loop, YES -> Dinner -> Club, NO -> Direct Club)
  const handleProposalAccept = () => {
    soundFx.playCelebration();
    void bgmManager.preloadScene('dinner_date');
    setProposalStep('accepted');
    setStoryCaptionCue(PROPOSAL_ACCEPTED_CUE);
    hallwayVoicePlayer.syncCue(PROPOSAL_ACCEPTED_CUE.id, false);
    setGameState((prev) => ({
      ...prev,
      proposalOutcome: 'accepted',
      endingOutcome: 'yes',
    }));
    window.setTimeout(() => {
      hallwayVoicePlayer.stop();
      setStoryCaptionCue(null);
      setDateStage('walking');
      setMomoTasted(false);
      setShowFinalLetter(false);
      setGameState((prev) => transitionChapterSafely(prev, 'date_scene'));
    }, 6500);
  };

  const handleProposalNotYet = () => {
    soundFx.playGentleError();
    const result = advanceNotYetResponse(gameState);
    const pickupIndex = (result.nextState.currentPickupLineIndex ?? 0) + 1;
    const pickupDurationsMs = [4800, 4600, 5400, 6800, 3400, 8200];
    const durationMs = pickupDurationsMs[pickupIndex - 1] ?? 4800;
    const pickupCueId = `pickup-${pickupIndex}`;
    setUseAltBouquet(result.useAltBouquet);
    setProposalStep('not_yet');
    setGameState(result.nextState);
    hallwayVoicePlayer.syncCue(pickupCueId, false);
    setStoryCaptionCue({
      id: `${pickupCueId}-${result.nextState.notYetCount}`,
      speaker: 'Partner',
      text: result.line,
      audioAssetPath: `/audio/colleague/notyet_${pickupIndex}.mp3`,
      startTimeSec: 0,
      endTimeSec: durationMs / 1000,
      fallbackDurationSec: durationMs / 1000,
    });
    window.setTimeout(() => {
      setStoryCaptionCue(null);
      setProposalStep('kneeling');
    }, durationMs);
  };

  const handleProposalDecline = () => {
    soundFx.playSunsetChord();
    setProposalStep('declined');
    setGameState((prev) => ({
      ...prev,
      proposalOutcome: 'declined',
      endingOutcome: 'no',
      dinnerCompleted: false,
      chapter: 'proposal_declined_ending',
    }));
  };

  // Optional Momo Dinner Interaction + Commentary Caption
  const handleTasteMomo = useCallback(() => {
    soundFx.playInspect();
    setMomoTasted(true);
    setGameState((prev) => ({ ...prev, dinnerCompleted: true }));
    hallwayVoicePlayer.syncCue(DINNER_MOMO_COMMENT_CUE.id, false);
    setStoryCaptionCue(DINNER_MOMO_COMMENT_CUE);
    window.setTimeout(() => {
      setStoryCaptionCue((cur) => (cur?.id === DINNER_MOMO_COMMENT_CUE.id ? null : cur));
    }, 5500);
  }, []);

  // Date Camera Snap
  const handleTakeDatePhoto = () => {
    soundFx.playCameraShutter();
    setDateStage('photo');
    setCameraFlash(true);
    setGameState((prev) => ({
      ...prev,
      dinnerCompleted: true,
      datePhotoTaken: true,
    }));
    if (hallwayVoicePlayer.getActiveCueId() !== DINNER_MOMO_COMMENT_CUE.id) {
      hallwayVoicePlayer.syncCue(DINNER_PHOTO_CUE.id, false);
    }
    setStoryCaptionCue(DINNER_PHOTO_CUE);
    setTimeout(() => setCameraFlash(false), 320);
  };

  // Transition cleanly from Dinner Date to YES Ending Club Celebration
  const handleEnterClubFromDinner = () => {
    soundFx.playCelebration();
    setStoryCaptionCue(null);
    setShowFinalLetter(false);
    setGameState((prev) =>
      transitionChapterSafely(
        { ...prev, dinnerCompleted: true, endingOutcome: 'yes' },
        'club_celebration'
      )
    );
  };

  // Reset entire 3D game cleanly back to the cinematic hallway opening
  const handleRestartAdventure = () => {
    soundFx.playKeypress();
    hallwayVoicePlayer.stop();
    witnessAudioPlayer.stop();
    const clean = resetGameState();
    narrationElapsedRef.current = 0;
    doorWaitStartRef.current = null;
    doorTriggeredRef.current = false;
    enteredViaDoorRef.current = false;
    hallwayCamOverrideRef.current = null;
    hallwayScriptedMoveRef.current = null;
    roomScriptedMoveRef.current = null;
    setGameState(clean);
    setHallwayStage('establishing');
    setHallwayRunId((id) => id + 1);
    setHallwayNearDoor(false);
    setDoorReadyToOpen(false);
    setActiveHallwayCue(null);
    setStoryCaptionCue(null);
    setCarAngleIndex(0);
    setThresholdVeilAlpha(0);
    setRoomEntryActive(false);
    setActiveOverlay('none');
    setSelectedWitness(null);
    setNearbyTarget(null);
    setIsPaused(false);
    setProposalStep('walking');
    setUseAltBouquet(false);
    setDateStage('walking');
    setMomoTasted(false);
    setCameraFlash(false);
    setShowFinalLetter(false);
    setClubDanceMove('dance_bounce');
  };

  // Return cleanly from NO club ending back to the proposal question
  const handleReturnToProposalFromNoEnding = () => {
    soundFx.playSunsetChord();
    hallwayVoicePlayer.stop();
    setStoryCaptionCue(null);
    setShowFinalLetter(false);
    setProposalStep('kneeling');
    setGameState((prev) => ({
      ...prev,
      chapter: 'proposal',
      proposalOutcome: 'pending',
      endingOutcome: 'pending',
      clubReached: false,
      dinnerCompleted: false,
      datePhotoTaken: false,
    }));
  };

  // Global Pause shortcut ('KeyP') when not in an overlay or typing input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || activeOverlayRef.current !== 'none') {
          return;
        }
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isHallwayChapter = gameState.chapter === 'hallway' || gameState.chapter === 'intro';

  const isControlLocked =
    isPaused ||
    activeOverlay !== 'none' ||
    (isHallwayChapter && hallwayStage !== 'walk_and_talk') ||
    (!isHallwayChapter && gameState.chapter !== 'investigation') ||
    roomEntryActive;

  const isInRoomChapter =
    gameState.chapter === 'investigation' ||
    gameState.chapter === 'colleague_alert';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isInRoomChapter) {
      (window as unknown as { __ROOM_CAST_DEBUG__?: unknown }).__ROOM_CAST_DEBUG__ = {
        witnessCount: WITNESS_NPCS.length,
        hasInvestigator: true,
        hasColleague: true,
        totalPhysicalCharacters: WITNESS_NPCS.length + 2,
      };
    } else {
      delete (window as unknown as { __ROOM_CAST_DEBUG__?: unknown }).__ROOM_CAST_DEBUG__;
    }
  }, [isInRoomChapter]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#faf6f0] select-none font-sans">
      {/* 3D WebGL Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.22, 2.55, 12.2], fov: 48 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        <Suspense fallback={null}>
          {isHallwayChapter && (
            <>
              <HallwayDirector
                key={`dir-${hallwayRunId}`}
                stage={hallwayStage}
                isPaused={isPaused}
                playerPosRef={playerPosRef}
                cinematicCameraRef={hallwayCamOverrideRef}
                scriptedMoveRef={hallwayScriptedMoveRef}
                onEstablishingComplete={() => setHallwayStage('walk_and_talk')}
                onDoorThresholdFade={setThresholdVeilAlpha}
                onDoorTransitionComplete={handleDoorTransitionComplete}
              />

              <HallwayScene
                doorOpen={hallwayStage === 'door_opening'}
                showDoorPrompt={doorReadyToOpen && hallwayStage === 'walk_and_talk'}
                onSelectDoor={handleTriggerOpenHallwayDoor}
              />

              <PlayerController
                spawnKey={`hallway-${hallwayRunId}`}
                initialPosition={[-0.54, 0, 8.6]}
                initialRotationY={Math.PI}
                bounds={HALLWAY_BOUNDS}
                cameraBounds={hallwayCameraBounds}
                obstacles={HALLWAY_OBSTACLES}
                enableRoomStations={false}
                extraTargets={hallwayDoorTargets}
                isControlLocked={isControlLocked}
                cinematicCameraRef={hallwayCamOverrideRef}
                scriptedMoveRef={hallwayScriptedMoveRef}
                externalPosRef={playerPosRef}
                externalRotRef={playerRotRef}
                companionPosRef={companionPosRef}
                puzzleSolved={gameState.puzzleSolved}
                onNearTargetChange={setNearbyTarget}
                onInteractTarget={handleInteractTarget}
                onPositionUpdate={handleHallwayPositionUpdate}
              />

              <CompanionController
                key={`hallway-comp-${hallwayRunId}`}
                mode="hallway"
                playerPosRef={playerPosRef}
                playerRotRef={playerRotRef}
                companionPosRef={companionPosRef}
                initialPosition={[0.58, 0, 8.6]}
                initialRotationY={Math.PI}
                bounds={HALLWAY_BOUNDS}
                obstacles={HALLWAY_OBSTACLES}
                isControlLocked={isControlLocked}
                hallwayStage={hallwayStage}
                isHallwaySpeaking={Boolean(activeHallwayCue)}
                hallwayDoorReady={hallwayNearDoor}
                showLabel={false}
              />
            </>
          )}

          {isInRoomChapter && (
            <>
              <RoomEntryDirector
                active={roomEntryActive}
                isPaused={isPaused}
                scriptedMoveRef={roomScriptedMoveRef}
                onFadeUpdate={setThresholdVeilAlpha}
                onEntryComplete={() => {
                  enteredViaDoorRef.current = false;
                  setRoomEntryActive(false);
                }}
              />

              <InvestigationRoomEnvironment
                nearbyTargetId={nearbyTarget?.id ?? null}
                completedConnectionIds={gameState.completedConnectionIds}
                puzzleSolved={gameState.puzzleSolved}
                showLabels={activeOverlay === 'none' && gameState.chapter === 'investigation' && !roomEntryActive && !isPaused}
                onSelectStation={handleSelectStationFrom3D}
              />

              {WITNESS_NPCS.map((w) => (
                <WitnessNPC
                  key={w.id}
                  witness={w}
                  isNear={nearbyTarget?.id === w.id}
                  isTalking={activeOverlay === 'witness' && selectedWitness?.id === w.id}
                  isInterviewed={gameState.interviewedWitnessIds.includes(w.id)}
                  showLabel={activeOverlay === 'none' && gameState.chapter === 'investigation' && !roomEntryActive && !isPaused}
                  playerPosRef={playerPosRef}
                  onSelect={(witness) => {
                    soundFx.playInspect();
                    setSelectedWitness(witness);
                    setActiveOverlay('witness');
                  }}
                />
              ))}

              <PlayerController
                spawnKey={`room-${hallwayRunId}-${enteredViaDoorRef.current ? 'door' : 'direct'}`}
                initialPosition={enteredViaDoorRef.current ? [-0.45, 0, 5.4] : [-0.45, 0, 2.7]}
                initialRotationY={Math.PI}
                bounds={INVESTIGATION_ROOM_BOUNDS}
                obstacles={INVESTIGATION_ROOM_OBSTACLES}
                isControlLocked={isControlLocked}
                cameraOverride={getRoomCameraOverride()}
                scriptedMoveRef={roomScriptedMoveRef}
                externalPosRef={playerPosRef}
                externalRotRef={playerRotRef}
                companionPosRef={companionPosRef}
                puzzleSolved={gameState.puzzleSolved}
                onNearTargetChange={setNearbyTarget}
                onInteractTarget={handleInteractTarget}
              />

              <CompanionController
                mode="room"
                playerPosRef={playerPosRef}
                playerRotRef={playerRotRef}
                companionPosRef={companionPosRef}
                initialPosition={enteredViaDoorRef.current ? [0.68, 0, 5.95] : [0.72, 0, 3.35]}
                initialRotationY={Math.PI}
                bounds={INVESTIGATION_ROOM_BOUNDS}
                obstacles={INVESTIGATION_ROOM_OBSTACLES}
                nearbyTarget={nearbyTarget}
                activeOverlay={activeOverlay}
                isConversationActive={
                  activeOverlay === 'colleague' || gameState.chapter === 'colleague_alert'
                }
                isControlLocked={roomEntryActive ? false : isControlLocked}
                puzzleSolved={gameState.puzzleSolved}
                showLabel={activeOverlay === 'none' && gameState.chapter === 'investigation' && !roomEntryActive && !isPaused}
                onSelectCompanion={() => handleSelectStationFrom3D('colleague')}
              />
            </>
          )}

          {gameState.chapter === 'car_cutscene' && (
            <CarJourneyScene
              dialogueStep={carAngleIndex}
              isSpeaking={Boolean(storyCaptionCue)}
            />
          )}

          {(gameState.chapter === 'identity_reveal' ||
            gameState.chapter === 'overlook_explore' ||
            gameState.chapter === 'proposal' ||
            gameState.chapter === 'proposal_declined_ending') && (
              <OverlookRevealAndProposalScene
                mode={gameState.chapter}
                proposalStep={proposalStep}
                useAltBouquet={useAltBouquet}
                onWalkArrived={() => setProposalStep('kneeling')}
                onStartProposalFromExplore={startProposalSequence}
                onNearTargetChange={setNearbyTarget}
              />
            )}

          {gameState.chapter === 'date_scene' && (
            <DateScene
              dateStage={dateStage}
              momoTasted={momoTasted}
              onTasteMomo={handleTasteMomo}
            />
          )}

          {gameState.chapter === 'club_celebration' && (
            <ClubCelebrationScene
              endingOutcome={gameState.endingOutcome === 'no' ? 'no' : 'yes'}
              playerDanceMove={clubDanceMove}
            />
          )}
        </Suspense>
      </Canvas>

      {/* Initial 3D Asset Loading Screen */}
      <LoadingVeil />

      {/* Camera Flash Effect for Date Scene Photograph */}
      {cameraFlash && (
        <div className="absolute inset-0 z-50 bg-white/90 pointer-events-none transition-opacity" />
      )}

      {/* Soft Warm Amber Doorway Glow Veil concealing corridor -> studio transition */}
      {thresholdVeilAlpha > 0.01 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 45%, #fff5e0 0%, #f5cfa0 65%, #e6b885 100%)',
            opacity: thresholdVeilAlpha,
          }}
        />
      )}

      {/* =========================================================
          TOP HUD BAR (Progression Tracker, Pause & Audio)
      ========================================================= */}
      <header className="absolute top-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:px-6 bg-gradient-to-b from-[#faf6f0]/95 via-[#faf6f0]/75 to-transparent pointer-events-auto">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#fdfbf7] border border-[#c5a059] text-[#38261e] text-xs font-mono font-bold shadow-sm">
            <Compass className="w-3.5 h-3.5 text-[#8b3a2b]" />
            <span>OPERATION: FIND HER</span>
          </div>

          {/* Compact Investigation Progress Pills */}
          {isInRoomChapter && (
            <div className="hidden md:flex items-center space-x-2 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => {
                  setSelectedWitness(null);
                  setActiveOverlay('witness_desk');
                }}
                className="px-3 py-1 rounded-full bg-[#fdfbf7]/95 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] flex items-center space-x-1.5 shadow-xs"
              >
                <Users className="w-3.5 h-3.5 text-[#8b3a2b]" />
                <span>Witnesses: {gameState.interviewedWitnessIds.length}/{WITNESS_NPCS.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOverlay('scrapbook')}
                className="px-3 py-1 rounded-full bg-[#fdfbf7]/95 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e] flex items-center space-x-1.5 shadow-xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#c5a059]" />
                <span>Scrapbook: {gameState.inspectedScrapbookPageIds.length}/{SCRAPBOOK_BOOK_PAGES.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveOverlay('evidence_board')}
                className={`px-3 py-1 rounded-full border flex items-center space-x-1.5 shadow-xs ${gameState.puzzleSolved
                  ? 'bg-[#eef3ea] border-[#4f772d] text-[#3b5239] font-bold'
                  : 'bg-[#fdfbf7]/95 border-[#d8c8b4] hover:border-[#8b3a2b] text-[#38261e]'
                  }`}
              >
                <Link2 className="w-3.5 h-3.5 text-[#c23b3b]" />
                <span>
                  Crossword: {gameState.puzzleSolved ? 'Solved' : `${gameState.completedConnectionIds.length}/${DETECTIVE_CROSSWORD.clues.length}`}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          {isHallwayChapter && (
            <button
              type="button"
              onClick={handleSkipHallwayIntro}
              className="px-3 py-1.5 rounded-full bg-[#fdfbf7]/90 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#6d5b52] hover:text-[#38261e] text-xs font-mono font-bold transition-colors shadow-sm"
              aria-label="Skip hallway intro"
            >
              SKIP INTRO
            </button>
          )}

          {(gameState.chapter === 'colleague_alert' ||
            gameState.chapter === 'car_cutscene' ||
            gameState.chapter === 'identity_reveal') && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playKeypress();
                  setStoryCaptionCue(null);
                  if (gameState.chapter === 'colleague_alert') {
                    setCarAngleIndex(0);
                    setGameState((prev) => transitionChapterSafely(prev, 'car_cutscene'));
                  } else if (gameState.chapter === 'car_cutscene') {
                    setGameState((prev) => transitionChapterSafely(prev, 'identity_reveal'));
                  } else {
                    setGameState((prev) => transitionChapterSafely(prev, 'overlook_explore'));
                  }
                }}
                className="px-3 py-1.5 rounded-full bg-[#fdfbf7]/90 border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#6d5b52] hover:text-[#38261e] text-xs font-mono font-bold transition-colors shadow-sm"
                aria-label="Skip cutscene"
              >
                SKIP SCENE &rarr;
              </button>
            )}

          <button
            type="button"
            onClick={handleRestartAdventure}
            className="px-3 py-1.5 rounded-full bg-[#fdfbf7] border border-[#d8c8b4] hover:border-[#8b3a2b] text-[#8b3a2b] text-xs font-mono font-bold flex items-center space-x-1.5 shadow-sm transition-colors"
            aria-label="Restart adventure from beginning"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">RESTART</span>
          </button>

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

          <AudioSettingsControl currentSceneId={currentMusicScene} />
        </div>
      </header>

      {/* =========================================================
          CINEMATIC HALLWAY OPENING: MOVIE SUBTITLES & DOOR PROMPT
      ========================================================= */}
      {isHallwayChapter && !isPaused && (
        <>
          {hallwayStage === 'walk_and_talk' && hallwayNearDoor && doorReadyToOpen && (
            <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
              <button
                type="button"
                onClick={handleTriggerOpenHallwayDoor}
                className="px-4 py-2 rounded-full bg-[#241812]/85 hover:bg-[#8b3a2b] text-[#faf6f0] border border-[#d4af37]/80 font-mono text-xs font-bold tracking-wider shadow-xl backdrop-blur-sm transition-colors"
              >
                E — Open Door
              </button>
            </div>
          )}

          {hallwayStage !== 'door_opening' && <CinematicSubtitles cue={activeHallwayCue} />}
        </>
      )}

      {/* =========================================================
          PROXIMITY PROMPT BANNER ([E] TO INTERACT)
      ========================================================= */}
      {nearbyTarget && activeOverlay === 'none' && gameState.chapter === 'investigation' && !isPaused && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-auto animate-bounce">
          <button
            type="button"
            onClick={() => handleInteractTarget(nearbyTarget)}
            className="px-5 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] border-2 border-[#d4af37] font-mono text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-xl"
          >
            <Sparkles className="w-4 h-4 text-[#d4af37]" />
            <span>PRESS [E] OR CLICK — {nearbyTarget.label}</span>
          </button>
        </div>
      )}

      {nearbyTarget && gameState.chapter === 'overlook_explore' && !isPaused && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={startProposalSequence}
            className="px-5 py-2.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] font-mono text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-xl animate-bounce"
          >
            <Heart className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
            <span>PRESS [E] TO TALK TO PARTNER</span>
          </button>
        </div>
      )}

      {/* =========================================================
          BOTTOM ROOM CONTROLS LEGEND
      ========================================================= */}
      {(gameState.chapter === 'investigation' || gameState.chapter === 'overlook_explore') &&
        activeOverlay === 'none' && (
          <footer className="absolute bottom-4 left-4 z-20 pointer-events-none hidden sm:block">
            <div className="p-3.5 rounded-2xl bg-[#fdfbf7]/95 backdrop-blur-md border border-[#d8c8b4] shadow-md font-mono text-[11px] text-[#38261e] space-y-1 max-w-xs">
              <div className="flex items-center space-x-1.5 text-[#8b3a2b] font-bold">
                <Gamepad2 className="w-4 h-4" />
                <span>INVESTIGATOR CONTROLS</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[#6d5b52]">
                <div><strong className="text-[#38261e]">WASD:</strong> Walk</div>
                <div><strong className="text-[#38261e]">Shift:</strong> Sprint</div>
                <div><strong className="text-[#38261e]">Drag Mouse:</strong> Orbit</div>
                <div><strong className="text-[#38261e]">E / Click:</strong> Interact</div>
              </div>
            </div>
          </footer>
        )}

      {/* Quick Station Jump Buttons on Bottom-Right for Accessibility / Mobile */}
      {gameState.chapter === 'investigation' && activeOverlay === 'none' && (
        <div className="absolute bottom-4 right-4 z-20 flex flex-wrap gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              setSelectedWitness(null);
              setActiveOverlay('witness_desk');
            }}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-xs font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#8b3a2b]" />
            <span>DESK</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveOverlay('scrapbook')}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-xs font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#c5a059]" />
            <span>SCRAPBOOK</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveOverlay('evidence_board')}
            className="px-3 py-2 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] text-xs font-mono font-bold text-[#38261e] hover:bg-[#f5ede2] shadow-md flex items-center space-x-1.5"
          >
            <Link2 className="w-3.5 h-3.5 text-[#c23b3b]" />
            <span>BOARD</span>
          </button>
        </div>
      )}

      {/* =========================================================
          UNIFIED CINEMATIC SUBTITLES ACROSS SCENES (Phase 1 & 6)
      ========================================================= */}
      {!isHallwayChapter &&
        !isPaused &&
        !showFinalLetter &&
        !(gameState.chapter === 'proposal' && proposalStep === 'kneeling') && (
          <CinematicSubtitles cue={storyCaptionCue} />
        )}

      {/* Lightweight Recording Controls during 3D Witness Interview (No Dialogue Panel) */}
      {gameState.chapter === 'investigation' && activeOverlay === 'witness' && selectedWitness && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              setLiveWitnessPaused((p) => !p);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#241812]/85 hover:bg-[#3a261c] text-[#faf6f0] border border-[#d4af37]/70 font-mono text-[11px] font-bold shadow-lg flex items-center space-x-1.5"
          >
            {liveWitnessPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{liveWitnessPaused ? 'RESUME VOICE' : 'PAUSE VOICE'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playInspect();
              setLiveWitnessPaused(false);
              witnessAudioPlayer.replay();
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#241812]/85 hover:bg-[#3a261c] text-[#faf6f0] border border-[#d4af37]/70 font-mono text-[11px] font-bold shadow-lg flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3 h-3" />
            <span>REPLAY</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playKeypress();
              witnessAudioPlayer.stop();
              setStoryCaptionCue(null);
              setActiveOverlay('none');
              setSelectedWitness(null);
            }}
            className="px-4 py-1.5 rounded-full bg-[#8b3a2b]/95 hover:bg-[#a64534] text-[#faf6f0] border border-[#d4af37]/80 font-mono text-[11px] font-bold shadow-lg"
          >
            FINISH INTERVIEW (SAVED TO DESK)
          </button>
        </div>
      )}

      {/* =========================================================
          ROOM MODALS (Desk Physical Folders, Scrapbook, Evidence Board)
      ========================================================= */}
      <AnimatePresence>
        {activeOverlay === 'witness_desk' && (
          <WitnessDialogueModal
            mode="desk"
            activeWitness={selectedWitness}
            interviewedIds={gameState.interviewedWitnessIds}
            mysteryRecordingPlayed={gameState.mysteryRecordingPlayed}
            onSelectWitness={(w) => setSelectedWitness(w)}
            onMarkInterviewed={handleMarkWitnessInterviewed}
            onOpenMysteryRecording={() => {
              soundFx.playInspect();
              setSelectedWitness(null);
              setActiveOverlay('mystery_recording');
            }}
            onClose={() => {
              setActiveOverlay('none');
              setSelectedWitness(null);
            }}
          />
        )}

        {activeOverlay === 'mystery_recording' && (
          <MysteryRecordingModal
            gameState={gameState}
            onMarkPlayed={handleMarkMysteryRecordingPlayed}
            onClose={() => setActiveOverlay('none')}
          />
        )}

        {activeOverlay === 'scrapbook' && (
          <ScrapbookOverlay
            inspectedPageIds={gameState.inspectedScrapbookPageIds}
            onInspectPage={handleInspectScrapbookPage}
            onClose={() => {
              if (returnToCrosswordAfterScrapbook) {
                setReturnToCrosswordAfterScrapbook(false);
                setActiveOverlay('evidence_board');
              } else {
                setActiveOverlay('none');
              }
            }}
          />
        )}

        {activeOverlay === 'evidence_board' && (
          <EvidenceBoardOverlay
            gameState={gameState}
            onUpdateGameState={updateGameState}
            onSolvedProceed={handlePuzzleSolvedProceed}
            onOpenScrapbook={() => {
              setReturnToCrosswordAfterScrapbook(true);
              setActiveOverlay('scrapbook');
            }}
            onClose={() => {
              setReturnToCrosswordAfterScrapbook(false);
              setActiveOverlay('none');
            }}
          />
        )}
      </AnimatePresence>

      {gameState.chapter === 'overlook_explore' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-full bg-[#fdfbf7]/95 border border-[#c5a059] shadow-lg flex items-center space-x-4">
          <span className="text-xs font-serif italic text-[#38261e]">
            Enjoy the sunset view—walk up to your Partner by the flower arch whenever you're ready!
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
          PHASE 2: THE PROPOSAL — ONLY "Will you be my girlfriend?" BOX
          (NOT YET rotates 6 pickup lines via bottom subtitles & auto-loops!)
      ========================================================= */}
      {gameState.chapter === 'proposal' && proposalStep === 'kneeling' && (
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[560px] z-30">
          <div className="p-6 sm:p-7 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] shadow-2xl space-y-5 text-center">
            <div className="inline-flex items-center space-x-1.5 text-[11px] font-mono font-bold text-[#8b3a2b]">
              <Heart className="w-4 h-4 fill-[#c25e5e] text-[#c25e5e]" />
              <span>PARTNER</span>
            </div>

            <p className="font-editorial text-2xl sm:text-3xl font-bold text-[#38261e]">
              "Will you be my girlfriend?"
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={handleProposalAccept}
                className="py-3 px-4 rounded-2xl bg-gradient-to-r from-[#d98a8c] to-[#8b3a2b] hover:brightness-110 text-white font-mono text-sm font-bold shadow-lg transition-all"
              >
                YES
              </button>
              <button
                type="button"
                onClick={handleProposalNotYet}
                className="py-3 px-4 rounded-2xl bg-[#f5ede2] hover:bg-[#ebdccb] border-2 border-[#c5a059] text-[#38261e] font-mono text-sm font-bold transition-all"
              >
                NOT YET
              </button>
              <button
                type="button"
                onClick={handleProposalDecline}
                className="py-3 px-4 rounded-2xl bg-[#fdfbf7] hover:bg-[#f0e6dc] border border-[#d8c8b4] text-[#6d5b52] font-mono text-sm font-bold transition-all"
              >
                NO
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          PHASE 3: ROMANTIC DINNER WITH MOMOS — COMPACT INTERACTION PILLS
      ========================================================= */}
      {gameState.chapter === 'date_scene' && !showFinalLetter && dateStage !== 'walking' && (
        <div className="fixed bottom-28 inset-x-4 z-30 flex flex-wrap items-center justify-center gap-2.5 pointer-events-auto">
          <button
            type="button"
            onClick={handleTasteMomo}
            className="px-4 py-2 rounded-full bg-[#fdfbf7]/95 hover:bg-[#fff3e0] border border-[#d4af37] text-[#38261e] font-mono text-xs font-bold shadow-lg flex items-center space-x-1.5 transition-all"
          >
            <Utensils className="w-3.5 h-3.5 text-[#8b3a2b]" />
            <span>{momoTasted ? 'TASTE ANOTHER MOMO' : 'TASTE A MOMO'}</span>
          </button>

          <button
            type="button"
            onClick={handleTakeDatePhoto}
            className="px-4 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] border border-[#d4af37] font-mono text-xs font-bold shadow-lg flex items-center space-x-1.5 transition-all"
          >
            <Camera className="w-3.5 h-3.5 text-[#ffe082]" />
            <span>{dateStage === 'photo' ? 'SNAP ANOTHER PHOTO' : 'TAKE FIRST DATE PHOTO'}</span>
          </button>

          {gameState.datePhotoTaken && (
            <button
              type="button"
              onClick={handleEnterClubFromDinner}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#d98a8c] to-[#8b3a2b] text-white font-mono text-xs font-bold shadow-xl flex items-center space-x-1.5 animate-pulse"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#ffe082]" />
              <span>GO TO CLUB CELEBRATION</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* =========================================================
          PHASE 4 & 5: NIGHTCLUB CELEBRATION ACTION PILLS
      ========================================================= */}
      {gameState.chapter === 'club_celebration' && !showFinalLetter && (
        <div className="fixed top-16 inset-x-4 z-30 flex flex-col sm:flex-row items-center justify-center gap-2.5 pointer-events-none">
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-[#150e2b]/85 backdrop-blur-md border border-[#b57bff]/45 shadow-lg pointer-events-auto">
            <span className="text-[10px] font-mono font-bold text-[#c4b5fd] uppercase tracking-wider px-1.5">
              DANCE:
            </span>
            {(
              [
                { id: 'dance_bounce', label: 'Bounce' },
                { id: 'dance_hands_up', label: 'Hands Up' },
                { id: 'dance_twirl_follow', label: 'Spin' },
                { id: 'dance_happy', label: 'Happy Wave' },
              ] as { id: AnimationState; label: string }[]
            ).map((move) => {
              const active = clubDanceMove === move.id;
              return (
                <button
                  key={move.id}
                  type="button"
                  onClick={() => {
                    soundFx.playKeypress();
                    setClubDanceMove(move.id);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-all ${active
                    ? 'bg-[#ff77c8] text-[#1d133b] shadow-sm'
                    : 'bg-[#261a47] text-[#e9d5ff] hover:bg-[#372763]'
                    }`}
                >
                  {move.label}
                </button>
              );
            })}
            <span className="hidden sm:inline text-[10px] font-mono text-[#9d8cc9] pl-1.5 border-l border-[#4c3880]">
              WASD move
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playCelebration();
              setShowFinalLetter(true);
            }}
            className="pointer-events-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#ff77c8] via-[#b57bff] to-[#64d2ff] hover:brightness-110 text-[#1d133b] font-mono text-xs sm:text-sm font-black uppercase tracking-wider shadow-2xl flex items-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>OPEN BIRTHDAY LETTER &amp; GALLERY</span>
          </button>

          {gameState.endingOutcome === 'no' && (
            <button
              type="button"
              onClick={handleReturnToProposalFromNoEnding}
              className="pointer-events-auto px-5 py-2.5 rounded-full bg-[#fdfbf7]/95 hover:bg-[#fff0f3] border-2 border-[#d98a8c] text-[#8b3a2b] font-mono text-xs font-bold uppercase tracking-wider shadow-xl flex items-center space-x-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-[#d98a8c] text-[#8b3a2b]" />
              <span>BACK TO PROPOSAL</span>
            </button>
          )}
        </div>
      )}

      {/* Final Birthday Letter & Gallery Modal */}
      {showFinalLetter && (
        <FinalBirthdayOverlay
          acceptedProposal={gameState.proposalOutcome === 'accepted'}
          datePhotoTaken={gameState.datePhotoTaken}
          onClose={() => setShowFinalLetter(false)}
          onReplay={handleRestartAdventure}
          onReturnToProposal={
            gameState.endingOutcome === 'no' ? handleReturnToProposalFromNoEnding : undefined
          }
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
                <span className="font-bold">{gameState.interviewedWitnessIds.length} / {WITNESS_NPCS.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Scrapbook Pages Read:</span>
                <span className="font-bold">{gameState.inspectedScrapbookPageIds.length} / {SCRAPBOOK_BOOK_PAGES.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Detective Crossword:</span>
                <span className="font-bold">
                  {gameState.puzzleSolved ? 'Solved' : `${gameState.completedConnectionIds.length} / ${DETECTIVE_CROSSWORD.clues.length}`}{' '}
                  {gameState.puzzleSolved && <CheckCircle2 className="w-3.5 h-3.5 text-[#4f772d] inline" />}
                </span>
              </div>
            </div>

            <AudioSettingsControl currentSceneId={currentMusicScene} compact />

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
