export type RankChar = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';
export type SuitChar = 's' | 'h' | 'd' | 'c';
export type CardCode = `${RankChar}${SuitChar}`;

export type VillainRangePreset = 'random' | 'loose' | 'tight';

export const VILLAIN_RANGE_META: Record<
  VillainRangePreset,
  { label: string; shortLabel: string; pct: number }
> = {
  random: {
    label: 'Random (100%)',
    shortLabel: 'Random (100%)',
    pct: 100,
  },
  loose: {
    label: 'Loose (Top 45%)',
    shortLabel: 'Loose (Top 45%)',
    pct: 45,
  },
  tight: {
    label: 'Tight / Raising (Top 20%)',
    shortLabel: 'Tight / Raising (Top 20%)',
    pct: 20,
  },
};

export const RANKS: RankChar[] = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
export const RANKS_DESC: RankChar[] = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];
export const SUITS: SuitChar[] = ['s', 'h', 'd', 'c'];

export const SUIT_SYMBOLS: Record<SuitChar, string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
};

export const SUIT_NAMES: Record<SuitChar, string> = {
  s: 'Spades',
  h: 'Hearts',
  d: 'Diamonds',
  c: 'Clubs',
};

const RANK_NAMES_SINGULAR = [
  'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
  'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace',
];

const RANK_NAMES_PLURAL = [
  'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights',
  'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces',
];

const HAND_CATEGORY_NAMES = [
  'High Card',
  'One Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Full House',
  'Four of a Kind',
  'Straight Flush',
];

// Top 45% starting hands ordered from #1 (tightest) to ~45% (598/1326 combos).
// First 45 entries = 264 combos (19.91%, Top 20% Tight / Raising range).
// All 89 entries = 598 combos (45.10%, Top 45% Loose range).
const ORDERED_TOP_HAND_CLASSES: string[] = [
  // --- Top 20% (45 hand classes = 264 combos / 1326 = 19.91%) ---
  'AA', 'KK', 'QQ', 'JJ', 'AKs', 'TT', 'AQs', 'AKo', 'AJs', 'KQs',
  '99', 'ATs', 'AQo', 'KJs', 'QJs', 'JTs', 'KQo', '88', 'A9s', 'KTs',
  '77', 'QTs', 'AJo', 'A8s', 'A5s', 'A7s', 'A4s', 'J9s', 'T9s', 'KJo',
  'ATo', '98s', '66', 'K9s', 'Q9s', 'A6s', 'A3s', 'A2s', '87s', 'QJo',
  '55', 'K8s', 'T8s', '76s', 'KTo',
  // --- Remaining up to Top 45% (44 more classes = +334 combos -> 598 / 1326 = 45.10%) ---
  '44', '33', '22', 'A9o', 'K7s', 'K6s', 'K5s', 'K4s', 'K3s', 'K2s',
  'Q8s', 'Q7s', 'Q6s', 'Q5s', 'J8s', 'J7s', 'T7s', '97s', '96s', '86s',
  '75s', '65s', '64s', '54s', '53s', '43s', 'QTo', 'JTo', 'A8o', 'A7o',
  'A6o', 'A5o', 'A4o', 'A3o', 'A2o', 'K9o', 'K8o', 'Q9o', 'J9o', 'T9o',
  '98o', '87o', '76o', '65o',
];

const TIGHT_RANGE_HAND_CLASSES = new Set(ORDERED_TOP_HAND_CLASSES.slice(0, 45));
const LOOSE_RANGE_HAND_CLASSES = new Set(ORDERED_TOP_HAND_CLASSES);

function getStartingHandClass(id1: number, id2: number): string {
  const r1 = id1 >> 2;
  const r2 = id2 >> 2;
  const s1 = id1 & 3;
  const s2 = id2 & 3;
  const hi = Math.max(r1, r2);
  const lo = Math.min(r1, r2);
  if (hi === lo) {
    return `${RANKS[hi]}${RANKS[lo]}`;
  }
  return `${RANKS[hi]}${RANKS[lo]}${s1 === s2 ? 's' : 'o'}`;
}

