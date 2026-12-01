import React from 'react';
import { Html } from '@react-three/drei';
import { Character } from './Character';
import type { WitnessData } from '../../types/game';

interface WitnessNPCProps {
  witness: WitnessData;
  isNear: boolean;
  isTalking: boolean;
  isInterviewed: boolean;
  showLabel?: boolean;
  onSelect: (witness: WitnessData) => void;
}

export const WitnessNPC: React.FC<WitnessNPCProps> = ({
  witness,
  isNear,
  isTalking,
  isInterviewed,
  showLabel = true,
  onSelect,
}) => {
  return (
    <group position={witness.position} name={witness.id}>
      <Character
        modelPath={witness.modelUrl}
        position={[0, 0, 0]}
        rotation={[0, witness.rotation, 0]}
        animationState={isTalking ? 'talk' : isNear ? 'wave' : 'idle'}
        name={witness.displayName}
        role={witness.relationship}
        isHighlighted={isNear || isTalking}
        onClick={() => onSelect(witness)}
      />

      {/* Overhead Floating Nameplate & Status Badge */}
      {showLabel && (
        <Html
          position={[0, 2.32, 0]}
          center
          zIndexRange={[10, 0]}
        >
          <button
            type="button"
            onClick={() => onSelect(witness)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-mono tracking-wide transition-all whitespace-nowrap shadow-md flex items-center space-x-1.5 cursor-pointer ${isNear || isTalking
              ? 'bg-[#8b3a2b] text-[#faf6f0] border-2 border-[#d4af37] scale-110'
              : isInterviewed
                ? 'bg-[#eef3ea]/95 text-[#3b5239] border border-[#9caf88] hover:bg-[#8b3a2b] hover:text-[#faf6f0]'
                : 'bg-[#fdfbf7]/95 text-[#38261e] border border-[#d8c8b4] hover:bg-[#8b3a2b] hover:text-[#faf6f0]'
              }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: isInterviewed ? '#4f772d' : witness.accentColor }}
            />
            <span className="font-bold">
              W0{witness.index}: {witness.shortName}
            </span>
            {isInterviewed && !isNear && (
              <span className="text-[10px] font-bold text-[#4f772d]">✓</span>
            )}
            {isNear && (
              <span className="bg-[#d4af37] text-[#38261e] text-[9px] px-1.5 py-0.5 rounded font-black">
                [E]
              </span>
            )}
          </button>
        </Html>
      )}
    </group>
  );
};
