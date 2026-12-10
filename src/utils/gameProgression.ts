import type {
  EvidenceBoardCard,
  EvidenceConnectionRule,
  GameChapter,
  GameProgressionState,
  MysteryRecordingData,
} from '../types/game';

export const REQUIRED_WITNESS_IDS = [
  'witness-01',
  'witness-02',
  'witness-03',
  'witness-04',
  'witness-05',
  'witness-06',
] as const;

export const GAME_STORAGE_KEY = 'celltax_3d_adventure_progression_v2';

export const NOT_YET_RESPONSES: string[] = [
  "Okay, but have you considered how good we'd look together?",
  "I'll admit, I wasn't prepared for a second attempt. But here we are.",
  "I brought a bouquet. Surely that earns me at least one reconsideration?",
  "I can wait. I've already rehearsed this speech approximately seventeen times.",
  "What if I promise to share my momos?",
  "Alright, one more try. I've got unlimited determination and a slightly wilting bouquet.",
];

export function createInitialGameState(): GameProgressionState {
  return {
    chapter: 'hallway',
    interviewedWitnessIds: [],
    inspectedScrapbookPageIds: [],
    collectedClueIds: [],
    completedConnectionIds: [],
    crosswordEntries: {},
    mysteryRecordingPlayed: false,
    puzzleSolved: false,
    proposalOutcome: 'pending',
    notYetCount: 0,
    lastNotYetIndex: null,
    notYetDeck: [],
    currentPickupLineIndex: null,
    dinnerCompleted: false,
    datePhotoTaken: false,
    clubReached: false,
    endingOutcome: 'pending',
    finalGalleryUnlocked: false,
  };
}

/**
 * Checks whether an evidence board card has been unlocked based on current progress.
 */
export function isBoardCardUnlocked(
  card: EvidenceBoardCard,
  state: GameProgressionState
): boolean {
  if (card.unlockRequirement.type === 'always') return true;
  if (card.unlockRequirement.type === 'witness' && card.unlockRequirement.targetId) {
    return state.interviewedWitnessIds.includes(card.unlockRequirement.targetId);
  }
  if (card.unlockRequirement.type === 'scrapbook' && card.unlockRequirement.targetId) {
    return state.inspectedScrapbookPageIds.includes(card.unlockRequirement.targetId);
  }
  return false;
}

/**
 * Validates a connection drag between two board card IDs.
 * Matches undirected pairs (A <-> B or B <-> A) against the puzzle rules.
 */
export function evaluateEvidenceConnection(
  sourceCardId: string,
  targetCardId: string,
  rules: EvidenceConnectionRule[],
  state: GameProgressionState
): {
  status: 'correct' | 'already_connected' | 'incorrect';
  rule?: EvidenceConnectionRule;
  nextState: GameProgressionState;
} {
  if (sourceCardId === targetCardId) {
    return { status: 'incorrect', nextState: state };
  }

  const matchedRule = rules.find(
    (r) =>
      (r.cardA === sourceCardId && r.cardB === targetCardId) ||
      (r.cardB === sourceCardId && r.cardA === targetCardId)
  );

  if (!matchedRule) {
    return { status: 'incorrect', nextState: state };
  }

  if (state.completedConnectionIds.includes(matchedRule.id)) {
    return { status: 'already_connected', rule: matchedRule, nextState: state };
  }

  const updatedConnections = [...state.completedConnectionIds, matchedRule.id];
  const allSolved = rules.every((r) => updatedConnections.includes(r.id));

  const nextState: GameProgressionState = {
    ...state,
    completedConnectionIds: updatedConnections,
    puzzleSolved: allSolved,
  };

  return { status: 'correct', rule: matchedRule, nextState };
}

/**
 * Computes the next humorous "NOT YET..." proposal response.
 * Advances sequentially through NOT_YET_RESPONSES on the first pass (0..4),
 * then cycles through variations without repeating the immediately previous line.
 */
