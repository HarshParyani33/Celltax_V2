import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Link2,
  ArrowRight,
} from 'lucide-react';
import {
  EVIDENCE_BOARD_CARDS,
  EVIDENCE_CONNECTION_RULES,
} from '../../data/witnessGameData';
import type { EvidenceBoardCard, GameProgressionState } from '../../types/game';
import {
  evaluateEvidenceConnection,
  isBoardCardUnlocked,
} from '../../utils/gameProgression';
import { soundFx } from '../../utils/audio';

interface EvidenceBoardOverlayProps {
  gameState: GameProgressionState;
  onUpdateGameState: (next: GameProgressionState) => void;
  onSolvedProceed: () => void;
  onClose: () => void;
}

export const EvidenceBoardOverlay: React.FC<EvidenceBoardOverlayProps> = ({
  gameState,
  onUpdateGameState,
  onSolvedProceed,
  onClose,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);

  // Dragging string state (percentage coordinates)
  const [draggingFromId, setDraggingFromId] = useState<string | null>(null);
  const [selectedClickId, setSelectedClickId] = useState<string | null>(null);
  const [pointerPct, setPointerPct] = useState<{ x: number; y: number } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'gentle' | 'info';
    message: string;
  } | null>(null);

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

  const getBoardPctCoords = (clientX: number, clientY: number) => {
    if (!boardRef.current) return null;
    const rect = boardRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const tryConnectCards = (cardAId: string, cardBId: string) => {
    if (cardAId === cardBId) return;
    const res = evaluateEvidenceConnection(
      cardAId,
      cardBId,
      EVIDENCE_CONNECTION_RULES,
      gameState
    );

    if (res.status === 'correct' && res.rule) {
      if (res.nextState.puzzleSolved) {
        soundFx.playCelebration();
        setFeedback({
          type: 'success',
          message: `PUZZLE SOLVED! ${res.rule.deductionTitle}: ${res.rule.deductionText}`,
        });
      } else {
        soundFx.playStringConnect();
        setFeedback({
          type: 'success',
          message: `${res.rule.deductionTitle} — ${res.rule.deductionText}`,
        });
      }
      onUpdateGameState(res.nextState);
    } else if (res.status === 'already_connected') {
      setFeedback({
        type: 'info',
        message: 'Those two evidence cards are already linked together.',
      });
    } else {
      soundFx.playGentleError();
      setFeedback({
        type: 'gentle',
        message:
          "Not quite a match — look for a witness statement and a photograph or scrapbook page that share the exact same detail.",
      });
    }
  };

  const handleStartDrag = (e: React.PointerEvent, card: EvidenceBoardCard) => {
    if (!isBoardCardUnlocked(card, gameState)) return;
    e.stopPropagation();
    const coords = getBoardPctCoords(e.clientX, e.clientY);
    setDraggingFromId(card.id);
    if (coords) setPointerPct(coords);
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    if (!draggingFromId) return;
    const coords = getBoardPctCoords(e.clientX, e.clientY);
    if (coords) setPointerPct(coords);
  };

  const handleDropOnCard = (e: React.PointerEvent, targetCard: EvidenceBoardCard) => {
    e.stopPropagation();
    if (!draggingFromId) return;
    if (isBoardCardUnlocked(targetCard, gameState) && draggingFromId !== targetCard.id) {
      tryConnectCards(draggingFromId, targetCard.id);
      setSelectedClickId(null);
    }
    setDraggingFromId(null);
    setPointerPct(null);
  };

  const handleCardClickFallback = (card: EvidenceBoardCard) => {
    const unlocked = isBoardCardUnlocked(card, gameState);
    if (!unlocked) {
      soundFx.playKeypress();
      setFeedback({
        type: 'info',
        message: `Locked Card: ${card.unlockRequirement.hint}`,
      });
      return;
    }

    if (!selectedClickId) {
      soundFx.playKeypress();
      setSelectedClickId(card.id);
      setFeedback({
        type: 'info',
        message: `Selected "${card.title}" — drag or click a matching evidence card to connect them!`,
      });
    } else if (selectedClickId === card.id) {
      setSelectedClickId(null);
    } else {
      tryConnectCards(selectedClickId, card.id);
      setSelectedClickId(null);
    }
  };

  const draggingOriginCard = draggingFromId
    ? EVIDENCE_BOARD_CARDS.find((c) => c.id === draggingFromId)
    : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#2d2016]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Area C Evidence Corkboard"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="w-full max-w-6xl max-h-[94vh] flex flex-col rounded-3xl bg-[#613b25] border-4 border-[#3e2214] shadow-2xl overflow-hidden"
      >
        {/* Top Corkboard Header */}
        <div className="px-5 py-3.5 bg-[#f5ede2] border-b border-[#d8c8b4] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono font-bold text-[#8b3a2b] uppercase flex items-center space-x-2">
              <Link2 className="w-4 h-4 text-[#c23b3b]" />
              <span>AREA C: WALL EVIDENCE BOARD // DRAG STRINGS BETWEEN MATCHING CLUES</span>
            </div>
            <p className="text-xs text-[#6d5b52]">
              Drag from one unlocked pin to another (or click two cards in sequence) to draw evidence threads.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[#fae8e6] border border-[#d99b9b] text-[#8b3a2b] font-mono text-xs font-bold">
              {gameState.completedConnectionIds.length} / {EVIDENCE_CONNECTION_RULES.length} CONNECTIONS
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.playKeypress();
                onClose();
              }}
              className="p-1.5 rounded-full hover:bg-[#e8dcce] text-[#6d5b52] hover:text-[#38261e]"
              aria-label="Close Evidence Board"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`px-5 py-2.5 text-xs font-mono font-semibold flex items-center justify-between ${
              feedback.type === 'success'
                ? 'bg-[#eef3ea] text-[#3b5239] border-b border-[#9caf88]'
                : feedback.type === 'gentle'
                ? 'bg-[#fff3e0] text-[#8b4f2b] border-b border-[#e8b878]'
                : 'bg-[#f5ede2] text-[#6d5b52] border-b border-[#d8c8b4]'
            }`}
          >
            <span className="flex items-center space-x-2">
              {feedback.type === 'success' ? (
                <Sparkles className="w-4 h-4 text-[#d4af37]" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              <span>{feedback.message}</span>
            </span>
            {gameState.puzzleSolved && (
              <button
                type="button"
                onClick={onSolvedProceed}
                className="ml-4 px-4 py-1.5 rounded-full bg-[#8b3a2b] text-[#faf6f0] font-bold flex items-center space-x-1.5 shadow-md shrink-0 animate-pulse"
              >
                <span>TALK TO PARTNER</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Corkboard Interactive Surface */}
        <div
          ref={boardRef}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={() => {
            setDraggingFromId(null);
            setPointerPct(null);
          }}
          className="relative flex-1 min-h-[520px] sm:min-h-[550px] bg-[#c99d6e] overflow-y-auto overflow-x-hidden select-none p-4"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, rgba(255,240,210,0.22), transparent 55%), radial-gradient(#a77b4d 1px, transparent 1px)',
            backgroundSize: '100% 100%, 14px 14px',
          }}
        >
          {/* SVG String Layer */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          >
            {/* Completed Permanent Strings */}
            {EVIDENCE_CONNECTION_RULES.filter((rule) =>
              gameState.completedConnectionIds.includes(rule.id)
            ).map((rule) => {
              const a = EVIDENCE_BOARD_CARDS.find((c) => c.id === rule.cardA);
              const b = EVIDENCE_BOARD_CARDS.find((c) => c.id === rule.cardB);
              if (!a || !b) return null;
              const midX = (a.boardPos.x + b.boardPos.x) / 2;
              const midY = (a.boardPos.y + b.boardPos.y) / 2 + 5;
              return (
                <path
                  key={rule.id}
                  d={`M ${a.boardPos.x} ${a.boardPos.y} Q ${midX} ${midY} ${b.boardPos.x} ${b.boardPos.y}`}
                  fill="none"
                  stroke="#b82929"
                  strokeWidth="0.65"
                  strokeLinecap="round"
                  opacity="0.92"
                />
              );
            })}

            {/* Live Active Drag String */}
            {draggingOriginCard && pointerPct && (
              <line
                x1={draggingOriginCard.boardPos.x}
                y1={draggingOriginCard.boardPos.y}
                x2={pointerPct.x}
                y2={pointerPct.y}
                stroke="#ffe082"
                strokeWidth="0.7"
                strokeDasharray="1.5 1"
              />
            )}
          </svg>

          {/* Pinned Evidence Cards */}
          {EVIDENCE_BOARD_CARDS.map((card) => {
            const unlocked = isBoardCardUnlocked(card, gameState);
            const isConnected = EVIDENCE_CONNECTION_RULES.some(
              (r) =>
                gameState.completedConnectionIds.includes(r.id) &&
                (r.cardA === card.id || r.cardB === card.id)
            );
            const isSelected = selectedClickId === card.id || draggingFromId === card.id;

            return (
              <div
                key={card.id}
                data-card-id={card.id}
                onPointerDown={(e) => handleStartDrag(e, card)}
                onPointerUp={(e) => handleDropOnCard(e, card)}
                onClick={() => handleCardClickFallback(card)}
                style={{
                  left: `${card.boardPos.x}%`,
                  top: `${card.boardPos.y}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-32 sm:w-40 p-2 sm:p-2.5 rounded-lg border-2 shadow-lg transition-all cursor-pointer z-20 ${
                  !unlocked
                    ? 'bg-[#ebe0d2]/85 border-dashed border-[#8a7667] opacity-80'
                    : isSelected
                    ? 'bg-[#fffdf9] border-[#d4af37] ring-4 ring-[#d4af37]/40 scale-105 z-30'
                    : isConnected
                    ? 'bg-[#f4f8f1] border-[#4f772d]'
                    : 'bg-[#fdfbf7] border-[#d8c8b4] hover:border-[#8b3a2b]'
                }`}
              >
                {/* Realistic Colored Pushpin */}
                <div
                  className="w-3.5 h-3.5 rounded-full border border-black/25 shadow-sm mx-auto -mt-4 mb-1"
                  style={{ backgroundColor: unlocked ? card.pinColor : '#8a7667' }}
                />

                <div className="flex items-center justify-between text-[9px] font-mono uppercase mb-1">
                  <span className="font-bold text-[#8b3a2b]">{card.category}</span>
                  {unlocked ? (
                    isConnected ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4f772d]" />
                    ) : (
                      <span className="text-[#d4af37] font-bold">DRAG PIN</span>
                    )
                  ) : (
                    <Lock className="w-3 h-3 text-[#8a7667]" />
                  )}
                </div>

                <div className="font-serif font-bold text-xs text-[#38261e] leading-tight">
                  {card.title}
                </div>

                <p className="font-sans text-[10px] text-[#5c3d2e] mt-1 leading-snug">
                  {unlocked ? card.summary : card.unlockRequirement.hint}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom Deductions Strip & Solve Action */}
        <div className="px-5 py-3 bg-[#fdfbf7] border-t border-[#d8c8b4] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span className="text-[#8a7667] font-bold">DEDUCTIONS:</span>
            {EVIDENCE_CONNECTION_RULES.map((rule, i) => {
              const solved = gameState.completedConnectionIds.includes(rule.id);
              return (
                <span
                  key={rule.id}
                  className={`px-2.5 py-0.5 rounded-full border ${
                    solved
                      ? 'bg-[#eef3ea] border-[#9caf88] text-[#3b5239] font-bold'
                      : 'bg-[#f5ede2] border-[#e4d8c8] text-[#8a7667]'
                  }`}
                >
                  {solved ? `✓ #${i + 1}: ${rule.deductionTitle.replace(/Deduction \d+: /, '')}` : `? Link #${i + 1}`}
                </span>
              );
            })}
          </div>

          {gameState.puzzleSolved ? (
            <button
              type="button"
              onClick={onSolvedProceed}
              className="px-6 py-2 rounded-full bg-[#8b3a2b] hover:bg-[#722f22] text-[#faf6f0] font-mono text-xs font-bold uppercase tracking-wider flex items-center space-x-2 shadow-md"
            >
              <Sparkles className="w-4 h-4 text-[#d4af37]" />
              <span>CONTINUE STORY</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-full bg-[#f5ede2] border border-[#d8c8b4] text-[#38261e] font-mono text-xs font-bold"
            >
              KEEP EXPLORING ROOM
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