// Precompute all 1,326 2-card combos belonging to Tight (Top 20%) and Loose (Top 45%)
// Packed as (c1 << 6) | c2 where c1 < c2
const TIGHT_COMBOS: Uint16Array = (() => {
  const list: number[] = [];
  for (let c1 = 0; c1 < 51; c1++) {
    for (let c2 = c1 + 1; c2 < 52; c2++) {
      if (TIGHT_RANGE_HAND_CLASSES.has(getStartingHandClass(c1, c2))) {
        list.push((c1 << 6) | c2);
      }
    }
  }
  return new Uint16Array(list);
})();

const LOOSE_COMBOS: Uint16Array = (() => {
  const list: number[] = [];
  for (let c1 = 0; c1 < 51; c1++) {
    for (let c2 = c1 + 1; c2 < 52; c2++) {
      if (LOOSE_RANGE_HAND_CLASSES.has(getStartingHandClass(c1, c2))) {
        list.push((c1 << 6) | c2);
      }
    }
  }
  return new Uint16Array(list);
})();

export function cardToId(code: string): number {
  const rankIdx = RANKS.indexOf(code[0] as RankChar);
  const suitIdx = SUITS.indexOf(code[1] as SuitChar);
  if (rankIdx === -1 || suitIdx === -1) {
    throw new Error(`Invalid card code: ${code}`);
  }
  return (rankIdx << 2) | suitIdx;
}

export function idToCard(id: number): CardCode {
  const r = RANKS[id >> 2];
  const s = SUITS[id & 3];
  return `${r}${s}` as CardCode;
}

export function getCardRank(code: CardCode): RankChar {
  return code[0] as RankChar;
}

export function getCardSuit(code: CardCode): SuitChar {
  return code[1] as SuitChar;
}

// Precompute 13-bit lookup tables for O(1) straight & top-5 high card scoring
const STRAIGHT_HIGH = new Uint8Array(8192);
const POPCOUNT = new Uint8Array(8192);
const TOP5_SCORE = new Int32Array(8192);

(function initLookupTables() {
  for (let m = 0; m < 8192; m++) {
    let count = 0;
    let picked = 0;
    let score = 0;
    for (let r = 12; r >= 0; r--) {
      if ((m & (1 << r)) !== 0) {
        count++;
        if (picked < 5) {
          score = (score << 4) | r;
          picked++;
        }
      }
    }
    while (picked < 5) {
      score = score << 4;
      picked++;
    }
    POPCOUNT[m] = count;
    TOP5_SCORE[m] = score;

    let straight = 0;
    for (let high = 12; high >= 4; high--) {
      const seq = 0b11111 << (high - 4);
      if ((m & seq) === seq) {
        straight = high;
        break;
      }
    }
    // Wheel: A-2-3-4-5 -> high = 3 (Five-high straight)
    if (straight === 0 && (m & 0b1000000001111) === 0b1000000001111) {
      straight = 3;
    }
    STRAIGHT_HIGH[m] = straight;
  }
})();

// Reusable scratch buffers for zero-allocation Monte Carlo inner loop
const scratchRankCounts = new Uint8Array(13);
const scratchSuitMasks = new Uint16Array(4);

/**
 * Evaluates 5, 6, or 7 cards and returns a comparable integer score.
 * Higher integer = strictly stronger poker hand with full kicker tiebreakers.
 */
