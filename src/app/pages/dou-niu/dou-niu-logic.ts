export const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['♠', '♥', '♣', '♦'];
export const SUIT_NAMES: Record<string, string> = { '♠': '黑桃', '♥': '红心', '♦': '方块', '♣': '梅花' };
export const RED_SUITS = new Set(['♥', '♦']);
export const FACE_CARDS = new Set(['J', 'Q', 'K']);
export const SWING_VALS = new Set(['3', '6']);

export interface Card {
  value: string | null;
  suit: string;
}

export function basePoint(v: string): number {
  if (v === 'A') return 1;
  if (['10', 'J', 'Q', 'K'].includes(v)) return 10;
  return parseInt(v, 10);
}

export function possiblePoints(v: string): number[] {
  if (v === '3' || v === '6') return [3, 6];
  return [basePoint(v)];
}

export function isRed(suit: string): boolean {
  return RED_SUITS.has(suit);
}
export function isFace(v: string): boolean {
  return FACE_CARDS.has(v);
}
function isAllFace(cards: Card[]): boolean {
  return cards.every((c) => ['J', 'Q', 'K', '10'].includes(c.value as string));
}

const CARD_RANK: Record<string, number> = {
  A: 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
};

export type ResultType = 'special' | 'double' | 'ngau' | 'single' | 'none';

export interface EvalResult {
  power: number;
  powerSub?: number;
  name: string;
  nameEn: string;
  multiplier: number;
  type: ResultType;
  groupIdx: number[] | null;
  remainIdx: number[] | null;
  groupPts?: number[];
  remainPts?: number[];
  isTrips?: boolean;
}

export function evaluateHand(cards: Card[]): EvalResult {
  if (isAllFace(cards)) {
    return {
      power: 10,
      name: '五公',
      nameEn: 'Five Dukes',
      multiplier: 7,
      type: 'special',
      groupIdx: null,
      remainIdx: null,
    };
  }

  const combos = [
    [0, 1, 2],
    [0, 1, 3],
    [0, 1, 4],
    [0, 2, 3],
    [0, 2, 4],
    [0, 3, 4],
    [1, 2, 3],
    [1, 2, 4],
    [1, 3, 4],
    [2, 3, 4],
  ];
  let best: EvalResult | null = null;

  for (const combo of combos) {
    const groupCards = combo.map((i) => cards[i]);
    const remain = [0, 1, 2, 3, 4].filter((x) => !combo.includes(x));
    const remainCards = remain.map((i) => cards[i]);

    const vals = groupCards.map((c) => c.value);
    const isTrips = vals[0] === vals[1] && vals[1] === vals[2];

    const opts0 = possiblePoints(groupCards[0].value as string);
    const opts1 = possiblePoints(groupCards[1].value as string);
    const opts2 = possiblePoints(groupCards[2].value as string);

    for (const p0 of opts0) {
      for (const p1 of opts1) {
        for (const p2 of opts2) {
          const sum = p0 + p1 + p2;
          const isPassport = sum % 10 === 0 || isTrips;
          if (!isPassport) continue;

          const ro0 = possiblePoints(remainCards[0].value as string);
          const ro1 = possiblePoints(remainCards[1].value as string);

          for (const r0 of ro0) {
            for (const r1 of ro1) {
              const result = scoreRemain(remainCards, r0, r1, combo, remain, [p0, p1, p2], isTrips);
              if (!best || comparePower(result.power, result.powerSub, best.power, best.powerSub) > 0) {
                best = result;
              }
            }
          }
        }
      }
    }
  }

  if (!best) {
    return {
      power: 1,
      name: '无牛',
      nameEn: 'No Ox',
      multiplier: 1,
      type: 'none',
      groupIdx: null,
      remainIdx: null,
    };
  }

  return best;
}

