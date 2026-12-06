import React, { useState, useEffect, Suspense, useCallback, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { AnimatePresence, motion } from 'framer-motion';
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
import { ScrapbookOverlay } from '../components/game/ScrapbookOverlay';
import { EvidenceBoardOverlay } from '../components/game/EvidenceBoardOverlay';
import { CarJourneyScene } from '../components/game/CarJourneyScene';
import {
  OverlookRevealAndProposalScene,
  ProposalStep,
} from '../components/game/OverlookRevealAndProposalScene';
import { DateScene, DateStage } from '../components/game/DateScene';
import { FinalBirthdayOverlay } from '../components/game/FinalBirthdayOverlay';
import {
  CAR_JOURNEY_DIALOGUE,
  COLLEAGUE_POSITION,
  EVIDENCE_CONNECTION_RULES,
  HALLWAY_BOUNDS,
  HALLWAY_DOOR_TARGET,
  IDENTITY_REVEAL_DIALOGUE,
  INVESTIGATION_ROOM_BOUNDS,
  INVESTIGATION_ROOM_OBSTACLES,
  PROPOSAL_INTRO_DIALOGUE,
  DATE_SCENE_DIALOGUE,
  SCRAPBOOK_BOOK_PAGES,
  STATION_COORDS,
  WITNESS_NPCS,
} from '../data/witnessGameData';
import {
  HALLWAY_FINAL_CUE_START_SEC,
  HALLWAY_NARRATION_CUES,
  resolveActiveNarrationCue,
} from '../data/hallwayNarration';
import type {
  GameProgressionState,
  HallwayNarrationCue,
  InteractiveStationType,
  NearbyTarget,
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

type RoomOverlay = 'none' | 'witness' | 'witness_desk' | 'scrapbook' | 'evidence_board' | 'colleague';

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
  const [activeHallwayCue, setActiveHallwayCue] = useState<HallwayNarrationCue | null>(null);
  const [thresholdVeilAlpha, setThresholdVeilAlpha] = useState(0);
  const [roomEntryActive, setRoomEntryActive] = useState(false);

  const narrationElapsedRef = useRef(0);
  const doorWaitStartRef = useRef<number | null>(null);
  const doorTriggeredRef = useRef(false);
  const enteredViaDoorRef = useRef(false);

  // Sub-states for dialogue & cutscenes
  const [colleagueAlertStep, setColleagueAlertStep] = useState(0);
  const [carDialogueStep, setCarDialogueStep] = useState(0);
  const [revealDialogueStep, setRevealDialogueStep] = useState(0);

  // Proposal Choreography State
  const [proposalStep, setProposalStep] = useState<ProposalStep>('walking');
  const [proposalLineIdx, setProposalLineIdx] = useState(0);
  const [notYetLine, setNotYetLine] = useState<string | null>(null);
  const [useAltBouquet, setUseAltBouquet] = useState(false);

  // Date Scene State
  const [dateStage, setDateStage] = useState<DateStage>('walking');
  const [dateDialogueIdx, setDateDialogueIdx] = useState(0);
  const [cameraFlash, setCameraFlash] = useState(false);
  const [showFinalLetter, setShowFinalLetter] = useState(false);

  // Persist gameState automatically
  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  const updateGameState = useCallback((next: GameProgressionState) => {
    setGameState(next);
  }, []);

  // Resolve active background soundtrack scene cleanly without restarting identical room tracks
  const currentMusicScene =
    gameState.chapter === 'hallway'
      ? 'briefing'
      : resolveMusicScene({
        chapter: gameState.chapter,
        activeOverlay,
        showFinalLetter,
        isPaused,
      });

  useEffect(() => {
    bgmManager.setScene(currentMusicScene);
  }, [currentMusicScene]);

  // Clean up background music & voice narration cleanly on unmount
  useEffect(() => {
    hallwayVoicePlayer.loadManifest();
    return () => {
      hallwayVoicePlayer.dispose();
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
        hallwayVoicePlayer.syncCue(activeHallwayCue?.id ?? null, isPaused);
        return;
      }

      narrationElapsedRef.current += dt;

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
      hallwayVoicePlayer.syncCue(cue?.id ?? null, false);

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

  // Camera focus override when inspecting stations in the Investigation Room
  const getRoomCameraOverride = () => {
    if (activeOverlay === 'witness' && selectedWitness) {
      const [wx, , wz] = selectedWitness.position;
      const forwardX = Math.sin(selectedWitness.rotation);
      const forwardZ = Math.cos(selectedWitness.rotation);
      return {
        position: [wx + forwardX * 2.6, 1.85, wz + forwardZ * 2.6] as [number, number, number],
        lookAt: [wx, 1.35, wz] as [number, number, number],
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
      setSelectedWitness(target.witness);
      setActiveOverlay('witness');
    } else if (target.type === 'witness_desk') {
      setSelectedWitness(null);
      setActiveOverlay('witness_desk');
    } else if (target.type === 'scrapbook') {
      setActiveOverlay('scrapbook');
    } else if (target.type === 'evidence_board') {
      setActiveOverlay('evidence_board');
    } else if (target.type === 'colleague') {
      if (gameState.puzzleSolved) {
        setColleagueAlertStep(0);
        setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
      } else {
        setActiveOverlay('colleague');
      }
    }
  }, [gameState.puzzleSolved, handleTriggerOpenHallwayDoor]);

  const handleSelectStationFrom3D = useCallback((station: InteractiveStationType) => {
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
  }, [gameState.puzzleSolved]);

  // Triggered when Evidence Board puzzle is solved and player clicks Continue/Talk to Partner
  const handlePuzzleSolvedProceed = () => {
    soundFx.playAccessGranted();
    setActiveOverlay('none');
    setColleagueAlertStep(0);
    setGameState((prev) => transitionChapterSafely(prev, 'colleague_alert'));
  };

  // Start Proposal Sequence cleanly
  const startProposalSequence = () => {
    soundFx.playSunsetChord();
    setProposalStep('walking');
    setProposalLineIdx(0);
    setNotYetLine(null);
    setGameState((prev) => transitionChapterSafely(prev, 'proposal'));
  };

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
    setUseAltBouquet(result.useAltBouquet);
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

  // Enter Date Scene after YES
  const handleEnterDateScene = () => {
    soundFx.playCelebration();
    setDateStage('walking');
    setDateDialogueIdx(0);
    setShowFinalLetter(false);
    setGameState((prev) => transitionChapterSafely(prev, 'date_scene'));
  };

  // Date Camera Snap
  const handleTakeDatePhoto = () => {
    soundFx.playCameraShutter();
    setDateStage('photo');
    setCameraFlash(true);
    setGameState((prev) => ({ ...prev, datePhotoTaken: true }));
    setTimeout(() => setCameraFlash(false), 320);
  };

  // Reset entire 3D game cleanly back to the cinematic hallway opening
  const handleRestartAdventure = () => {
    soundFx.playKeypress();
    hallwayVoicePlayer.stop();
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
    setThresholdVeilAlpha(0);
    setRoomEntryActive(false);
    setActiveOverlay('none');
    setSelectedWitness(null);
    setNearbyTarget(null);
    setIsPaused(false);
    setColleagueAlertStep(0);
    setCarDialogueStep(0);
    setRevealDialogueStep(0);
    setProposalStep('walking');
    setProposalLineIdx(0);
    setNotYetLine(null);
    setUseAltBouquet(false);
    setDateStage('walking');
    setDateDialogueIdx(0);
    setCameraFlash(false);
    setShowFinalLetter(false);
  };

  // Global Pause shortcut ('KeyP') when not in an overlay
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyP') {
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
            <CarJourneyScene dialogueStep={carDialogueStep} />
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
            <DateScene dateStage={dateStage} />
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
                <span>Board: {gameState.completedConnectionIds.length}/{EVIDENCE_CONNECTION_RULES.length}</span>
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
              <span>MYSTERY MAN (PARTNER)</span>
              <span>{gameState.completedConnectionIds.length}/{EVIDENCE_CONNECTION_RULES.length} BOARD LINKS</span>
            </div>
            <p className="font-serif italic text-lg text-[#38261e]">
              {gameState.puzzleSolved
                ? '"Every connection on that corkboard fits together now!"'
                : `"Check in with all ${WITNESS_NPCS.length} witnesses around the room (${gameState.interviewedWitnessIds.length}/${WITNESS_NPCS.length} interviewed so far) and flip through the Scrapbook on Area B—then connect the matching clues on the wall Evidence Board!"`}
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
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <motion.div
            key={carDialogueStep}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 rounded-3xl bg-[#2d2016]/90 backdrop-blur-md border border-[#d4af37]/60 text-[#faf6f0] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[#f5cf6e]">
              <span>SCENIC COASTAL DRIVE // {CAR_JOURNEY_DIALOGUE[carDialogueStep]?.speaker.toUpperCase()}</span>
              <span>LINE {carDialogueStep + 1} / {CAR_JOURNEY_DIALOGUE.length}</span>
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
                    setGameState((prev) => transitionChapterSafely(prev, 'identity_reveal'));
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
        <div className="fixed inset-x-4 bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <motion.div
            key={revealDialogueStep}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 sm:p-7 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] text-[#38261e] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#8b3a2b]">
              <span className="flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
                <span>THE IDENTITY REVEAL // SCENIC OVERLOOK</span>
              </span>
              <span>{revealDialogueStep + 1} / {IDENTITY_REVEAL_DIALOGUE.length}</span>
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
                    setGameState((prev) => transitionChapterSafely(prev, 'overlook_explore'));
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
          PART 7: THE PROPOSAL SCENE & ALL THREE RESPONSES
      ========================================================= */}
      {gameState.chapter === 'proposal' && (
        <div className="fixed inset-x-4 bottom-6 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <div className="p-6 sm:p-7 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] shadow-2xl space-y-5">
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
                  <span>{proposalLineIdx + 1} / {PROPOSAL_INTRO_DIALOGUE.length}</span>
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
                  "Best birthday present I could ever ask for. Come on—let's go celebrate on our date!"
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
              "Thank you for being honest with me, Detective. No pressure at all—I'm just really grateful we shared this adventure, and today is still completely about celebrating you. Happy Birthday."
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
          PART 8: THE DATE SCENE HUD & MOMENTS
      ========================================================= */}
      {gameState.chapter === 'date_scene' && !showFinalLetter && (
        <div className="fixed inset-x-4 bottom-6 sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-[640px] z-30">
          <div className="p-6 rounded-3xl bg-[#fdfbf7]/95 backdrop-blur-md border-2 border-[#d4af37] shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold text-[#8b3a2b]">
              <span className="flex items-center space-x-1.5">
                <Heart className="w-4 h-4 fill-[#c25e5e] text-[#c25e5e]" />
                <span>OUR FIRST DATE // SEASIDE TERRACE DINNER</span>
              </span>
              <div className="flex space-x-1.5">
                {(['walking', 'sitting', 'photo'] as DateStage[]).map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => {
                      soundFx.playKeypress();
                      if (stage === 'photo') handleTakeDatePhoto();
                      else setDateStage(stage);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] uppercase transition-colors ${dateStage === stage
                      ? 'bg-[#8b3a2b] text-white'
                      : 'bg-[#f5ede2] text-[#6d5b52] hover:text-[#38261e]'
                      }`}
                  >
                    {stage === 'walking' ? 'WALK' : stage === 'sitting' ? 'DINNER' : 'PHOTO'}
                  </button>
                ))}
              </div>
            </div>

            <p className="font-serif italic text-lg sm:text-xl text-[#38261e]">
              "{DATE_SCENE_DIALOGUE[dateDialogueIdx]?.line}"
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {dateStage !== 'photo' ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playKeypress();
                    if (dateStage === 'walking') {
                      setDateStage('sitting');
                      setDateDialogueIdx(1);
                    } else {
                      setDateDialogueIdx(2);
                      handleTakeDatePhoto();
                    }
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-2"
                >
                  {dateStage === 'walking' ? (
                    <>
                      <span>SIT FOR DINNER</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      <span>TAKE FIRST DATE PHOTO</span>
                    </>
                  )}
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
                <span className="font-bold">{gameState.interviewedWitnessIds.length} / {WITNESS_NPCS.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Scrapbook Pages Read:</span>
                <span className="font-bold">{gameState.inspectedScrapbookPageIds.length} / {SCRAPBOOK_BOOK_PAGES.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Evidence Links Solved:</span>
                <span className="font-bold">
                  {gameState.completedConnectionIds.length} / {EVIDENCE_CONNECTION_RULES.length}{' '}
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
