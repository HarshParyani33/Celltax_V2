import type {
  EvidenceBoardCard,
  EvidenceConnectionRule,
  GameChapter,
  GameProgressionState,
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
  "Okay. Fair enough. I'll ask again.",
  "Interesting. I have prepared another speech.",
  "I've come back with a different bouquet. Surely this changes things?",
  "I have tried several approaches. I may need a new strategy.",
  "At this point, even Dormammu would appreciate my persistence.",
];

export function createInitialGameState(): GameProgressionState {
  return {
    chapter: 'hallway',
    interviewedWitnessIds: [],
    inspectedScrapbookPageIds: [],
    collectedClueIds: [],
    completedConnectionIds: [],
    puzzleSolved: false,
    proposalOutcome: 'pending',
    notYetCount: 0,
    lastNotYetIndex: null,
    datePhotoTaken: false,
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
export function advanceNotYetResponse(
  state: GameProgressionState,
  randomFn: () => number = Math.random
): {
  line: string;
  useAltBouquet: boolean;
  nextState: GameProgressionState;
} {
  const total = NOT_YET_RESPONSES.length;
  let nextIndex: number;

  if (state.notYetCount < total) {
    nextIndex = state.notYetCount;
  } else {
    // Pick any index other than lastNotYetIndex
    const candidates = Array.from({ length: total }, (_, i) => i).filter(
      (i) => i !== state.lastNotYetIndex
    );
    const pick = Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * candidates.length);
    nextIndex = candidates[pick];
  }

  const nextCount = state.notYetCount + 1;

  return {
    line: NOT_YET_RESPONSES[nextIndex],
    useAltBouquet: nextCount >= 3 && nextIndex % 2 === 0,
    nextState: {
      ...state,
      notYetCount: nextCount,
      lastNotYetIndex: nextIndex,
    },
  };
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
  ];

  if (gatedChapters.includes(targetChapter) && !canAccessFinalReveal(state)) {
    return state;
  }

  if (targetChapter === 'date_scene' && state.proposalOutcome !== 'accepted') {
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
      puzzleSolved: Boolean(parsed.puzzleSolved),
      proposalOutcome: parsed.proposalOutcome || 'pending',
      notYetCount: typeof parsed.notYetCount === 'number' ? parsed.notYetCount : 0,
      lastNotYetIndex: typeof parsed.lastNotYetIndex === 'number' ? parsed.lastNotYetIndex : null,
      datePhotoTaken: Boolean(parsed.datePhotoTaken),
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
