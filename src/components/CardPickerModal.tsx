import React, { useEffect, useState } from 'react';
import { X, Eraser } from 'lucide-react';
import {
  CardCode,
  RANKS_DESC,
  SUITS,
  SUIT_NAMES,
  SUIT_SYMBOLS,
  SuitChar,
  getCardSuit,
} from '../lib/pokerEngine';

interface CardPickerModalProps {
  isOpen: boolean;
  slotTitle: string;
  currentCard: CardCode | null;
  usedCardsMap: Map<CardCode, string>; // card -> owner label (e.g. 'Hero', 'Board', 'V1')
  onSelectCard: (card: CardCode | null) => void;
  onClose: () => void;
}

export const CardPickerModal: React.FC<CardPickerModalProps> = ({
  isOpen,
  slotTitle,
  currentCard,
  usedCardsMap,
  onSelectCard,
  onClose,
}) => {
  const [activeSuit, setActiveSuit] = useState<SuitChar>('s');

  useEffect(() => {
    if (isOpen && currentCard) {
      setActiveSuit(getCardSuit(currentCard));
    }
  }, [isOpen, currentCard]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isRedSuit = activeSuit === 'h' || activeSuit === 'd';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={slotTitle}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#121720] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-6 sm:p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="w-10 h-1.5 bg-white/15 rounded-full mx-auto mb-3 sm:hidden" aria-hidden="true" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-100">{slotTitle}</h2>
            <p className="text-xs text-slate-400">Pick suit and rank</p>
          </div>

          <div className="flex items-center gap-2">
            {currentCard && (
              <button
                type="button"
                onClick={() => onSelectCard(null)}
                className="min-h-[44px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card picker"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Suit Selector Tabs */}
        <div className="grid grid-cols-4 gap-2 mb-3" role="tablist" aria-label="Card suit">
          {SUITS.map((suit) => {
            const active = suit === activeSuit;
            const red = suit === 'h' || suit === 'd';
            return (
              <button
                key={suit}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={SUIT_NAMES[suit]}
                onClick={() => setActiveSuit(suit)}
                className={`min-h-[48px] rounded-xl flex items-center justify-center gap-1.5 font-semibold text-sm transition-all active:scale-[0.97] ${
                  active
                    ? 'bg-[#F8FAFC] text-slate-900 shadow-sm'
                    : 'bg-[#1A2230] text-slate-300 hover:bg-[#222C3D] border border-white/[0.06]'
                }`}
              >
                <span className={`text-xl leading-none ${red ? 'text-red-600' : active ? 'text-slate-900' : 'text-slate-200'}`}>
                  {SUIT_SYMBOLS[suit]}
                </span>
                <span className="text-xs hidden xs:inline">{SUIT_NAMES[suit]}</span>
              </button>
            );
          })}
        </div>

        {/* Rank Grid (4 columns for >= 48px touch targets) */}
        <div className="grid grid-cols-4 gap-2">
          {RANKS_DESC.map((rank) => {
            const code = `${rank}${activeSuit}` as CardCode;
            const owner = usedCardsMap.get(code);
            const isCurrent = currentCard === code;
            const isDisabled = Boolean(owner) && !isCurrent;
            const displayRank = rank === 'T' ? '10' : rank;

            return (
              <button
                key={code}
                type="button"
                disabled={isDisabled}
                onClick={() => onSelectCard(code)}
                className={`min-h-[50px] rounded-xl flex flex-col items-center justify-center transition-all active:scale-[0.96] ${
                  isCurrent
                    ? 'bg-emerald-500 text-slate-950 font-bold ring-2 ring-emerald-300'
                    : isDisabled
                      ? 'bg-[#161C26]/60 text-slate-600 cursor-not-allowed border border-white/[0.04]'
                      : 'bg-[#F8FAFC] hover:bg-white text-slate-900 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-1 leading-none">
                  <span
                    className={`font-mono-tabular font-bold text-base ${
                      isCurrent
                        ? 'text-slate-950'
                        : isDisabled
                          ? 'text-slate-600'
                          : isRedSuit
                            ? 'text-red-600'
                            : 'text-slate-900'
                    }`}
                  >
                    {displayRank}
                  </span>
                  <span
                    className={`text-sm leading-none ${
                      isCurrent
                        ? 'text-slate-950'
                        : isDisabled
                          ? 'text-slate-600'
                          : isRedSuit
                            ? 'text-red-600'
                            : 'text-slate-900'
                    }`}
                    aria-hidden="true"
                  >
                    {SUIT_SYMBOLS[activeSuit]}
                  </span>
                </div>
                {isDisabled && owner && (
                  <span className="text-[10px] font-medium text-slate-500 mt-0.5 leading-none">
                    {owner}
                  </span>
                )}
              </button>
            );
          })}

          {/* Clear / Unknown shortcut in the remaining 3-slot row */}
          <button
            type="button"
            onClick={() => onSelectCard(null)}
            className="col-span-3 min-h-[50px] rounded-xl bg-[#1A2230] hover:bg-[#232D3F] border border-white/[0.08] text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
          >
            <Eraser className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <span>Leave Slot Empty</span>
          </button>
        </div>
      </div>
    </div>
  );
};
