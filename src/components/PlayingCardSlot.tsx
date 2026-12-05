import React from 'react';
import { CardCode, SUIT_SYMBOLS, getCardRank, getCardSuit } from '../lib/pokerEngine';

interface PlayingCardSlotProps {
  card: CardCode | null;
  label?: string;
  isSelected?: boolean;
  compact?: boolean;
  onClick: () => void;
}

export const PlayingCardSlot: React.FC<PlayingCardSlotProps> = ({
  card,
  label,
  isSelected = false,
  compact = false,
  onClick,
}) => {
  if (!card) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label ? `Select ${label}` : 'Select card'}
        className={`group relative flex flex-col items-center justify-center rounded-xl border border-dashed transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
          compact
            ? 'h-12 min-w-[44px] w-full bg-[#161C26] border-white/15 hover:border-white/30'
            : 'h-[74px] sm:h-[82px] w-full min-w-[44px] bg-[#161C26] border-white/15 hover:border-white/30'
        } ${isSelected ? 'ring-2 ring-emerald-400 border-emerald-400/60 bg-emerald-950/20' : ''}`}
      >
        <span className={`font-semibold text-slate-400 group-hover:text-slate-200 ${compact ? 'text-xs' : 'text-sm'}`}>
          ?
        </span>
        {label && !compact && (
          <span className="mt-0.5 text-[10px] font-medium text-slate-500 group-hover:text-slate-400 leading-none">
            {label}
          </span>
        )}
      </button>
    );
  }

  const rank = getCardRank(card);
  const suit = getCardSuit(card);
  const displayRank = rank === 'T' ? '10' : rank;
  const suitSymbol = SUIT_SYMBOLS[suit];
  const isRed = suit === 'h' || suit === 'd';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label ? `${label}: ` : ''}${displayRank} of ${suit}`}
      className={`relative flex flex-col items-center justify-between rounded-xl bg-[#F8FAFC] shadow-sm transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
        compact
          ? 'h-12 min-w-[44px] w-full px-1.5 py-1'
          : 'h-[74px] sm:h-[82px] w-full min-w-[44px] px-1.5 py-1.5'
      } ${isSelected ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#121720]' : 'ring-1 ring-white/20'}`}
    >
      <div className={`w-full flex items-center justify-between leading-none ${isRed ? 'text-red-600' : 'text-slate-900'}`}>
        <span className={`font-mono-tabular font-bold tracking-tighter ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
          {displayRank}
        </span>
        {compact && (
          <span className="text-xs leading-none" aria-hidden="true">
            {suitSymbol}
          </span>
        )}
      </div>

      {!compact && (
        <div
          className={`flex-1 flex items-center justify-center leading-none ${
            isRed ? 'text-red-600' : 'text-slate-900'
          }`}
          aria-hidden="true"
        >
          <span className="text-2xl sm:text-[26px] leading-none">{suitSymbol}</span>
        </div>
      )}

      {!compact && label && (
        <span className="text-[9px] font-semibold text-slate-400 leading-none">
          {label}
        </span>
      )}
    </button>
  );
};
