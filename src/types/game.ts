export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'interact'
  | 'talk'
  | 'kneel'
  | 'stand_up'
  | 'sit'
  | 'celebrate'
  | 'wave'
  | 'dance_bounce'
  | 'dance_sway'
  | 'dance_hands_up'
  | 'dance_groove'
  | 'dance_spin'
  | 'dance_freestyle'
  | 'dance_happy'
  | 'dance_partner'
  | 'dance_twirl_lead'
  | 'dance_twirl_follow'
  | 'dj_mix';

export type HeldPropType = 'none' | 'bouquet' | 'alt_bouquet' | 'camera' | 'notepad' | 'momo';

export type GameChapter =
  | 'intro'
  | 'hallway'
  | 'investigation'
  | 'colleague_alert'
  | 'car_cutscene'
  | 'identity_reveal'
  | 'overlook_explore'
  | 'proposal'
  | 'proposal_declined_ending'
  | 'date_scene'
  | 'club_celebration';

export interface VoiceCaptionCue {
  id: string;
  speaker: string;
  text: string;
  audioAssetPath: string;
  startTimeSec: number;
  endTimeSec: number;
  fallbackDurationSec: number;
}

export type HallwayNarrationCue = VoiceCaptionCue;

export type InteractiveStationType =
  | 'witness'
  | 'witness_desk'
  | 'mystery_recording'
  | 'scrapbook'
  | 'evidence_board'
  | 'colleague';

export interface WitnessCaptionSegment {
  id: string;
  startTimeSec: number;
  endTimeSec: number;
  timeLabel: string;
  text: string;
}

export interface WitnessData {
  id: string;
  index: number;
  displayName: string;
  shortName: string;
  relationship: string;
  modelUrl: string;
  accentColor: string;
  jacketColorName: string;
  accessoryLabel: string;
  personality: string;
  voiceRecording: {
    assetPath: string;
    durationSec: number;
    durationLabel: string;
    format: 'mp3' | 'mp4';
  };
  captionSegments: WitnessCaptionSegment[];
  evidenceSummary: string;
  evidenceClue: string;
  scrapbookConnectionTitle: string;
  associatedScrapbookPageId: string;
  associatedBoardCardId: string;
  photoUrl?: string;
  position: [number, number, number];
  rotation: number;
  locationInRoom: string;
}

export interface ScrapbookPageEntry {
  id: string;
  pageNumber: number;
  chapterTitle: string;
  photoLabel: string;
  photoTint: string;
  imageUrl?: string;
  captionPlaceholder: string;
  handwrittenNote: string;
  dateLabel: string;
  revealsClueId?: string;
  clueTitle?: string;
  clueSummary?: string;
  relatedWitnessId?: string;
}

export type EvidenceCardCategory = 'witness' | 'photo' | 'scrapbook' | 'location';

export interface EvidenceBoardCard {
  id: string;
  title: string;
  category: EvidenceCardCategory;
  summary: string;
  sourceLabel: string;
  unlockRequirement: {
    type: 'witness' | 'scrapbook' | 'always';
    targetId?: string;
    hint: string;
  };
  boardPos: { x: number; y: number }; // percentage (0-100) on the corkboard UI
  pinColor: string;
}

export interface EvidenceConnectionRule {
  id: string;
  cardA: string;
  cardB: string;
  deductionTitle: string;
  deductionText: string;
}

export interface BoxObstacle {
  id: string;
  kind: 'box';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CircleObstacle {
  id: string;
  kind: 'circle';
  x: number;
  z: number;
  radius: number;
}

export type RoomObstacle = BoxObstacle | CircleObstacle;

export interface RoomBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface NearbyTarget {
  type: InteractiveStationType;
  id: string;
  label: string;
  focusPosition: [number, number, number];
  witness?: WitnessData;
}

export type CharacterVariationId =
  | 'default'
  | 'girl_investigator'
  | 'girl_prom_dress'
  | 'boy_investigator'
  | 'boy_formal_suit';

export interface CharacterProps {
  modelPath: string;
  position?: [number, number, number];
  rotation?: [number, number, number] | number;
  scale?: number | [number, number, number];
  animationState?: AnimationState;
  heldProp?: HeldPropType;
  tintVariant?: 'default' | 'colleague';
  characterVariation?: CharacterVariationId;
  guestAccentColor?: string;
  name?: string;
  role?: string;
  isPlayer?: boolean;
  isHighlighted?: boolean;
  headLookOffsetRef?: { current: number };
  onClick?: () => void;
  onPointerOver?: () => void;
  onPointerOut?: () => void;
}

export interface MysteryRecordingData {
  id: string;
  fileCode: string;
  label: string;
  classification: string;
  sourceLabel: string;
  duration: string;
  audioAssetPath: string;
  unlockRequirement: {
    minWitnessesInterviewed: number;
    hint: string;
  };
  summaryClue: string;
  transcriptLines: {
    id: string;
    timeLabel: string;
    text: string;
  }[];
}

export type CrosswordDirection = 'across' | 'down';

export interface CrosswordClueEntry {
  id: string;
  number: number;
  direction: CrosswordDirection;
  row: number;
  col: number;
  answer: string;
  clue: string;
  hint: string;
  witnessShortName: string;
}

export interface CrosswordExtractionSlot {
  order: number;
  row: number;
  col: number;
  expectedLetter: string;
}

export interface CrosswordPuzzleConfig {
  title: string;
  rows: number;
  cols: number;
  targetLocationPhrase: string;
  wordBreakAfterOrder: number;
  clues: CrosswordClueEntry[];
  extractionSlots: CrosswordExtractionSlot[];
}

export interface GameProgressionState {
  chapter: GameChapter;
  interviewedWitnessIds: string[];
  inspectedScrapbookPageIds: string[];
  collectedClueIds: string[];
  completedConnectionIds: string[];
  crosswordEntries?: Record<string, string>;
  mysteryRecordingPlayed: boolean;
  puzzleSolved: boolean;
  proposalOutcome: 'pending' | 'accepted' | 'declined';
  notYetCount: number;
  lastNotYetIndex: number | null;
  notYetDeck: number[];
  currentPickupLineIndex: number | null;
  dinnerCompleted: boolean;
  datePhotoTaken: boolean;
  clubReached: boolean;
  endingOutcome: 'pending' | 'yes' | 'no';
  finalGalleryUnlocked: boolean;
}
