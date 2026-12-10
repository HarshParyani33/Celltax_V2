import type { CrosswordClueEntry, CrosswordPuzzleConfig } from '../types/game';

export interface CrosswordCellSpec {
  key: string;
  row: number;
  col: number;
  solutionChar: string;
  clueNumber: number | null;
  extractionOrder: number | null;
  acrossClueId: string | null;
  downClueId: string | null;
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export const DETECTIVE_CROSSWORD: CrosswordPuzzleConfig = {
  title: 'CASE GAZETTE // THE WITNESS CROSSWORD',
  rows: 15,
  cols: 14,
  targetLocationPhrase: 'SUNSET MEADOW',
  wordBreakAfterOrder: 6,
  clues: [
    // ACROSS (sorted by clue number)
    {
      id: '4-across',
      number: 4,
      direction: 'across',
      row: 2,
      col: 1,
      answer: 'TANTRUMS',
      clue: 'Pragati warns to be prepared for a whole lot of these when getting her out of bed.',
      hint: 'Starts with T — what someone throws when dragged out of sleep.',
      witnessShortName: 'Pragati',
    },
    {
      id: '6-across',
      number: 6,
      direction: 'across',
      row: 4,
      col: 4,
      answer: 'MANGODOLLY',
      clue: 'Sakshi’s very first personal clue—two words typed together without a space.',
      hint: 'A sweet summer fruit + a playful nickname from Sakshi’s recording.',
      witnessShortName: 'Sakshi',
    },
    {
      id: '8-across',
      number: 8,
      direction: 'across',
      row: 8,
      col: 0,
      answer: 'CHEEKS',
      clue: 'Mahi noticed she has a weird habit of constantly biting the insides of these.',
      hint: 'Plural — inside your mouth when you bite while thinking.',
      witnessShortName: 'Mahi',
    },
    {
      id: '9-across',
      number: 9,
      direction: 'across',
      row: 9,
      col: 5,
      answer: 'TEMPLE',
      clue: 'Arti still teases her about how bad her nail paint looked when they visited here.',
      hint: 'A sacred place Arti mentioned right before the nail-paint memory.',
      witnessShortName: 'Arti',
    },

    // DOWN (sorted by clue number)
    {
      id: '1-down',
      number: 1,
      direction: 'down',
      row: 0,
      col: 10,
      answer: 'SUPPORT',
      clue: 'Nivedya is grateful she always stands by friends and gives this during difficult times.',
      hint: 'Starts with S — backing someone up when they need help.',
      witnessShortName: 'Nivedya',
    },
    {
      id: '2-down',
      number: 2,
      direction: 'down',
      row: 1,
      col: 2,
      answer: 'DANCE',
      clue: 'Sakshi says it is a complete myth that she cannot do this "with some beat."',
      hint: '5 letters — moving to music.',
      witnessShortName: 'Sakshi',
    },
    {
      id: '3-down',
      number: 3,
      direction: 'down',
      row: 1,
      col: 5,
      answer: 'BREAKFAST',
      clue: 'Arti says she always promises to wake up early for this morning meal, yet that morning never comes.',
      hint: '9 letters — the first meal of the day.',
      witnessShortName: 'Arti',
    },
    {
      id: '5-down',
      number: 5,
      direction: 'down',
      row: 3,
      col: 12,
      answer: 'BLOWING',
      clue: 'Pragati spotted her doing this on her nails whenever she feels nervous.',
      hint: '7 letters — puffing air gently across her fingertips.',
      witnessShortName: 'Pragati',
    },
    {
      id: '7-down',
      number: 7,
      direction: 'down',
      row: 4,
      col: 8,
      answer: 'ORRY',
      clue: 'Kasak says by day two in college her inner ______ came out doing poses with everyone.',
      hint: '4 letters — pop-culture poser reference from Kasak’s first outing story.',
      witnessShortName: 'Kasak',
    },
    {
      id: '8-down',
      number: 8,
      direction: 'down',
      row: 8,
      col: 0,
      answer: 'COLLEGE',
      clue: 'Kasak remembers she walked in here thinking she would stay mysterious and quiet for one day.',
      hint: '7 letters — campus where Kasak and her friends met.',
      witnessShortName: 'Kasak',
    },
    {
      id: '10-down',
      number: 10,
      direction: 'down',
      row: 9,
      col: 9,
      answer: 'LATE',
      clue: 'Sakshi jokes that when you ask when she will arrive, she is running because she is already ______.',
      hint: '4 letters — behind schedule.',
      witnessShortName: 'Sakshi',
    },
  ],
  extractionSlots: [
    { order: 1, row: 0, col: 10, expectedLetter: 'S' },
    { order: 2, row: 1, col: 10, expectedLetter: 'U' },
    { order: 3, row: 4, col: 6, expectedLetter: 'N' },
    { order: 4, row: 8, col: 5, expectedLetter: 'S' },
    { order: 5, row: 9, col: 6, expectedLetter: 'E' },
    { order: 6, row: 9, col: 5, expectedLetter: 'T' },
    { order: 7, row: 4, col: 4, expectedLetter: 'M' },
    { order: 8, row: 12, col: 9, expectedLetter: 'E' },
    { order: 9, row: 4, col: 5, expectedLetter: 'A' },
    { order: 10, row: 4, col: 9, expectedLetter: 'D' },
    { order: 11, row: 4, col: 8, expectedLetter: 'O' },
    { order: 12, row: 6, col: 12, expectedLetter: 'W' },
  ],
};

export function getClueCellKeys(clue: CrosswordClueEntry): string[] {
  const keys: string[] = [];
  const dr = clue.direction === 'down' ? 1 : 0;
  const dc = clue.direction === 'across' ? 1 : 0;
  for (let i = 0; i < clue.answer.length; i++) {
    keys.push(cellKey(clue.row + i * dr, clue.col + i * dc));
  }
  return keys;
}

export function buildCrosswordCellMap(
  puzzle: CrosswordPuzzleConfig = DETECTIVE_CROSSWORD
): Map<string, CrosswordCellSpec> {
  const map = new Map<string, CrosswordCellSpec>();

  for (const clue of puzzle.clues) {
    const dr = clue.direction === 'down' ? 1 : 0;
    const dc = clue.direction === 'across' ? 1 : 0;
    for (let i = 0; i < clue.answer.length; i++) {
      const r = clue.row + i * dr;
      const c = clue.col + i * dc;
      const key = cellKey(r, c);
      const existing = map.get(key);
      if (existing) {
        if (i === 0 && existing.clueNumber === null) {
          existing.clueNumber = clue.number;
        }
        if (clue.direction === 'across') existing.acrossClueId = clue.id;
        else existing.downClueId = clue.id;
      } else {
        map.set(key, {
          key,
          row: r,
          col: c,
          solutionChar: clue.answer[i].toUpperCase(),
          clueNumber: i === 0 ? clue.number : null,
          extractionOrder: null,
          acrossClueId: clue.direction === 'across' ? clue.id : null,
          downClueId: clue.direction === 'down' ? clue.id : null,
        });
      }
    }
  }

  for (const slot of puzzle.extractionSlots) {
    const cell = map.get(cellKey(slot.row, slot.col));
    if (cell) {
      cell.extractionOrder = slot.order;
    }
  }

  return map;
}

export function validateCrosswordDefinition(
  puzzle: CrosswordPuzzleConfig = DETECTIVE_CROSSWORD
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const letters = new Map<string, string>();
  const entryIntersections = new Map<string, number>();

  for (const clue of puzzle.clues) {
    entryIntersections.set(clue.id, 0);
    const dr = clue.direction === 'down' ? 1 : 0;
    const dc = clue.direction === 'across' ? 1 : 0;
    for (let i = 0; i < clue.answer.length; i++) {
      const r = clue.row + i * dr;
      const c = clue.col + i * dc;
      if (r < 0 || r >= puzzle.rows || c < 0 || c >= puzzle.cols) {
        errors.push(`Clue ${clue.id} out of bounds at (${r},${c})`);
        continue;
      }
      const key = cellKey(r, c);
      const ch = clue.answer[i].toUpperCase();
      const prev = letters.get(key);
      if (prev && prev !== ch) {
        errors.push(`Intersection mismatch at (${r},${c}): ${prev} vs ${ch} (${clue.id})`);
      } else if (prev) {
        entryIntersections.set(clue.id, (entryIntersections.get(clue.id) ?? 0) + 1);
      }
      letters.set(key, ch);
    }
  }

  // Verify every entry intersects at least one perpendicular entry
  for (const clue of puzzle.clues) {
    const dr = clue.direction === 'down' ? 1 : 0;
    const dc = clue.direction === 'across' ? 1 : 0;
    let touchesOther = false;
    for (let i = 0; i < clue.answer.length; i++) {
      const key = cellKey(clue.row + i * dr, clue.col + i * dc);
      const count = puzzle.clues.filter((other) => getClueCellKeys(other).includes(key)).length;
      if (count > 1) touchesOther = true;
    }
    if (!touchesOther) {
      errors.push(`Clue ${clue.id} is isolated with zero intersections`);
    }
  }

  // Verify extraction slots spell targetLocationPhrase without spaces
  const expectedPhraseCompact = puzzle.targetLocationPhrase.replace(/\s+/g, '').toUpperCase();
  const sortedSlots = [...puzzle.extractionSlots].sort((a, b) => a.order - b.order);
  const extractedFromGrid = sortedSlots
    .map((slot) => letters.get(cellKey(slot.row, slot.col)) ?? '?')
    .join('');

  if (extractedFromGrid !== expectedPhraseCompact) {
    errors.push(
      `Extraction mismatch: got "${extractedFromGrid}", expected "${expectedPhraseCompact}"`
    );
  }

  return { valid: errors.length === 0, errors };
}

export function evaluateCrosswordState(
  entries: Record<string, string>,
  puzzle: CrosswordPuzzleConfig = DETECTIVE_CROSSWORD
): {
  totalCells: number;
  filledCells: number;
  correctCells: number;
  incorrectCellKeys: string[];
  solvedClueIds: string[];
  isComplete: boolean;
} {
  const cellMap = buildCrosswordCellMap(puzzle);
  let filledCells = 0;
  let correctCells = 0;
  const incorrectCellKeys: string[] = [];

  for (const [key, spec] of cellMap.entries()) {
    const typed = (entries[key] || '').trim().toUpperCase();
    if (typed.length === 1) {
      filledCells += 1;
      if (typed === spec.solutionChar) {
        correctCells += 1;
      } else {
        incorrectCellKeys.push(key);
      }
    }
  }

  const solvedClueIds = puzzle.clues
    .filter((clue) => {
      const keys = getClueCellKeys(clue);
      return keys.every((k, idx) => (entries[k] || '').toUpperCase() === clue.answer[idx]);
    })
    .map((c) => c.id);

  const isComplete =
    cellMap.size > 0 &&
    correctCells === cellMap.size &&
    solvedClueIds.length === puzzle.clues.length;

  return {
    totalCells: cellMap.size,
    filledCells,
    correctCells,
    incorrectCellKeys,
    solvedClueIds,
    isComplete,
  };
}

export function extractCrosswordLocationPhrase(
  entries: Record<string, string>,
  puzzle: CrosswordPuzzleConfig = DETECTIVE_CROSSWORD
): {
  letters: { order: number; letter: string; filled: boolean }[];
  decodedPhrase: string;
  isComplete: boolean;
} {
  const sorted = [...puzzle.extractionSlots].sort((a, b) => a.order - b.order);
  const letters = sorted.map((slot) => {
    const ch = (entries[cellKey(slot.row, slot.col)] || '').trim().toUpperCase();
    return {
      order: slot.order,
      letter: ch || '_',
      filled: ch.length === 1,
    };
  });

  const evalRes = evaluateCrosswordState(entries, puzzle);
  const rawCompact = letters.map((l) => l.letter).join('');
  const firstWord = rawCompact.slice(0, puzzle.wordBreakAfterOrder);
  const secondWord = rawCompact.slice(puzzle.wordBreakAfterOrder);

  return {
    letters,
    decodedPhrase: evalRes.isComplete ? `${firstWord} ${secondWord}` : '',
    isComplete: evalRes.isComplete,
  };
}