function scoreRemain(
  remainCards: Card[],
  r0: number,
  r1: number,
  groupIdx: number[],
  remainIdx: number[],
  groupPts: number[],
  isTrips: boolean,
): EvalResult {
  const rv0 = remainCards[0].value as string;
  const rv1 = remainCards[1].value as string;
  const rs0 = remainCards[0].suit;
  const rs1 = remainCards[1].suit;

  const isNgauTonku =
    (rv0 === 'A' && rs0 === '♠' && isFace(rv1)) || (rv1 === 'A' && rs1 === '♠' && isFace(rv0));

  if (isNgauTonku) {
    return {
      power: 9,
      powerSub: 0,
      name: '牛通库',
      nameEn: 'Ngau Tonku',
      multiplier: 5,
      type: 'special',
      groupIdx,
      remainIdx,
      groupPts,
      remainPts: [r0, r1],
      isTrips,
    };
  }

  const isPair = rv0 === rv1;
  const is36Pair = SWING_VALS.has(rv0) && SWING_VALS.has(rv1) && rv0 !== rv1;
  const pairVal = isPair ? rv0 : is36Pair ? '3' : null;

  if (isPair || is36Pair) {
    const rank = CARD_RANK[pairVal as string] || 3;
    return {
      power: 8,
      powerSub: rank,
      name: `双牛${pairVal}`,
      nameEn: `Double-Ox ${pairVal}`,
      multiplier: 3,
      type: 'double',
      groupIdx,
      remainIdx,
      groupPts,
      remainPts: [r0, r1],
      isTrips,
    };
  }

  const score = (r0 + r1) % 10;
  const names = ['牛牛', '牛一', '牛二', '牛三', '牛四', '牛五', '牛六', '牛七', '牛八', '牛九'];
  const ens = [
    'Ox-0 (Ngau Ngau)',
    'Ox-1',
    'Ox-2',
    'Ox-3',
    'Ox-4',
    'Ox-5',
    'Ox-6',
    'Ox-7',
    'Ox-8',
    'Ox-9',
  ];
  const singlePower = score === 0 ? 7 : 6 + score / 10;

  return {
    power: singlePower,
    powerSub: score,
    name: names[score],
    nameEn: ens[score],
    multiplier: 1,
    type: score === 0 ? 'ngau' : 'single',
    groupIdx,
    remainIdx,
    groupPts,
    remainPts: [r0, r1],
    isTrips,
  };
}

function comparePower(pa: number, psa: number | undefined, pb: number, psb: number | undefined): number {
  if (pa !== pb) return pa > pb ? 1 : -1;
  if ((psa || 0) !== (psb || 0)) return (psa || 0) > (psb || 0) ? 1 : -1;
  return 0;
}

/* ── Breakdown view model for the template ── */

export type BreakdownItem =
  | { kind: 'card'; card: Card; gold: boolean; swapped: boolean; usedPt?: number }
  | { kind: 'plus' }
  | { kind: 'equals' }
  | { kind: 'score'; text: string };

export interface BreakdownSection {
  label: string;
  items: BreakdownItem[];
}

export function buildBreakdown(result: EvalResult, cards: Card[]): BreakdownSection[] {
  if (result.type === 'special' && result.power === 10) {
    return [
      {
        label: '五公 · 全花牌',
        items: cards.map((c) => ({ kind: 'card', card: c, gold: true, swapped: false })),
      },
    ];
  }

  if (!result.groupIdx || !result.remainIdx) return [];

  const passportLabel = result.isTrips ? '三条护照 (Trips)' : '凑十护照 (Passport)';
  const sec1Items: BreakdownItem[] = [];
  result.groupIdx.forEach((idx, pos) => {
    const c = cards[idx];
    const usedSwap = SWING_VALS.has(c.value as string) && result.groupPts && result.groupPts[pos] !== basePoint(c.value as string);
    sec1Items.push({ kind: 'card', card: c, gold: true, swapped: !!usedSwap, usedPt: result.groupPts?.[pos] });
    if (pos < 2) sec1Items.push({ kind: 'plus' });
  });
  sec1Items.push({ kind: 'equals' });
  const groupSum = result.isTrips
    ? result.groupIdx.reduce((s, i) => s + basePoint(cards[i].value as string), 0)
    : result.groupPts?.reduce((a, b) => a + b, 0) || 0;
  sec1Items.push({ kind: 'score', text: result.isTrips ? '三条' : String(groupSum) });

  const sec2Items: BreakdownItem[] = [];
  result.remainIdx.forEach((idx, pos) => {
    const c = cards[idx];
    const usedSwap = SWING_VALS.has(c.value as string) && result.remainPts && result.remainPts[pos] !== basePoint(c.value as string);
    sec2Items.push({ kind: 'card', card: c, gold: false, swapped: !!usedSwap, usedPt: result.remainPts?.[pos] });
    if (pos === 0) sec2Items.push({ kind: 'plus' });
  });

  if (result.type !== 'double') {
    sec2Items.push({ kind: 'equals' });
    const remSum = result.remainPts?.reduce((a, b) => a + b, 0) || 0;
    const text =
      result.type === 'ngau' ? `${remSum}→牛牛` : result.type === 'special' ? '通库!' : `${remSum}→${result.powerSub}`;
    sec2Items.push({ kind: 'score', text });
  }

  return [
    { label: passportLabel, items: sec1Items },
    { label: `剩余 → ${result.name}`, items: sec2Items },
  ];
}