export function evaluateCardsFast(cards: Int32Array | number[], len: number): number {
  scratchRankCounts.fill(0);
  scratchSuitMasks.fill(0);
  let allMask = 0;

  for (let i = 0; i < len; i++) {
    const c = cards[i];
    const r = c >> 2;
    const s = c & 3;
    scratchRankCounts[r]++;
    const bit = 1 << r;
    scratchSuitMasks[s] |= bit;
    allMask |= bit;
  }

  // 1. Check Flush & Straight Flush (no two distinct suits can both have >=5 cards in 7 cards)
  let flushSuit = -1;
  for (let s = 0; s < 4; s++) {
    const sm = scratchSuitMasks[s];
    if (POPCOUNT[sm] >= 5) {
      const sf = STRAIGHT_HIGH[sm];
      if (sf > 0) {
        return (8 << 20) | sf;
      }
      flushSuit = s;
      break;
    }
  }

  // 2. Scan rank frequencies for Quads, Trips, Pairs (high to low)
  let quad = -1;
  let trip1 = -1;
  let trip2 = -1;
  let pair1 = -1;
  let pair2 = -1;

  for (let r = 12; r >= 0; r--) {
    const cnt = scratchRankCounts[r];
    if (cnt === 4) {
      quad = r;
      break;
    } else if (cnt === 3) {
      if (trip1 === -1) trip1 = r;
      else if (trip2 === -1) trip2 = r;
    } else if (cnt === 2) {
      if (pair1 === -1) pair1 = r;
      else if (pair2 === -1) pair2 = r;
    }
  }

  // 3. Four of a Kind (4-bit quad + 4-bit kicker)
  if (quad !== -1) {
    let kicker = 0;
    for (let r = 12; r >= 0; r--) {
      if (r !== quad && scratchRankCounts[r] > 0) {
        kicker = r;
        break;
      }
    }
    return (7 << 20) | (quad << 4) | kicker;
  }

  // 4. Full House (handles 2 trips by promoting lower trips to pair rank)
  if (trip1 !== -1 && (pair1 !== -1 || trip2 !== -1)) {
    const fhPair = pair1 > trip2 ? pair1 : trip2;
    return (6 << 20) | (trip1 << 4) | fhPair;
  }

  // 5. Flush (top 5 ranks of the flush suit)
  if (flushSuit !== -1) {
    return (5 << 20) | TOP5_SCORE[scratchSuitMasks[flushSuit]];
  }

  // 6. Straight (highest straight rank: 3=5-high .. 12=A-high)
  const st = STRAIGHT_HIGH[allMask];
  if (st > 0) {
    return (4 << 20) | st;
  }

  // 7. Three of a Kind (trips + top 2 kickers)
  if (trip1 !== -1) {
    let k1 = 0;
    let k2 = 0;
    let found = 0;
    for (let r = 12; r >= 0; r--) {
      if (r !== trip1 && scratchRankCounts[r] > 0) {
        if (found === 0) k1 = r;
        else {
          k2 = r;
          break;
        }
        found++;
      }
    }
    return (3 << 20) | (trip1 << 8) | (k1 << 4) | k2;
  }

  // 8. Two Pair (top 2 pairs + highest remaining kicker, even if 3rd pair exists)
  if (pair1 !== -1 && pair2 !== -1) {
    let k1 = 0;
    for (let r = 12; r >= 0; r--) {
      if (r !== pair1 && r !== pair2 && scratchRankCounts[r] > 0) {
        k1 = r;
        break;
      }
    }
    return (2 << 20) | (pair1 << 8) | (pair2 << 4) | k1;
  }

  // 9. One Pair (pair + top 3 kickers)
  if (pair1 !== -1) {
    let k1 = 0;
    let k2 = 0;
    let k3 = 0;
    let found = 0;
    for (let r = 12; r >= 0; r--) {
      if (r !== pair1 && scratchRankCounts[r] > 0) {
        if (found === 0) k1 = r;
        else if (found === 1) k2 = r;
        else {
          k3 = r;
          break;
        }
        found++;
      }
    }
    return (1 << 20) | (pair1 << 12) | (k1 << 8) | (k2 << 4) | k3;
  }

  // 10. High Card (top 5 ranks)
  return TOP5_SCORE[allMask];
}

export interface VillainInput {
  cards: [CardCode | null, CardCode | null];
  range: VillainRangePreset;
}

export interface SimulationInput {
  heroCards: [CardCode, CardCode];
  boardCards: CardCode[]; // 0 to 5
  villains: VillainInput[]; // 1 to 8 opponents
  iterations?: number;
}

export interface SimulationResult {
  winPct: number;
  tiePct: number;
  lossPct: number;
  equityPct: number;
  iterations: number;
  elapsedMs: number;
}

