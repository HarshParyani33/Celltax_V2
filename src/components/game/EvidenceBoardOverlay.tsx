import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  CheckSquare,
  BookOpen,
  Newspaper,
  MapPin,
} from 'lucide-react';
import {
  DETECTIVE_CROSSWORD,
  buildCrosswordCellMap,
  cellKey,
  evaluateCrosswordState,
  extractCrosswordLocationPhrase,
  getClueCellKeys,
} from '../../data/crosswordData';
import type { CrosswordDirection, GameProgressionState } from '../../types/game';
import { canAccessFinalReveal } from '../../utils/gameProgression';
import { soundFx } from '../../utils/audio';

interface EvidenceBoardOverlayProps {
  gameState: GameProgressionState;
  onUpdateGameState: (next: GameProgressionState) => void;
  onSolvedProceed: () => void;
  onOpenScrapbook?: () => void;
  onClose: () => void;
}

export const EvidenceBoardOverlay: React.FC<EvidenceBoardOverlayProps> = ({
  gameState,
  onUpdateGameState,
  onSolvedProceed,
  onOpenScrapbook,
  onClose,
}) => {
  const puzzle = DETECTIVE_CROSSWORD;
  const cellMap = useMemo(() => buildCrosswordCellMap(puzzle), [puzzle]);

  const acrossClues = useMemo(
    () => puzzle.clues.filter((c) => c.direction === 'across').sort((a, b) => a.number - b.number),
    [puzzle]
  );
  const downClues = useMemo(
    () => puzzle.clues.filter((c) => c.direction === 'down').sort((a, b) => a.number - b.number),
    [puzzle]
  );

  const entries = gameState.crosswordEntries ?? {};

  // Active cursor & direction
  const [selectedKey, setSelectedKey] = useState<string>(() => cellKey(4, 4));
  const [direction, setDirection] = useState<CrosswordDirection>('across');
  const [checkedMarks, setCheckedMarks] = useState<Record<string, 'correct' | 'incorrect'>>({});
  const [showContextHint, setShowContextHint] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'gentle' | 'info';
    message: string;
  } | null>(null);

  const mobileInputRef = useRef<HTMLInputElement>(null);

  const evalState = useMemo(() => evaluateCrosswordState(entries, puzzle), [entries, puzzle]);
  const extraction = useMemo(
    () => extractCrosswordLocationPhrase(entries, puzzle),
    [entries, puzzle]
  );

  // Sync puzzleSolved into gameState cleanly whenever crossword becomes complete
  useEffect(() => {
    if (evalState.isComplete && !gameState.puzzleSolved) {
      soundFx.playCelebration();
      onUpdateGameState({
        ...gameState,
        puzzleSolved: true,
        completedConnectionIds: puzzle.clues.map((c) => c.id),
      });
      setFeedback({
        type: 'success',
        message: `CROSSWORD SOLVED! Extracted destination: ${extraction.decodedPhrase}`,
      });
    }
  }, [evalState.isComplete, gameState, onUpdateGameState, puzzle.clues, extraction.decodedPhrase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundFx.playKeypress();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeCell = cellMap.get(selectedKey) ?? cellMap.get(cellKey(4, 4))!;
  const activeClueId =
    direction === 'across'
      ? activeCell?.acrossClueId ?? activeCell?.downClueId
      : activeCell?.downClueId ?? activeCell?.acrossClueId;

  const activeClue = useMemo(
    () => puzzle.clues.find((c) => c.id === activeClueId) ?? puzzle.clues[0],
    [puzzle.clues, activeClueId]
  );

  const activeWordKeys = useMemo(
    () => new Set(activeClue ? getClueCellKeys(activeClue) : []),
    [activeClue]
  );

  const focusMobileInput = () => {
    window.setTimeout(() => {
      mobileInputRef.current?.focus({ preventScroll: true });
    }, 0);
  };

  const handleSelectCell = (key: string) => {
    const spec = cellMap.get(key);
    if (!spec) return;
    soundFx.playKeypress();

    if (key === selectedKey) {
      if (spec.acrossClueId && spec.downClueId) {
        setDirection((d) => (d === 'across' ? 'down' : 'across'));
      }
    } else {
      setSelectedKey(key);
      if (direction === 'across' && !spec.acrossClueId && spec.downClueId) {
        setDirection('down');
      } else if (direction === 'down' && !spec.downClueId && spec.acrossClueId) {
        setDirection('across');
      }
    }
    setShowContextHint(false);
    focusMobileInput();
  };

  const handleSelectClue = (clueId: string) => {
    const clue = puzzle.clues.find((c) => c.id === clueId);
    if (!clue) return;
    soundFx.playKeypress();
    setDirection(clue.direction);
    setSelectedKey(cellKey(clue.row, clue.col));
    setShowContextHint(false);
    focusMobileInput();
  };

  const updateCellLetter = useCallback(
    (key: string, rawLetter: string) => {
      const clean = rawLetter.replace(/[^a-zA-Z]/g, '').slice(-1).toUpperCase();
      const nextEntries = { ...entries };
      if (clean) {
        nextEntries[key] = clean;
      } else {
        delete nextEntries[key];
      }
      // Clear previous check mark on edited cell
      setCheckedMarks((prev) => {
        if (!prev[key]) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      onUpdateGameState({
        ...gameState,
        crosswordEntries: nextEntries,
      });
    },
    [entries, gameState, onUpdateGameState]
  );

  const moveInActiveWord = useCallback(
    (deltaIndex: number) => {
      if (!activeClue) return;
      const keys = getClueCellKeys(activeClue);
      const curIdx = keys.indexOf(selectedKey);
      if (curIdx < 0) return;
      const nextIdx = Math.max(0, Math.min(keys.length - 1, curIdx + deltaIndex));
      setSelectedKey(keys[nextIdx]);
    },
    [activeClue, selectedKey]
  );

  const moveGridArrow = useCallback(
    (dr: number, dc: number) => {
      if (!activeCell) return;
      let r = activeCell.row + dr;
      let c = activeCell.col + dc;
      while (r >= 0 && r < puzzle.rows && c >= 0 && c < puzzle.cols) {
        const k = cellKey(r, c);
        if (cellMap.has(k)) {
          setSelectedKey(k);
          if (dr !== 0 && cellMap.get(k)?.downClueId) setDirection('down');
          if (dc !== 0 && cellMap.get(k)?.acrossClueId) setDirection('across');
          return;
        }
        r += dr;
        c += dc;
      }
    },
    [activeCell, cellMap, puzzle.rows, puzzle.cols]
  );

  const handleKeyInput = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      moveGridArrow(0, 1);
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      moveGridArrow(0, -1);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveGridArrow(1, 0);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveGridArrow(-1, 0);
      return;
    }
    if (e.key === 'Tab' || e.key === ' ') {
      e.preventDefault();
      if (activeCell?.acrossClueId && activeCell?.downClueId) {
        setDirection((d) => (d === 'across' ? 'down' : 'across'));
      }
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      soundFx.playKeypress();
      if (entries[selectedKey]) {
        updateCellLetter(selectedKey, '');
      } else if (activeClue) {
        const keys = getClueCellKeys(activeClue);
        const curIdx = keys.indexOf(selectedKey);
        if (curIdx > 0) {
          const prevKey = keys[curIdx - 1];
          setSelectedKey(prevKey);
          updateCellLetter(prevKey, '');
        }
      }
      return;
    }
    if (/^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      soundFx.playKeypress();
      updateCellLetter(selectedKey, e.key);
      moveInActiveWord(1);
    }
  };

  const handleCheckAnswers = () => {
    const marks: Record<string, 'correct' | 'incorrect'> = {};
    for (const [key, spec] of cellMap.entries()) {
      const val = (entries[key] || '').trim().toUpperCase();
      if (val.length === 1) {
        marks[key] = val === spec.solutionChar ? 'correct' : 'incorrect';
      }
    }
    setCheckedMarks(marks);

    if (evalState.isComplete) {
      soundFx.playCelebration();
      setFeedback({
        type: 'success',
        message: `All ${puzzle.clues.length} clues solved! Final location decoded: ${extraction.decodedPhrase}`,
      });
    } else if (evalState.incorrectCellKeys.length > 0) {
      soundFx.playGentleError();
      setFeedback({
        type: 'gentle',
        message: `${evalState.incorrectCellKeys.length} filled letter${
          evalState.incorrectCellKeys.length === 1 ? '' : 's'
        } don't match yet (highlighted softly). Keep going—no answers spoiled!`,
      });
    } else {
      soundFx.playInspect();
      setFeedback({
        type: 'info',
        message: `${evalState.correctCells} / ${evalState.totalCells} letters look right so far (${evalState.solvedClueIds.length} / ${puzzle.clues.length} clues complete).`,
      });
    }
  };

  const handleRevealSingleLetter = () => {
    if (!activeCell) return;
    soundFx.playInspect();
    const nextEntries = {
      ...entries,
      [activeCell.key]: activeCell.solutionChar,
    };
    setCheckedMarks((prev) => ({ ...prev, [activeCell.key]: 'correct' }));
    onUpdateGameState({
      ...gameState,
      crosswordEntries: nextEntries,
    });
    setFeedback({
      type: 'info',
      message: `Hint used: revealed 1 letter (${activeCell.solutionChar}) at the selected cell.`,
    });
    moveInActiveWord(1);
    focusMobileInput();
  };

  const handleResetCrossword = () => {
    soundFx.playKeypress();
    setCheckedMarks({});
    setShowContextHint(false);
    setFeedback({
      type: 'info',
      message: 'Crossword cleared. Revisit the witness dossiers or scrapbook anytime for clues.',
    });
    onUpdateGameState({
      ...gameState,
      crosswordEntries: {},
      completedConnectionIds: [],
      puzzleSolved: false,
    });
    focusMobileInput();
  };

  const readyToProceed = canAccessFinalReveal({
    ...gameState,
    puzzleSolved: gameState.puzzleSolved || evalState.isComplete,
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#241911]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Detective Crossword Evidence Board"
      onKeyDown={handleKeyInput}
    >
      {/* Hidden input for mobile virtual keyboard entry */}
      <input
        ref={mobileInputRef}
        type="text"
        value=""
        onChange={(e) => {
          const ch = e.target.value.replace(/[^a-zA-Z]/g, '').slice(-1);
          if (ch) {
            soundFx.playKeypress();
            updateCellLetter(selectedKey, ch);
            moveInActiveWord(1);
          }
        }}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Crossword letter input"
        className="sr-only"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-6xl max-h-[95vh] flex flex-col rounded-3xl bg-[#f7f1e3] texture-paper border-4 border-[#3a281c] shadow-2xl overflow-hidden text-[#2d2016]"
      >
        {/* Vintage Newspaper Masthead */}
        <div className="px-4 sm:px-6 py-3 bg-[#efe4ce] border-b-2 border-[#2d2016] flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center space-x-2 text-[11px] font-mono font-bold text-[#8b3a2b] uppercase tracking-wider">
              <Newspaper className="w-4 h-4" />
              <span>{puzzle.title}</span>
            </div>
            <p className="text-xs font-serif italic text-[#5c4838]">
              Recall the six witness interviews to fill the crossword and decode the missing girl&apos;s location.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#fffdf8] border border-[#3a281c]/40 font-mono text-[11px] font-bold text-[#2d2016]">
              {evalState.solvedClueIds.length} / {puzzle.clues.length} CLUES •{' '}
              {evalState.filledCells} / {evalState.totalCells} LETTERS
            </span>

            {onOpenScrapbook && (
              <button
                type="button"
                onClick={() => {
                  soundFx.playPageTurn();
                  onOpenScrapbook();
                }}
                className="px-3 py-1.5 rounded-full bg-[#f5ede2] hover:bg-[#e8d9c5] border border-[#c5a059] text-[#38261e] font-mono text-[11px] font-bold flex items-center space-x-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#8b3a2b]" />
                <span>SCRAPBOOK</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onClose();
              }}
              aria-label="Close Crossword"
              className="p-1.5 rounded-full hover:bg-[#dfcfb5] text-[#5c4838] hover:text-[#2d2016]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback / Validation Banner */}
        {feedback && (
          <div
            className={`px-4 sm:px-6 py-2 text-xs font-mono font-semibold flex items-center justify-between border-b ${
              feedback.type === 'success'
                ? 'bg-[#e7f1e3] text-[#2f4b28] border-[#9caf88]'
                : feedback.type === 'gentle'
                ? 'bg-[#fceae8] text-[#8b3a2b] border-[#e0a8a3]'
                : 'bg-[#f5ebd6] text-[#5c4838] border-[#d8c8b4]'
            }`}
          >
            <span className="flex items-center space-x-2">
              {feedback.type === 'success' ? (
                <Sparkles className="w-4 h-4 text-[#b8860b] shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </span>
          </div>
        )}

        {/* Main Workspace: Grid + Across/Down Clue Columns */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Left/Center Column: Active Clue Banner + Grid + Toolbar */}
          <div className="lg:col-span-7 flex flex-col items-center space-y-3">
            {/* Active Selected Clue Bar */}
            {activeClue && (
              <div className="w-full p-3 rounded-2xl bg-[#fffdf8] border-2 border-[#3a281c]/75 shadow-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono font-bold text-[#8b3a2b] uppercase">
                  <span>
                    ACTIVE CLUE: {activeClue.number} {activeClue.direction} ({activeClue.answer.length}{' '}
                    LETTERS) • WITNESS: {activeClue.witnessShortName}
                  </span>
                  <span className="text-[#6d5b52]">CLICK CELL AGAIN OR PRESS SPACE TO FLIP DIR</span>
                </div>
                <p className="font-serif text-sm sm:text-base font-semibold text-[#2d2016]">
                  {activeClue.clue}
                </p>
                {showContextHint && (
                  <p className="text-xs font-mono text-[#7c5319] bg-[#fdf4df] px-2.5 py-1 rounded-lg border border-[#d4af37]/60">
                    Hint: {activeClue.hint}
                  </p>
                )}
              </div>
            )}

            {/* 15 x 14 Newspaper Crossword Grid */}
            <div
              className="p-2 sm:p-2.5 bg-[#2d2016] rounded-xl shadow-xl border-2 border-[#1e150e] overflow-x-auto max-w-full"
              onClick={focusMobileInput}
            >
              <div
                className="grid gap-[2px]"
                style={{
                  gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: puzzle.rows }).map((_, r) =>
                  Array.from({ length: puzzle.cols }).map((__, c) => {
                    const key = cellKey(r, c);
                    const spec = cellMap.get(key);
                    if (!spec) {
                      return (
                        <div
                          key={key}
                          className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 bg-[#241a13] rounded-[2px]"
                        />
                      );
                    }

                    const isSelected = key === selectedKey;
                    const isInActiveWord = activeWordKeys.has(key);
                    const val = entries[key] || '';
                    const mark = checkedMarks[key];
                    const isExtraction = spec.extractionOrder !== null;
                    const highlightExtraction = evalState.isComplete && isExtraction;

                    let bgClass = 'bg-[#fffdf8] text-[#1f160f]';
                    if (highlightExtraction) {
                      bgClass =
                        'bg-[#f6d365] text-[#2d2016] ring-2 ring-[#b8860b] animate-pulse';
                    } else if (isSelected) {
                      bgClass = 'bg-[#f8de9c] text-[#1f160f] ring-2 ring-[#8b3a2b] z-10';
                    } else if (mark === 'correct') {
                      bgClass = 'bg-[#e6f2e2] text-[#284722]';
                    } else if (mark === 'incorrect') {
                      bgClass = 'bg-[#fbe0de] text-[#8b3a2b]';
                    } else if (isInActiveWord) {
                      bgClass = 'bg-[#fdf1d6] text-[#1f160f]';
                    }

                    return (
                      <button
                        key={key}
                        type="button"
                        data-cell-key={key}
                        onClick={() => handleSelectCell(key)}
                        aria-label={`Row ${r + 1} Column ${c + 1}${
                          spec.clueNumber ? `, Clue ${spec.clueNumber}` : ''
                        }${val ? `, Letter ${val}` : ''}`}
                        className={`relative w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 rounded-[2px] font-mono font-bold text-xs sm:text-sm md:text-base flex items-center justify-center select-none transition-colors ${bgClass}`}
                      >
                        {spec.clueNumber !== null && (
                          <span className="absolute top-[1px] left-[2px] text-[7px] sm:text-[8px] leading-none font-bold text-[#5c4838]">
                            {spec.clueNumber}
                          </span>
                        )}
                        <span>{val}</span>
                        {spec.extractionOrder !== null && (
                          <span
                            className={`absolute bottom-[1px] right-[1px] w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full text-[7px] sm:text-[8px] leading-none font-black flex items-center justify-center border ${
                              highlightExtraction
                                ? 'bg-[#8b3a2b] text-[#faf6f0] border-[#faf6f0]'
                                : 'bg-[#fff3cf] text-[#8b3a2b] border-[#d4af37]'
                            }`}
                            title={`Extraction Letter #${spec.extractionOrder}`}
                          >
                            {spec.extractionOrder}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Action Toolbar: Check Answers, Context Hint, Reveal 1 Letter, Reset */}
            <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCheckAnswers}
                className="px-4 py-2 rounded-full bg-[#3b5239] hover:bg-[#2d402b] text-[#faf6f0] font-mono text-xs font-bold flex items-center space-x-1.5 shadow-sm"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>CHECK ANSWERS</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFx.playKeypress();
                  setShowContextHint((h) => !h);
                }}
                className="px-3.5 py-2 rounded-full bg-[#fffdf8] hover:bg-[#f5ebd6] border border-[#c5a059] text-[#38261e] font-mono text-xs font-bold flex items-center space-x-1.5"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#c5a059]" />
                <span>{showContextHint ? 'HIDE HINT' : 'CLUE HINT'}</span>
              </button>

              <button
                type="button"
                onClick={handleRevealSingleLetter}
                className="px-3.5 py-2 rounded-full bg-[#fffdf8] hover:bg-[#f5ebd6] border border-[#d8c8b4] text-[#38261e] font-mono text-xs font-bold"
              >
                REVEAL 1 LETTER
              </button>

              <button
                type="button"
                onClick={handleResetCrossword}
                className="px-3.5 py-2 rounded-full bg-[#fae8e6] hover:bg-[#f2d3cf] border border-[#d99b9b] text-[#8b3a2b] font-mono text-xs font-bold flex items-center space-x-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>RESET</span>
              </button>
            </div>
          </div>

          {/* Right Column: Across & Down Clues */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            {/* ACROSS */}
            <div className="p-3.5 rounded-2xl bg-[#fffdf8] border border-[#3a281c]/35 space-y-2">
              <div className="text-xs font-mono font-black text-[#8b3a2b] uppercase border-b border-[#e4d8c8] pb-1">
                ACROSS CLUES
              </div>
              <div className="space-y-1.5">
                {acrossClues.map((clue) => {
                  const isSolved = evalState.solvedClueIds.includes(clue.id);
                  const isActive = activeClue?.id === clue.id;
                  return (
                    <button
                      key={clue.id}
                      type="button"
                      onClick={() => handleSelectClue(clue.id)}
                      className={`w-full text-left p-2 rounded-xl border transition-all text-xs ${
                        isActive
                          ? 'bg-[#fdf1d6] border-[#c5a059] shadow-xs'
                          : isSolved
                          ? 'bg-[#eef3ea]/70 border-[#9caf88]/70'
                          : 'bg-transparent border-transparent hover:bg-[#f5ede2]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold text-[#8b3a2b]">
                        <span>
                          {clue.number} ACROSS ({clue.answer.length}) • {clue.witnessShortName}
                        </span>
                        {isSolved && <CheckCircle2 className="w-3.5 h-3.5 text-[#4f772d]" />}
                      </div>
                      <p className="font-serif text-xs sm:text-[13px] text-[#2d2016] mt-0.5 leading-snug">
                        {clue.clue}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* DOWN */}
            <div className="p-3.5 rounded-2xl bg-[#fffdf8] border border-[#3a281c]/35 space-y-2">
              <div className="text-xs font-mono font-black text-[#8b3a2b] uppercase border-b border-[#e4d8c8] pb-1">
                DOWN CLUES
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {downClues.map((clue) => {
                  const isSolved = evalState.solvedClueIds.includes(clue.id);
                  const isActive = activeClue?.id === clue.id;
                  return (
                    <button
                      key={clue.id}
                      type="button"
                      onClick={() => handleSelectClue(clue.id)}
                      className={`w-full text-left p-2 rounded-xl border transition-all text-xs ${
                        isActive
                          ? 'bg-[#fdf1d6] border-[#c5a059] shadow-xs'
                          : isSolved
                          ? 'bg-[#eef3ea]/70 border-[#9caf88]/70'
                          : 'bg-transparent border-transparent hover:bg-[#f5ede2]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold text-[#8b3a2b]">
                        <span>
                          {clue.number} DOWN ({clue.answer.length}) • {clue.witnessShortName}
                        </span>
                        {isSolved && <CheckCircle2 className="w-3.5 h-3.5 text-[#4f772d]" />}
                      </div>
                      <p className="font-serif text-xs sm:text-[13px] text-[#2d2016] mt-0.5 leading-snug">
                        {clue.clue}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Highlighted Letter Extraction & Final Location Reveal Strip */}
        <div className="px-4 sm:px-6 py-3 bg-[#efe4ce] border-t-2 border-[#2d2016] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[10px] font-mono font-bold text-[#5c4838] uppercase flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#8b3a2b]" />
              <span>
                {extraction.isComplete
                  ? 'DECODED LAST KNOWN LOCATION:'
                  : 'EXTRACTED LOCATION LETTERS (SOLVE ALL CLUES TO REVEAL):'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {extraction.letters.map((slot, idx) => (
                <React.Fragment key={slot.order}>
                  {idx === puzzle.wordBreakAfterOrder && <span className="w-2.5" />}
                  <motion.div
                    initial={false}
                    animate={
                      extraction.isComplete
                        ? { scale: [1, 1.15, 1], y: [0, -3, 0] }
                        : { scale: 1, y: 0 }
                    }
                    transition={{ delay: idx * 0.045, duration: 0.35 }}
                    className={`w-6 h-7 sm:w-7 sm:h-8 rounded border flex flex-col items-center justify-center font-mono font-black text-xs sm:text-sm ${
                      extraction.isComplete
                        ? 'bg-[#f6d365] border-[#8b3a2b] text-[#2d2016] shadow-sm'
                        : 'bg-[#fffdf8] border-[#c5a059]/60 text-[#8a7667]'
                    }`}
                  >
                    <span>{extraction.isComplete ? slot.letter : '?'}</span>
                    <span className="text-[7px] leading-none font-normal opacity-75">
                      {slot.order}
                    </span>
                  </motion.div>
                </React.Fragment>
              ))}

              {extraction.isComplete && (
                <span className="ml-2 px-2.5 py-1 rounded border-2 border-[#8b3a2b] bg-[#fae8e6] text-[#8b3a2b] font-mono text-[10px] font-black tracking-widest uppercase -rotate-2 shadow-xs">
                  CASE SOLVED • {extraction.decodedPhrase}
                </span>
              )}
            </div>
          </div>

          {extraction.isComplete ? (
            readyToProceed ? (
              <button
                type="button"
                onClick={onSolvedProceed}
                className="px-5 py-2.5 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-md"
              >
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
                <span>PROCEED WITH PARTNER</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="text-xs font-mono font-bold text-[#8b3a2b]">
                Location decoded! Interview all 6 witnesses ({gameState.interviewedWitnessIds.length}/6) to head out.
              </div>
            )
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-[#fffdf8] hover:bg-[#f5ede2] border border-[#3a281c]/40 text-[#2d2016] font-mono text-xs font-bold"
            >
              KEEP EXPLORING ROOM
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
