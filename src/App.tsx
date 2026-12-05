import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  RefreshCw,
  Minus,
  Plus,
  Users,
  Heart,
  Layers,
  Eraser,
  WifiOff,
} from 'lucide-react';
import {
  CardCode,
  VillainInput,
  VillainRangePreset,
  VILLAIN_RANGE_META,
  analyzeHandStrengthAndOuts,
  SimulationResult,
} from './lib/pokerEngine';
import type {
  WorkerRequestMessage,
  WorkerResponseMessage,
} from './workers/monteCarlo.worker';
import { PlayingCardSlot } from './components/PlayingCardSlot';
import { CardPickerModal } from './components/CardPickerModal';
import { ScreenshotScanner, ScannedHandResult } from './components/ScreenshotScanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { useOnlineStatus } from './hooks/useOnlineStatus';

type PickerTarget =
  | { group: 'hero'; index: 0 | 1 }
  | { group: 'board'; index: 0 | 1 | 2 | 3 | 4 }
  | { group: 'villain'; villainIndex: number; cardIndex: 0 | 1 };

const MAX_VILLAINS = 8;
const SIMULATION_ITERATIONS = 25000;

const RANGE_CYCLE_ORDER: VillainRangePreset[] = ['random', 'loose', 'tight'];

function createDefaultVillains(): VillainInput[] {
  return Array.from({ length: MAX_VILLAINS }, () => ({
    cards: [null, null],
    range: 'random',
  }));
}

function getStreetLabel(boardCount: number): string {
  if (boardCount === 0) return 'Preflop';
  if (boardCount <= 3) return 'Flop';
  if (boardCount === 4) return 'Turn';
  return 'River';
}