export function runMonteCarloSimulation(input: SimulationInput): SimulationResult {
  const start = performance.now();
  const iterations = input.iterations ?? 25000;

  const heroIds = [cardToId(input.heroCards[0]), cardToId(input.heroCards[1])];
  const boardIds = input.boardCards.map(cardToId);

  let baseDeadLo = 0;
  let baseDeadHi = 0;

  const markDead = (id: number) => {
    if (id < 32) baseDeadLo |= 1 << id;
    else baseDeadHi |= 1 << (id - 32);
  };

  const isDeadInBase = (id: number): boolean => {
    return id < 32
      ? (baseDeadLo & (1 << id)) !== 0
      : (baseDeadHi & (1 << (id - 32))) !== 0;
  };

  heroIds.forEach(markDead);
  boardIds.forEach(markDead);

  const villainSpecs = input.villains.map((v) => {
    const id1 = v.cards[0] ? cardToId(v.cards[0]) : -1;
    const id2 = v.cards[1] ? cardToId(v.cards[1]) : -1;
    if (id1 !== -1) markDead(id1);
    if (id2 !== -1) markDead(id2);
    return { id1, id2, range: v.range };
  });

  // Pre-filter range combo lists against known dead cards (Hero, Board, Known Villain Cards)
  const prefilteredTightCombos = (() => {
    const list: number[] = [];
    for (let i = 0; i < TIGHT_COMBOS.length; i++) {
      const packed = TIGHT_COMBOS[i];
      const c1 = packed >> 6;
      const c2 = packed & 63;
      if (!isDeadInBase(c1) && !isDeadInBase(c2)) list.push(packed);
    }
    return new Uint16Array(list);
  })();

  const prefilteredLooseCombos = (() => {
    const list: number[] = [];
    for (let i = 0; i < LOOSE_COMBOS.length; i++) {
      const packed = LOOSE_COMBOS[i];
      const c1 = packed >> 6;
      const c2 = packed & 63;
      if (!isDeadInBase(c1) && !isDeadInBase(c2)) list.push(packed);
    }
    return new Uint16Array(list);
  })();

  // Remaining unseen deck for board runouts and random villain draws
  const deckArr: number[] = [];
  for (let id = 0; id < 52; id++) {
    if (!isDeadInBase(id)) deckArr.push(id);
  }
  const deckLen = deckArr.length;
  const deck = new Int32Array(deckArr);
  const boardNeeded = 5 - boardIds.length;

  const evalBuf = new Int32Array(7);
  for (let b = 0; b < boardIds.length; b++) {
    evalBuf[2 + b] = boardIds[b];
  }

  let wins = 0;
  let ties = 0;
  let equitySum = 0;

  // Separate range-constrained villains from completely random villains
  const rangeVillainIndices: number[] = [];
  const randomVillainIndices: number[] = [];
  for (let v = 0; v < villainSpecs.length; v++) {
    const spec = villainSpecs[v];
    if (spec.id1 === -1 && spec.id2 === -1 && spec.range !== 'random') {
      rangeVillainIndices.push(v);
    } else {
      randomVillainIndices.push(v);
    }
  }

  // Preallocate per-iteration villain hole card arrays
  const vHole0 = new Int32Array(villainSpecs.length);
  const vHole1 = new Int32Array(villainSpecs.length);

  for (let iter = 0; iter < iterations; iter++) {
    let iterUsedLo = baseDeadLo;
    let iterUsedHi = baseDeadHi;

    // 1. Deal range-constrained villains first via O(1) bitmask rejection sampling
    for (let idx = 0; idx < rangeVillainIndices.length; idx++) {
      const v = rangeVillainIndices[idx];
      const pool =
        villainSpecs[v].range === 'tight' ? prefilteredTightCombos : prefilteredLooseCombos;
      const poolLen = pool.length;

      let pickedC1 = -1;
      let pickedC2 = -1;

      if (poolLen > 0) {
        for (let attempt = 0; attempt < 32; attempt++) {
          const packed = pool[Math.floor(Math.random() * poolLen)];
          const c1 = packed >> 6;
          const c2 = packed & 63;
          const free1 =
            c1 < 32 ? (iterUsedLo & (1 << c1)) === 0 : (iterUsedHi & (1 << (c1 - 32))) === 0;
          if (!free1) continue;
          const free2 =
            c2 < 32 ? (iterUsedLo & (1 << c2)) === 0 : (iterUsedHi & (1 << (c2 - 32))) === 0;
          if (!free2) continue;

          pickedC1 = c1;
          pickedC2 = c2;
          if (c1 < 32) iterUsedLo |= 1 << c1;
          else iterUsedHi |= 1 << (c1 - 32);
          if (c2 < 32) iterUsedLo |= 1 << c2;
          else iterUsedHi |= 1 << (c2 - 32);
          break;
        }
      }

      vHole0[v] = pickedC1;
      vHole1[v] = pickedC2;
    }

    // 2. Partial shuffle deck for remaining board cards + random villain slots
    let deckDrawPtr = 0;
    const drawUnusedFromDeck = (): number => {
      while (true) {
        const swapIdx = deckDrawPtr + Math.floor(Math.random() * (deckLen - deckDrawPtr));
        const card = deck[swapIdx];
        deck[swapIdx] = deck[deckDrawPtr];
        deck[deckDrawPtr] = card;
        deckDrawPtr++;

        const isUsed =
          card < 32
            ? (iterUsedLo & (1 << card)) !== 0
            : (iterUsedHi & (1 << (card - 32))) !== 0;
        if (!isUsed) {
          if (card < 32) iterUsedLo |= 1 << card;
          else iterUsedHi |= 1 << (card - 32);
          return card;
        }
      }
    };

    // Fallback if a range villain failed 32 rejection attempts (extremely rare multi-way blocking)
    for (let idx = 0; idx < rangeVillainIndices.length; idx++) {
      const v = rangeVillainIndices[idx];
      if (vHole0[v] === -1) {
        vHole0[v] = drawUnusedFromDeck();
        vHole1[v] = drawUnusedFromDeck();
      }
    }

    // Fill known / random / partial villains
    for (let idx = 0; idx < randomVillainIndices.length; idx++) {
      const v = randomVillainIndices[idx];
      const spec = villainSpecs[v];
      vHole0[v] = spec.id1 !== -1 ? spec.id1 : drawUnusedFromDeck();
      vHole1[v] = spec.id2 !== -1 ? spec.id2 : drawUnusedFromDeck();
    }

    // Fill remaining community board cards
    for (let b = 0; b < boardNeeded; b++) {
      evalBuf[2 + boardIds.length + b] = drawUnusedFromDeck();
    }

    // Evaluate Hero
    evalBuf[0] = heroIds[0];
    evalBuf[1] = heroIds[1];
    const heroScore = evaluateCardsFast(evalBuf, 7);

    // Evaluate all Villains
    let heroBest = true;
    let tiedCount = 1;

    for (let v = 0; v < villainSpecs.length; v++) {
      evalBuf[0] = vHole0[v];
      evalBuf[1] = vHole1[v];
      const vScore = evaluateCardsFast(evalBuf, 7);
      if (vScore > heroScore) {
        heroBest = false;
        break;
      } else if (vScore === heroScore) {
        tiedCount++;
      }
    }

    if (heroBest) {
      if (tiedCount === 1) {
        wins++;
        equitySum += 1;
      } else {
        ties++;
        equitySum += 1 / tiedCount;
      }
    }
  }

  const elapsedMs = Math.max(1, Math.round(performance.now() - start));
  const winPct = (wins / iterations) * 100;
  const tiePct = (ties / iterations) * 100;
  const equityPct = (equitySum / iterations) * 100;
  const lossPct = Math.max(0, 100 - winPct - tiePct);

  return {
    winPct,
    tiePct,
    lossPct,
    equityPct,
    iterations,
    elapsedMs,
  };
}