function buildShuffledPickupDeck(
  total: number,
  avoidFirstIndex: number | null,
  randomFn: () => number
): number[] {
  const deck = Array.from({ length: total }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const r = Math.max(0, Math.min(0.999999, randomFn()));
    const j = Math.floor(r * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (avoidFirstIndex !== null && deck.length > 1 && deck[0] === avoidFirstIndex) {
    [deck[0], deck[1]] = [deck[1], deck[0]];
  }
  return deck;
}

/**
 * Shuffles through all 6 pickup lines without repeating the immediate previous line,
 * reshuffling cleanly after all 6 have played and never triggering an ending.
 */
export function advanceNotYetResponse(
  state: GameProgressionState,
  randomFn: () => number = Math.random
): {
  line: string;
  useAltBouquet: boolean;
  nextState: GameProgressionState;
} {
  const total = NOT_YET_RESPONSES.length;
  let deck = Array.isArray(state.notYetDeck)
    ? state.notYetDeck.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < total)
    : [];

  if (deck.length === 0) {
    deck = buildShuffledPickupDeck(total, state.lastNotYetIndex, randomFn);
  }

  let [nextIndex, ...restDeck] = deck;
  if (nextIndex === state.lastNotYetIndex && restDeck.length > 0) {
    const swapped = restDeck[0];
    restDeck = [nextIndex, ...restDeck.slice(1)];
    nextIndex = swapped;
  }

  const nextCount = state.notYetCount + 1;

  return {
    line: NOT_YET_RESPONSES[nextIndex],
    useAltBouquet: nextCount >= 2 && nextIndex % 2 === 1,
    nextState: {
      ...state,
      proposalOutcome: 'pending',
      endingOutcome: 'pending',
      notYetCount: nextCount,
      lastNotYetIndex: nextIndex,
      notYetDeck: restDeck,
      currentPickupLineIndex: nextIndex,
    },
  };
}

export function isMysteryRecordingDecrypted(
  state: GameProgressionState,
  recording: MysteryRecordingData
): boolean {
  return state.interviewedWitnessIds.length >= recording.unlockRequirement.minWitnessesInterviewed;
}

/**
 * Guards transitions to reveal/ending chapters so the mystery reveal remains locked
 * until the evidence puzzle is solved.
 */
export function canAccessFinalReveal(state: GameProgressionState): boolean {
  const allWitnessesInterviewed = REQUIRED_WITNESS_IDS.every((id) =>
    state.interviewedWitnessIds.includes(id)
  );
  return state.puzzleSolved && allWitnessesInterviewed;
}

export function transitionChapterSafely(
  state: GameProgressionState,
  targetChapter: GameChapter
): GameProgressionState {
  const gatedChapters: GameChapter[] = [
    'colleague_alert',
    'car_cutscene',
    'identity_reveal',
    'overlook_explore',
    'proposal',
    'proposal_declined_ending',
    'date_scene',
    'club_celebration',
  ];

  if (gatedChapters.includes(targetChapter) && !canAccessFinalReveal(state)) {
    return state;
  }

  if (targetChapter === 'date_scene' && state.proposalOutcome !== 'accepted') {
    return state;
  }

  if (targetChapter === 'club_celebration') {
    if (state.proposalOutcome === 'pending') {
      return state;
    }
    return {
      ...state,
      chapter: 'club_celebration',
      clubReached: true,
      finalGalleryUnlocked: true,
      endingOutcome: state.proposalOutcome === 'accepted' ? 'yes' : 'no',
    };
  }

  if (targetChapter === 'proposal_declined_ending' && state.proposalOutcome !== 'declined') {
    return state;
  }

  return {
    ...state,
    chapter: targetChapter,
  };
}

export function saveGameState(state: GameProgressionState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage restriction errors safely
  }
}

export function loadGameState(): GameProgressionState {
  const fallback = createInitialGameState();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameProgressionState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      chapter: parsed.chapter === 'intro' || !parsed.chapter ? 'hallway' : parsed.chapter,
      interviewedWitnessIds: Array.isArray(parsed.interviewedWitnessIds)
        ? parsed.interviewedWitnessIds
        : [],
      inspectedScrapbookPageIds: Array.isArray(parsed.inspectedScrapbookPageIds)
        ? parsed.inspectedScrapbookPageIds
        : [],
      collectedClueIds: Array.isArray(parsed.collectedClueIds)
        ? parsed.collectedClueIds
        : [],
      completedConnectionIds: Array.isArray(parsed.completedConnectionIds)
        ? parsed.completedConnectionIds
        : [],
      crosswordEntries:
        parsed.crosswordEntries && typeof parsed.crosswordEntries === 'object'
          ? parsed.crosswordEntries
          : {},
      mysteryRecordingPlayed: Boolean(parsed.mysteryRecordingPlayed),
      puzzleSolved: Boolean(parsed.puzzleSolved),
      proposalOutcome: parsed.proposalOutcome || 'pending',
      notYetCount: typeof parsed.notYetCount === 'number' ? parsed.notYetCount : 0,
      lastNotYetIndex: typeof parsed.lastNotYetIndex === 'number' ? parsed.lastNotYetIndex : null,
      notYetDeck: Array.isArray(parsed.notYetDeck) ? parsed.notYetDeck : [],
      currentPickupLineIndex:
        typeof parsed.currentPickupLineIndex === 'number' ? parsed.currentPickupLineIndex : null,
      dinnerCompleted: Boolean(parsed.dinnerCompleted),
      datePhotoTaken: Boolean(parsed.datePhotoTaken),
      clubReached: Boolean(parsed.clubReached),
      endingOutcome: parsed.endingOutcome || 'pending',
      finalGalleryUnlocked: Boolean(parsed.finalGalleryUnlocked),
    };
  } catch {
    return fallback;
  }
}

export function resetGameState(): GameProgressionState {
  const initial = createInitialGameState();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(GAME_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  return initial;
}