function parseNumericInput(val: string): number {
  const cleaned = val.replace(/[^0-9.]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function App() {
  // Default realistic Flop scenario so calculations & verdict are immediately alive on load
  const [heroCards, setHeroCards] = useState<[CardCode | null, CardCode | null]>(['As', 'Ks']);
  const [boardCards, setBoardCards] = useState<
    [CardCode | null, CardCode | null, CardCode | null, CardCode | null, CardCode | null]
  >(['Qs', '9s', '4d', null, null]);
  const [opponentsCount, setOpponentsCount] = useState<number>(2);
  const [villains, setVillains] = useState<VillainInput[]>(createDefaultVillains);

  const [potInput, setPotInput] = useState<string>('100');
  const [callInput, setCallInput] = useState<string>('35');

  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [simSeed, setSimSeed] = useState<number>(0);

  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const isOnline = useOnlineStatus();

  const workerRef = useRef<Worker | null>(null);
  const latestRequestIdRef = useRef<number>(0);

  const activeBoard = useMemo(
    () => boardCards.filter((c): c is CardCode => c !== null),
    [boardCards]
  );

  const activeVillains = useMemo(
    () => villains.slice(0, opponentsCount),
    [villains, opponentsCount]
  );

  const usedCardsMap = useMemo(() => {
    const map = new Map<CardCode, string>();
    heroCards.forEach((c) => {
      if (c) map.set(c, 'Hero');
    });
    boardCards.forEach((c) => {
      if (c) map.set(c, 'Board');
    });
    activeVillains.forEach((v, idx) => {
      v.cards.forEach((c) => {
        if (c) map.set(c, `V${idx + 1}`);
      });
    });
    return map;
  }, [heroCards, boardCards, activeVillains]);

  // Initialize asynchronous Web Worker once on mount
  useEffect(() => {
    const worker = new Worker(
      new URL('./workers/monteCarlo.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (event: MessageEvent<WorkerResponseMessage>) => {
      const { requestId, result } = event.data;
      if (requestId === latestRequestIdRef.current) {
        setSimResult(result);
        setIsSimulating(false);
      }
    };

    worker.onerror = (err) => {
      console.error('Monte Carlo worker error:', err);
      setIsSimulating(false);
    };

    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Dispatch 25,000-iteration Monte Carlo run to Web Worker on state changes
  useEffect(() => {
    if (!heroCards[0] || !heroCards[1]) {
      latestRequestIdRef.current += 1;
      setSimResult(null);
      setIsSimulating(false);
      return;
    }

    const worker = workerRef.current;
    if (!worker) return;

    const requestId = ++latestRequestIdRef.current;
    setIsSimulating(true);

    const payload: WorkerRequestMessage = {
      requestId,
      input: {
        heroCards: [heroCards[0], heroCards[1]],
        boardCards: activeBoard,
        villains: activeVillains,
        iterations: SIMULATION_ITERATIONS,
      },
    };
    worker.postMessage(payload);
  }, [heroCards, activeBoard, activeVillains, simSeed]);

  const handAnalysis = useMemo(() => {
    const knownVillainCards = activeVillains
      .flatMap((v) => v.cards)
      .filter((c): c is CardCode => c !== null);
    return analyzeHandStrengthAndOuts(heroCards, activeBoard, knownVillainCards);
  }, [heroCards, activeBoard, activeVillains]);

  const currentPot = useMemo(() => parseNumericInput(potInput), [potInput]);
  const amountToCall = useMemo(() => parseNumericInput(callInput), [callInput]);

  const requiredEquityPct = useMemo(() => {
    if (amountToCall <= 0) return 0;
    const totalPotAfterCall = currentPot + amountToCall;
    if (totalPotAfterCall <= 0) return 0;
    return (amountToCall / totalPotAfterCall) * 100;
  }, [currentPot, amountToCall]);

  const handleScanComplete = useCallback((result: ScannedHandResult) => {
    setHeroCards([result.heroCards[0] ?? null, result.heroCards[1] ?? null]);

    const nextBoard: [
      CardCode | null,
      CardCode | null,
      CardCode | null,
      CardCode | null,
      CardCode | null,
    ] = [
      result.boardCards[0] ?? null,
      result.boardCards[1] ?? null,
      result.boardCards[2] ?? null,
      result.boardCards[3] ?? null,
      result.boardCards[4] ?? null,
    ];
    setBoardCards(nextBoard);

    const nextCount = Math.min(MAX_VILLAINS, Math.max(1, result.opponentsCount));
    setOpponentsCount(nextCount);

    // Automatically assign Tight / Raising (Top 20%) to opponents who just bet or raised
    const raisingCount = Math.min(
      nextCount,
      Math.max(0, result.raisingOpponentsCount > 0 ? result.raisingOpponentsCount : result.amountToCall > 0 ? 1 : 0)
    );

    setVillains(
      Array.from({ length: MAX_VILLAINS }, (_, idx) => ({
        cards: [null, null],
        range: idx < raisingCount ? 'tight' : 'random',
      }))
    );

    setPotInput(result.currentPot > 0 ? String(result.currentPot) : '0');
    setCallInput(result.amountToCall > 0 ? String(result.amountToCall) : '0');
    setSimSeed((s) => s + 1);
  }, []);

  const handleResetHand = () => {
    setHeroCards([null, null]);
    setBoardCards([null, null, null, null, null]);
    setOpponentsCount(1);
    setVillains(createDefaultVillains());
    setPotInput('0');
    setCallInput('0');
  };

  const handleClearBoard = () => {
    setBoardCards([null, null, null, null, null]);
  };

  const handleClearVillain = (idx: number) => {
    setVillains((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], cards: [null, null] };
      return next;
    });
  };

  const handleCycleVillainRange = (idx: number) => {
    setVillains((prev) => {
      const next = [...prev];
      const current = next[idx].range;
      const nextRange =
        RANGE_CYCLE_ORDER[(RANGE_CYCLE_ORDER.indexOf(current) + 1) % RANGE_CYCLE_ORDER.length];
      next[idx] = { ...next[idx], range: nextRange };
      return next;
    });
  };

  const getCurrentPickerCard = (): CardCode | null => {
    if (!pickerTarget) return null;
    if (pickerTarget.group === 'hero') return heroCards[pickerTarget.index];
    if (pickerTarget.group === 'board') return boardCards[pickerTarget.index];
    return villains[pickerTarget.villainIndex]?.cards[pickerTarget.cardIndex] ?? null;
  };

  const getPickerTitle = (): string => {
    if (!pickerTarget) return '';
    if (pickerTarget.group === 'hero') {
      return `Hero Hole Card ${pickerTarget.index + 1}`;
    }
    if (pickerTarget.group === 'board') {
      const names = ['Flop Card 1', 'Flop Card 2', 'Flop Card 3', 'Turn Card', 'River Card'];
      return names[pickerTarget.index];
    }
    return `Villain ${pickerTarget.villainIndex + 1} · Card ${pickerTarget.cardIndex + 1}`;
  };

  const handleSelectPickerCard = (card: CardCode | null) => {
    if (!pickerTarget) return;

    if (pickerTarget.group === 'hero') {
      const nextHero: [CardCode | null, CardCode | null] = [...heroCards];
      nextHero[pickerTarget.index] = card;
      setHeroCards(nextHero);

      if (card !== null && pickerTarget.index === 0 && nextHero[1] === null) {
        setPickerTarget({ group: 'hero', index: 1 });
        return;
      }
      setPickerTarget(null);
      return;
    }

    if (pickerTarget.group === 'board') {
      const nextBoard: [
        CardCode | null,
        CardCode | null,
        CardCode | null,
        CardCode | null,
        CardCode | null,
      ] = [...boardCards];
      nextBoard[pickerTarget.index] = card;
      setBoardCards(nextBoard);

      if (card !== null && pickerTarget.index < 2) {
        const nextIdx = (pickerTarget.index + 1) as 0 | 1 | 2 | 3 | 4;
        if (nextBoard[nextIdx] === null) {
          setPickerTarget({ group: 'board', index: nextIdx });
          return;
        }
      }
      setPickerTarget(null);
      return;
    }

    if (pickerTarget.group === 'villain') {
      const vIdx = pickerTarget.villainIndex;
      const cIdx = pickerTarget.cardIndex;
      setVillains((prev) => {
        const next = [...prev];
        const pair: [CardCode | null, CardCode | null] = [...next[vIdx].cards];
        pair[cIdx] = card;
        next[vIdx] = { ...next[vIdx], cards: pair };
        return next;
      });

      if (card !== null && cIdx === 0 && villains[vIdx]?.cards[1] === null) {
        setPickerTarget({ group: 'villain', villainIndex: vIdx, cardIndex: 1 });
        return;
      }
      setPickerTarget(null);
    }
  };

  const streetLabel = getStreetLabel(activeBoard.length);
  const totalSeats = opponentsCount + 1;

  const isPositiveEV = simResult !== null && simResult.equityPct >= requiredEquityPct;
  const edgePct = simResult !== null ? simResult.equityPct - requiredEquityPct : 0;

  return (
    <div className="min-h-screen bg-[#0A0D12] text-slate-100 flex flex-col overflow-x-hidden">
      <SplashScreen />
      {/* Compact Sticky Top Bar with iOS Safe-Area Padding */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0D12]/95 backdrop-blur-md pt-safe-header">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between gap-2">
          <div className="flex flex-col justify-center shrink-0">
            <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-100 leading-tight whitespace-nowrap">
              Hold ‘Em Lens
            </h1>
            <p className="text-[11px] sm:text-xs font-medium text-slate-400 leading-tight mt-0.5 whitespace-nowrap">
              Know When to Fold &apos;Em
            </p>
            <p className="text-[11px] sm:text-xs font-medium text-emerald-400 leading-tight mt-0.5 whitespace-nowrap">
              By: Ethan’s Edits
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleResetHand}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>Reset Hand</span>
            </button>
            <span className="rounded-full bg-[#121720] border border-white/10 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-emerald-400/90 whitespace-nowrap leading-tight">
              25,000 Simulations
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {!isOnline && (
          <div
            role="status"
            className="mb-4 rounded-xl bg-amber-950/40 border border-amber-500/30 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-200"
          >
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>Offline Mode — 25,000-run calculator &amp; pot odds are ready without Wi-Fi.</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: AI Scanner + Table Cards + Opponents */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Prominent AI Hand Screenshot Scanner */}
            <ScreenshotScanner isOnline={isOnline} onScanComplete={handleScanComplete} />

            {/* 2. Hero & Community Board Surface */}
            <section
              aria-label="Table cards"
              className="rounded-2xl bg-[#121720] border border-white/[0.08] p-4 sm:p-5 space-y-5"
            >
              {/* Hero Hole Cards */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-100">Hero Hole Cards</h2>
                    <p className="text-xs text-slate-400">Tap any card slot to change</p>
                  </div>
                  <div className="text-xs font-medium text-slate-400 whitespace-nowrap">
                    <span>{streetLabel}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{totalSeats}-Max</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-[164px]">
                  <PlayingCardSlot
                    card={heroCards[0]}
                    label="Card 1"
                    isSelected={pickerTarget?.group === 'hero' && pickerTarget.index === 0}
                    onClick={() => setPickerTarget({ group: 'hero', index: 0 })}
                  />
                  <PlayingCardSlot
                    card={heroCards[1]}
                    label="Card 2"
                    isSelected={pickerTarget?.group === 'hero' && pickerTarget.index === 1}
                    onClick={() => setPickerTarget({ group: 'hero', index: 1 })}
                  />
                </div>
              </div>

              <div className="border-t border-white/[0.06]" />

              {/* Community Board Cards */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-slate-100">Community Board</h2>
                  </div>

                  {activeBoard.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearBoard}
                      className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear Board</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                  {(['Flop', 'Flop', 'Flop', 'Turn', 'River'] as const).map((slotLabel, idx) => (
                    <PlayingCardSlot
                      key={idx}
                      card={boardCards[idx]}
                      label={slotLabel}
                      isSelected={pickerTarget?.group === 'board' && pickerTarget.index === idx}
                      onClick={() =>
                        setPickerTarget({ group: 'board', index: idx as 0 | 1 | 2 | 3 | 4 })
                      }
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Active Opponents (1 to 8 Villains / 2 to 9 Seats) */}
            <section
              aria-label="Active opponents"
              className="rounded-2xl bg-[#121720] border border-white/[0.08] p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    <h2 className="text-sm font-bold text-slate-100 truncate">
                      Active Opponents
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tap a range label to cycle 100% / 45% / 20%
                  </p>
                </div>

                {/* Stepper Control */}
                <div className="flex items-center gap-1.5 bg-[#0A0D12] border border-white/[0.08] rounded-xl p-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Decrease opponents"
                    disabled={opponentsCount <= 1}
                    onClick={() => setOpponentsCount((c) => Math.max(1, c - 1))}
                    className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-mono-tabular text-sm font-bold text-slate-100 w-7 text-center">
                    {opponentsCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase opponents"
                    disabled={opponentsCount >= MAX_VILLAINS}
                    onClick={() => setOpponentsCount((c) => Math.min(MAX_VILLAINS, c + 1))}
                    className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-200 hover:bg-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Villain Seat Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeVillains.map((villain, vIdx) => {
                  const pair = villain.cards;
                  const hasKnown = pair[0] !== null || pair[1] !== null;
                  const bothKnown = pair[0] !== null && pair[1] !== null;
                  const rangeMeta = VILLAIN_RANGE_META[villain.range];

                  const rangeTextClass =
                    villain.range === 'tight'
                      ? 'text-emerald-400 hover:text-emerald-300'
                      : villain.range === 'loose'
                        ? 'text-amber-300 hover:text-amber-200'
                        : 'text-slate-400 hover:text-slate-200';

                  return (
                    <div
                      key={vIdx}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-[#0D1118] border border-white/[0.06]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-200">Villain {vIdx + 1}</div>
                        {bothKnown ? (
                          <div className="text-[11px] text-slate-400 py-1">Known hand</div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCycleVillainRange(vIdx)}
                            title="Tap to cycle opponent range preset"
                            aria-label={`Villain ${vIdx + 1} range: ${rangeMeta.label}. Tap to cycle range preset.`}
                            className={`mt-0.5 -ml-1.5 px-1.5 py-1 min-h-[32px] rounded-lg text-left text-[11px] font-medium hover:bg-white/[0.06] active:scale-[0.98] transition-colors truncate max-w-full block ${rangeTextClass}`}
                          >
                            {pair[0] || pair[1]
                              ? `1 known · ${rangeMeta.shortLabel}`
                              : rangeMeta.label}
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-11">
                          <PlayingCardSlot
                            compact
                            card={pair[0]}
                            label={`V${vIdx + 1} Card 1`}
                            isSelected={
                              pickerTarget?.group === 'villain' &&
                              pickerTarget.villainIndex === vIdx &&
                              pickerTarget.cardIndex === 0
                            }
                            onClick={() =>
                              setPickerTarget({
                                group: 'villain',
                                villainIndex: vIdx,
                                cardIndex: 0,
                              })
                            }
                          />
                        </div>
                        <div className="w-11">
                          <PlayingCardSlot
                            compact
                            card={pair[1]}
                            label={`V${vIdx + 1} Card 2`}
                            isSelected={
                              pickerTarget?.group === 'villain' &&
                              pickerTarget.villainIndex === vIdx &&
                              pickerTarget.cardIndex === 1
                            }
                            onClick={() =>
                              setPickerTarget({
                                group: 'villain',
                                villainIndex: vIdx,
                                cardIndex: 1,
                              })
                            }
                          />
                        </div>
                        {hasKnown && (
                          <button
                            type="button"
                            onClick={() => handleClearVillain(vIdx)}
                            aria-label={`Reset Villain ${vIdx + 1} cards`}
                            className="min-h-[40px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] transition-colors"
                          >
                            <Eraser className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Pot Inputs + Equity + EV Verdict + Hand Strength & Outs */}
          <div className="lg:col-span-5 space-y-5">
            {/* 4. Pot Odds Inputs + Monte Carlo Equity + Verdict */}
            <section
              aria-label="Equity and decision verdict"
              className="rounded-2xl bg-[#121720] border border-white/[0.08] p-4 sm:p-5 space-y-5"
            >
              {/* Pot & Call Numeric Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="current-pot-input"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Current Pot
                  </label>
                  <div className="relative">
                    <span
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono-tabular text-sm pointer-events-none"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="current-pot-input"
                      type="text"
                      inputMode="decimal"
                      value={potInput}
                      onChange={(e) => setPotInput(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[46px] pl-7 pr-3 rounded-xl bg-[#0A0D12] border border-white/10 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-mono-tabular text-base font-semibold text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="amount-call-input"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Amount to Call
                  </label>
                  <div className="relative">
                    <span
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono-tabular text-sm pointer-events-none"
                      aria-hidden="true"
                    >
                      $
                    </span>
                    <input
                      id="amount-call-input"
                      type="text"
                      inputMode="decimal"
                      value={callInput}
                      onChange={(e) => setCallInput(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[46px] pl-7 pr-3 rounded-xl bg-[#0A0D12] border border-white/10 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400 font-mono-tabular text-base font-semibold text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.06]" />

              {/* Monte Carlo Equity Results */}
              {simResult || isSimulating ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        Total Equity · 25,000 Runs
                      </p>
                      <div
                        className={`font-mono-tabular text-4xl font-extrabold tracking-tight text-slate-50 mt-0.5 transition-opacity duration-150 ${
                          isSimulating ? 'opacity-60' : 'opacity-100'
                        }`}
                      >
                        {simResult ? `${simResult.equityPct.toFixed(1)}%` : '—'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSimSeed((s) => s + 1)}
                      aria-label="Re-run 25,000 iteration simulation"
                      className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors active:scale-[0.97] whitespace-nowrap shrink-0"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 text-slate-400 ${isSimulating ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>Re-sim</span>
                    </button>
                  </div>

                  {simResult && (
                    <>
                      {/* Stacked Equity Bar */}
                      <div className="space-y-2">
                        <div className="h-2.5 w-full rounded-full bg-[#0A0D12] overflow-hidden flex">
                          <div
                            style={{ width: `${Math.min(100, simResult.winPct)}%` }}
                            className="bg-emerald-500 h-full transition-all duration-200"
                          />
                          <div
                            style={{ width: `${Math.min(100, simResult.tiePct)}%` }}
                            className="bg-amber-400 h-full transition-all duration-200"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                          <div>
                            <span className="text-slate-400">Win</span>
                            <div className="font-mono-tabular font-bold text-emerald-400 text-sm mt-0.5">
                              {simResult.winPct.toFixed(1)}%
                            </div>
                          </div>
                          <div>
                            <span className="text-slate-400">Tie</span>
                            <div className="font-mono-tabular font-bold text-amber-300 text-sm mt-0.5">
                              {simResult.tiePct.toFixed(1)}%
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400">Pot Odds Need</span>
                            <div className="font-mono-tabular font-bold text-slate-200 text-sm mt-0.5">
                              {requiredEquityPct.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* High-Contrast +EV / -EV Decision Verdict Card */}
                      <div
                        role="status"
                        aria-live="polite"
                        className={`rounded-xl p-4 border transition-colors ${
                          isPositiveEV
                            ? 'bg-emerald-950/50 border-emerald-500/40'
                            : 'bg-red-950/50 border-red-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`inline-flex items-center gap-2 font-extrabold text-base tracking-tight ${
                              isPositiveEV ? 'text-emerald-300' : 'text-red-300'
                            }`}
                          >
                            {isPositiveEV ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
                            )}
                            <span>{isPositiveEV ? '+EV CALL / RAISE' : '-EV FOLD'}</span>
                          </div>

                          <span
                            className={`font-mono-tabular text-xs font-bold ${
                              isPositiveEV ? 'text-emerald-300' : 'text-red-300'
                            }`}
                          >
                            {edgePct >= 0 ? '+' : ''}
                            {edgePct.toFixed(1)}% edge
                          </span>
                        </div>

                        <p className="text-xs text-slate-200 mt-2 leading-relaxed font-mono-tabular">
                          You need {requiredEquityPct.toFixed(1)}% equity to call; your hand has{' '}
                          {simResult.equityPct.toFixed(1)}% ({edgePct >= 0 ? '+' : ''}
                          {edgePct.toFixed(1)}% edge)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-[#0D1118] border border-white/[0.06] p-5 text-center">
                  <p className="text-sm font-semibold text-slate-200">
                    Select Hero&apos;s 2 Hole Cards
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Scan a screenshot or tap Card 1 and Card 2 to run the 25,000-hand Monte Carlo simulation.
                  </p>
                </div>
              )}
            </section>

            {/* 5. Hand Strength & Outs Readout */}
            <section
              aria-label="Hand strength and clean outs"
              className="rounded-2xl bg-[#121720] border border-white/[0.08] p-4 sm:p-5 space-y-3"
            >
              <h2 className="text-sm font-bold text-slate-100">Hand Strength &amp; Outs</h2>

              {handAnalysis ? (
                <div className="space-y-3">
                  <div>
                    <div className="text-lg font-extrabold text-slate-50 leading-snug">
                      {handAnalysis.madeHandTitle}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {handAnalysis.madeHandDetail}
                      {handAnalysis.drawLabels.length > 0 && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="text-emerald-300 font-semibold">
                            {handAnalysis.drawLabels.join(' · ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {(activeBoard.length === 3 || activeBoard.length === 4) && (
                    <div className="pt-3 border-t border-white/[0.06] flex items-baseline justify-between gap-3">
                      <div>
                        <span className="text-xs text-slate-400">Clean Outs</span>
                        <div className="font-mono-tabular text-2xl font-extrabold text-slate-50 mt-0.5">
                          {handAnalysis.cleanOutsCount}{' '}
                          <span className="text-xs font-medium text-slate-400">
                            {handAnalysis.cleanOutsCount === 1 ? 'out' : 'outs'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400">
                          {activeBoard.length === 3 ? 'Hit by River' : 'River Hit %'}
                        </span>
                        <div className="font-mono-tabular text-lg font-bold text-emerald-400 mt-0.5">
                          {handAnalysis.cleanOutsPct !== null
                            ? `${handAnalysis.cleanOutsPct.toFixed(1)}%`
                            : '0.0%'}
                        </div>
                      </div>
                    </div>
                  )}

                  {handAnalysis.outBreakdown.length > 0 && (
                    <div className="text-xs text-slate-300 font-mono-tabular">
                      {handAnalysis.outBreakdown.map((item, idx) => (
                        <React.Fragment key={item.label}>
                          {idx > 0 && (
                            <span className="mx-2 text-slate-600" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <span>
                            {item.label}: <strong className="text-slate-100">{item.count}</strong>
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Made hand classification and flop/turn outs appear once both Hero cards are set.
                </p>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Quiet Footer with Install & Support Links */}
      <footer className="border-t border-white/[0.06] pt-5 pb-safe-footer px-4 sm:px-6 mt-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <span>Hold ‘Em Lens: Know When to Fold &apos;Em · by: Ethan’s Edits</span>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <PWAInstallButton />
            <a
              href="https://paypal.biz"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-emerald-400 transition-colors min-h-[36px] px-2"
            >
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Support the Creator</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Card Picker Sheet / Modal */}
      <CardPickerModal
        isOpen={pickerTarget !== null}
        slotTitle={getPickerTitle()}
        currentCard={getCurrentPickerCard()}
        usedCardsMap={usedCardsMap}
        onSelectCard={handleSelectPickerCard}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
}