export interface OutBreakdownItem {
  label: string;
  count: number;
}

export interface HandAnalysis {
  madeHandTitle: string;
  madeHandDetail: string;
  categoryIndex: number; // 0..8
  drawLabels: string[];
  cleanOutsCount: number;
  cleanOutsPct: number | null;
  outBreakdown: OutBreakdownItem[];
}

export function analyzeHandStrengthAndOuts(
  heroCards: [CardCode, CardCode] | [CardCode | null, CardCode | null],
  boardCards: CardCode[],
  knownExcludedCards: CardCode[] = []
): HandAnalysis | null {
  if (!heroCards[0] || !heroCards[1]) return null;

  const h0 = cardToId(heroCards[0]);
  const h1 = cardToId(heroCards[1]);
  const r0 = h0 >> 2;
  const r1 = h1 >> 2;
  const s0 = h0 & 3;
  const s1 = h1 & 3;

  // Preflop
  if (boardCards.length === 0) {
    const hi = Math.max(r0, r1);
    const lo = Math.min(r0, r1);
    if (r0 === r1) {
      return {
        madeHandTitle: `Pocket ${RANK_NAMES_PLURAL[r0]}`,
        madeHandDetail: 'Made Pair (Preflop)',
        categoryIndex: 1,
        drawLabels: [],
        cleanOutsCount: 0,
        cleanOutsPct: null,
        outBreakdown: [],
      };
    }
    const suited = s0 === s1;
    return {
      madeHandTitle: `${RANK_NAMES_SINGULAR[hi]}-${RANK_NAMES_SINGULAR[lo]} ${suited ? 'Suited' : 'Offsuit'}`,
      madeHandDetail:
        hi === 12 && lo >= 10
          ? 'Premium Broadways'
          : suited
            ? 'Suited Holding'
            : 'High Card',
      categoryIndex: 0,
      drawLabels: [],
      cleanOutsCount: 0,
      cleanOutsPct: null,
      outBreakdown: [],
    };
  }

  const boardIds = boardCards.map(cardToId);
  const allIds = [h0, h1, ...boardIds];
  const score = evaluateCardsFast(allIds, allIds.length);
  const category = score >> 20;

  const boardRanksDesc = boardIds.map((id) => id >> 2).sort((a, b) => b - a);
  const maxBoardRank = boardRanksDesc[0];
  const minBoardRank = boardRanksDesc[boardRanksDesc.length - 1];

  const boardRankCnt = new Uint8Array(13);
  const heroRankCnt = new Uint8Array(13);
  const totalRankCnt = new Uint8Array(13);
  const suitCnt = new Uint8Array(4);
  const heroSuitCnt = new Uint8Array(4);

  for (const id of boardIds) {
    boardRankCnt[id >> 2]++;
    totalRankCnt[id >> 2]++;
    suitCnt[id & 3]++;
  }
  heroRankCnt[r0]++;
  heroRankCnt[r1]++;
  totalRankCnt[r0]++;
  totalRankCnt[r1]++;
  suitCnt[s0]++;
  suitCnt[s1]++;
  heroSuitCnt[s0]++;
  heroSuitCnt[s1]++;

  let madeHandTitle = HAND_CATEGORY_NAMES[category] ?? 'High Card';
  let madeHandDetail = '';

  if (category === 8) {
    const sfHigh = score & 0xf;
    madeHandTitle = sfHigh === 12 ? 'Royal Flush' : 'Straight Flush';
    madeHandDetail = `${RANK_NAMES_SINGULAR[sfHigh]}-High`;
  } else if (category === 7) {
    const q = (score >> 4) & 0xf;
    madeHandTitle = `Four of a Kind (${RANK_NAMES_PLURAL[q]})`;
    madeHandDetail = 'Quads';
  } else if (category === 6) {
    const t = (score >> 4) & 0xf;
    const p = score & 0xf;
    madeHandTitle = 'Full House';
    madeHandDetail = `${RANK_NAMES_PLURAL[t]} full of ${RANK_NAMES_PLURAL[p]}`;
  } else if (category === 5) {
    let fSuit = 0;
    for (let s = 0; s < 4; s++) {
      if (suitCnt[s] >= 5) {
        fSuit = s;
        break;
      }
    }
    const heroFlushRanks = [h0, h1].filter((id) => (id & 3) === fSuit).map((id) => id >> 2);
    const highestHeroFlush = heroFlushRanks.length > 0 ? Math.max(...heroFlushRanks) : -1;
    const hasAceOnBoard = boardIds.some((id) => (id & 3) === fSuit && (id >> 2) === 12);
    if (highestHeroFlush === 12 || (hasAceOnBoard && highestHeroFlush === 11)) {
      madeHandTitle = 'Nut Flush';
    } else if (highestHeroFlush >= 0) {
      madeHandTitle = `${RANK_NAMES_SINGULAR[highestHeroFlush]}-High Flush`;
    } else {
      madeHandTitle = 'Board Flush';
    }
    madeHandDetail = `${SUIT_NAMES[SUITS[fSuit]]}`;
  } else if (category === 4) {
    const stHigh = score & 0xf;
    madeHandTitle = stHigh === 12 ? 'Broadway Straight' : `${RANK_NAMES_SINGULAR[stHigh]}-High Straight`;
    madeHandDetail = 'Made Straight';
  } else if (category === 3) {
    const tripR = (score >> 8) & 0xf;
    if (r0 === r1 && r0 === tripR) {
      madeHandTitle = `Set of ${RANK_NAMES_PLURAL[tripR]}`;
      madeHandDetail = 'Pocket Pair Hit';
    } else if (heroRankCnt[tripR] > 0) {
      madeHandTitle = `Trips (${RANK_NAMES_PLURAL[tripR]})`;
      madeHandDetail = 'Board Pair + Hole Card';
    } else {
      madeHandTitle = `Board Trips (${RANK_NAMES_PLURAL[tripR]})`;
      madeHandDetail = `${RANK_NAMES_SINGULAR[Math.max(r0, r1)]} Kicker`;
    }
  } else if (category === 2) {
    const p1 = (score >> 8) & 0xf;
    const p2 = (score >> 4) & 0xf;
    if (heroRankCnt[p1] > 0 && heroRankCnt[p2] > 0 && p1 === maxBoardRank) {
      madeHandTitle = 'Top Two Pair';
    } else {
      madeHandTitle = 'Two Pair';
    }
    madeHandDetail = `${RANK_NAMES_PLURAL[p1]} & ${RANK_NAMES_PLURAL[p2]}`;
  } else if (category === 1) {
    const p = (score >> 12) & 0xf;
    const k1 = (score >> 8) & 0xf;
    if (r0 === r1 && r0 === p) {
      if (p > maxBoardRank) {
        madeHandTitle = `Overpair (${RANK_NAMES_PLURAL[p]})`;
        madeHandDetail = 'Stronger than Board';
      } else if (p < minBoardRank) {
        madeHandTitle = `Underpair (${RANK_NAMES_PLURAL[p]})`;
        madeHandDetail = 'Below Board';
      } else {
        madeHandTitle = `Pocket ${RANK_NAMES_PLURAL[p]}`;
        madeHandDetail = 'Middle Pair';
      }
    } else if (heroRankCnt[p] > 0) {
      if (p === maxBoardRank) {
        madeHandTitle = `Top Pair (${RANK_NAMES_PLURAL[p]})`;
        madeHandDetail = `${RANKS[k1]} Kicker`;
      } else if (p === minBoardRank) {
        madeHandTitle = `Bottom Pair (${RANK_NAMES_PLURAL[p]})`;
        madeHandDetail = `${RANKS[k1]} Kicker`;
      } else {
        madeHandTitle = `Middle Pair (${RANK_NAMES_PLURAL[p]})`;
        madeHandDetail = `${RANKS[k1]} Kicker`;
      }
    } else {
      madeHandTitle = `Board Pair (${RANK_NAMES_PLURAL[p]})`;
      madeHandDetail = `${RANK_NAMES_SINGULAR[Math.max(r0, r1)]} High`;
    }
  } else {
    const hi = Math.max(r0, r1);
    const lo = Math.min(r0, r1);
    madeHandTitle = `${RANK_NAMES_SINGULAR[hi]}-${RANK_NAMES_SINGULAR[lo]} High`;
    madeHandDetail =
      r0 > maxBoardRank && r1 > maxBoardRank
        ? '2 Overcards'
        : r0 > maxBoardRank || r1 > maxBoardRank
          ? '1 Overcard'
          : 'No Pair';
  }

  // Draw detection & Clean Outs counter on Flop (3) and Turn (4)
  const drawLabels: string[] = [];
  const outBreakdown: OutBreakdownItem[] = [];
  let cleanOutsCount = 0;
  let cleanOutsPct: number | null = null;

  if (boardCards.length === 3 || boardCards.length === 4) {
    const excluded = new Set<number>([
      h0,
      h1,
      ...boardIds,
      ...knownExcludedCards.map(cardToId),
    ]);

    const unseenDeck: number[] = [];
    for (let id = 0; id < 52; id++) {
      if (!excluded.has(id)) unseenDeck.push(id);
    }

    let flushDrawSuit = -1;
    if (category < 5) {
      for (let s = 0; s < 4; s++) {
        if (suitCnt[s] === 4 && heroSuitCnt[s] >= 1) {
          flushDrawSuit = s;
          const hasAceHero = (s0 === s && r0 === 12) || (s1 === s && r1 === 12);
          const aceOnBoard = boardIds.some((id) => (id & 3) === s && (id >> 2) === 12);
          const hasKingHero = (s0 === s && r0 === 11) || (s1 === s && r1 === 11);
          if (hasAceHero || (aceOnBoard && hasKingHero)) {
            drawLabels.push('Nut Flush Draw');
          } else {
            drawLabels.push('Flush Draw');
          }
        }
      }
      if (flushDrawSuit === -1 && boardCards.length === 3) {
        for (let s = 0; s < 4; s++) {
          if (suitCnt[s] === 3 && heroSuitCnt[s] >= 1) {
            drawLabels.push('Backdoor Flush Draw');
            break;
          }
        }
      }
    }

    const flushOuts = new Set<number>();
    const straightOuts = new Set<number>();
    const tripsSetOuts = new Set<number>();
    const twoPairOuts = new Set<number>();
    const overcardPairOuts = new Set<number>();
    const allCleanOuts = new Set<number>();

    const heroHasPocketPair = r0 === r1;
    const heroPairedBoard = boardRankCnt[r0] > 0 || boardRankCnt[r1] > 0;

    let boardOnlyMask = 0;
    for (const id of boardIds) boardOnlyMask |= 1 << (id >> 2);

    const testBuf = [...allIds, 0];

    for (const nextCard of unseenDeck) {
      const nr = nextCard >> 2;
      const ns = nextCard & 3;
      testBuf[testBuf.length - 1] = nextCard;
      const nextScore = evaluateCardsFast(testBuf, testBuf.length);
      const nextCat = nextScore >> 20;

      let isOut = false;

      if (category < 5 && suitCnt[ns] === 4 && heroSuitCnt[ns] >= 1) {
        flushOuts.add(nextCard);
        isOut = true;
      }

      if (category < 4 && nextCat >= 4) {
        const boardPlusNextMask = boardOnlyMask | (1 << nr);
        if (STRAIGHT_HIGH[boardPlusNextMask] === 0 || nextCat === 8) {
          if (nextCat === 4 || nextCat === 8) {
            straightOuts.add(nextCard);
            isOut = true;
          }
        }
      }

      if (category === 1 && (heroHasPocketPair || heroPairedBoard)) {
        if (nextCat === 3 && (nr === r0 || nr === r1)) {
          tripsSetOuts.add(nextCard);
          isOut = true;
        } else if (nextCat === 2 && (nr === r0 || nr === r1) && boardRankCnt[nr] === 0) {
          twoPairOuts.add(nextCard);
          isOut = true;
        }
      } else if (category === 2 && (nr === r0 || nr === r1)) {
        if (nextCat === 6) {
          tripsSetOuts.add(nextCard);
          isOut = true;
        }
      } else if (category === 3 && (nr === r0 || nr === r1)) {
        if (nextCat === 7) {
          tripsSetOuts.add(nextCard);
          isOut = true;
        }
      }

      const heroHasMadePairWithHole = heroHasPocketPair || heroPairedBoard;
      if (category <= 1 && !heroHasMadePairWithHole) {
        if ((nr === r0 || nr === r1) && nr > maxBoardRank) {
          overcardPairOuts.add(nextCard);
          isOut = true;
        }
      }

      if (isOut) {
        allCleanOuts.add(nextCard);
      }
    }

    if (category < 4 && straightOuts.size > 0) {
      const straightRanks = new Set<number>();
      for (const id of straightOuts) straightRanks.add(id >> 2);
      if (straightRanks.size >= 2) {
        drawLabels.push('Open-Ended Straight Draw');
      } else if (straightRanks.size === 1) {
        drawLabels.push('Gutshot Straight Draw');
      }
    }

    cleanOutsCount = allCleanOuts.size;
    const N = unseenDeck.length;
    if (cleanOutsCount > 0 && N > 1) {
      if (boardCards.length === 4) {
        cleanOutsPct = (cleanOutsCount / N) * 100;
      } else {
        const missProb = ((N - cleanOutsCount) / N) * ((N - 1 - cleanOutsCount) / (N - 1));
        cleanOutsPct = (1 - missProb) * 100;
      }
    } else {
      cleanOutsPct = 0;
    }

    if (flushOuts.size > 0) outBreakdown.push({ label: 'Flush', count: flushOuts.size });
    if (straightOuts.size > 0) outBreakdown.push({ label: 'Straight', count: straightOuts.size });
    if (tripsSetOuts.size > 0) {
      outBreakdown.push({
        label: heroHasPocketPair ? 'Set / Quads' : 'Trips / Boat',
        count: tripsSetOuts.size,
      });
    }
    if (twoPairOuts.size > 0) outBreakdown.push({ label: 'Two Pair', count: twoPairOuts.size });
    if (overcardPairOuts.size > 0) outBreakdown.push({ label: 'Overcards', count: overcardPairOuts.size });
  }

  return {
    madeHandTitle,
    madeHandDetail,
    categoryIndex: category,
    drawLabels,
    cleanOutsCount,
    cleanOutsPct,
    outBreakdown,
  };
}
