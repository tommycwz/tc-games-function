export const STORAGE_KEY = 'bigTwoLedger_v1';
export const MAX_CARDS = 13;
export const FOUR2_CARDS = 13;
export const FOUR2_MULT = 3;

export interface Settings {
  names: string[];
  winAmount: number;
  perCard: number;
  doubleThreshold: number;
  tripleThreshold: number;
  loserSettle: boolean;
  royalBonus: number;
  fourBonus: number;
}

export interface LedgerRow {
  id: string;
  time: string;
  type: string;
  changes: number[];
}

export interface WinDetail {
  kind: 'win';
  winner: number;
  losers: LoserInfo[];
  pairs: PairInfo[];
}
export interface BonusDetail {
  kind: 'bonus' | 'four2';
  player: number;
  amount: number;
  total: number;
}
export interface SettleDetail {
  kind: 'settle';
  transfers: Transfer[];
}
export type LogDetail = WinDetail | BonusDetail | SettleDetail;

export interface LogEntry {
  id: string;
  time: string;
  text: string;
  detail: LogDetail | null;
}

export interface RedoEntry {
  row: LedgerRow;
  log: LogEntry | null;
}

export interface State {
  settings: Settings;
  balances: number[];
  logs: LogEntry[];
  ledger: LedgerRow[];
  redo: RedoEntry[];
}

export interface LoserInfo {
  index: number;
  cards: number;
  mult: number;
  penalty: number;
  toWinner: number;
}

export interface PairInfo {
  from: number;
  to: number;
  amount: number;
}

export interface Transfer {
  from: number;
  to: number;
  amount: number;
}

export const defaultSettings = (): Settings => ({
  names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
  winAmount: 3.0,
  perCard: 1.0,
  doubleThreshold: 9,
  tripleThreshold: 12,
  loserSettle: true,
  royalBonus: 1.0,
  fourBonus: 1.0,
});

export const freshState = (): State => ({
  settings: defaultSettings(),
  balances: [0, 0, 0, 0],
  logs: [],
  ledger: [],
  redo: [],
});

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    return {
      settings: { ...defaultSettings(), ...parsed.settings },
      balances: parsed.balances && parsed.balances.length === 4 ? parsed.balances : [0, 0, 0, 0],
      logs: parsed.logs || [],
      ledger: parsed.ledger || [],
      redo: parsed.redo || [],
    };
  } catch {
    return freshState();
  }
}

export function saveState(state: State): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function money(n: number): string {
  n = round2(n);
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.abs(n).toFixed(2);
}

export function signedMoney(n: number): string {
  n = round2(n);
  return (n > 0 ? '+' : '') + money(n);
}

export function nowLabel(): string {
  const d = new Date();
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function multiplierFor(settings: Settings, cards: number): number {
  if (cards >= settings.tripleThreshold) return 3;
  if (cards >= settings.doubleThreshold) return 2;
  return 1;
}

export function penaltyFor(settings: Settings, cards: number): number {
  return round2(cards * settings.perCard * multiplierFor(settings, cards));
}

export interface RoundResult {
  changes: number[];
  losers: LoserInfo[];
  pairs: PairInfo[];
}

export function computeRound(settings: Settings, winnerIndex: number, cardsByIndex: number[]): RoundResult {
  const changes = settings.names.map(() => 0);
  const losers: LoserInfo[] = [];

  settings.names.forEach((_, i) => {
    if (i === winnerIndex) return;
    const cards = cardsByIndex[i] || 0;
    const mult = multiplierFor(settings, cards);
    const penalty = penaltyFor(settings, cards);
    const toWinner = round2(penalty + settings.winAmount);
    losers.push({ index: i, cards, mult, penalty, toWinner });
    changes[i] -= toWinner;
    changes[winnerIndex] += toWinner;
  });

  const pairs: PairInfo[] = [];
  if (settings.loserSettle) {
    for (let a = 0; a < losers.length; a++) {
      for (let b = a + 1; b < losers.length; b++) {
        const cardDiff = losers[a].cards - losers[b].cards;
        if (cardDiff === 0) continue;
        const payer = cardDiff > 0 ? losers[a] : losers[b];
        const payee = cardDiff > 0 ? losers[b] : losers[a];
        const amount = round2(Math.abs(cardDiff) * settings.perCard * payer.mult);
        changes[payer.index] -= amount;
        changes[payee.index] += amount;
        pairs.push({ from: payer.index, to: payee.index, amount });
      }
    }
  }

  return { changes: changes.map(round2), losers, pairs };
}

export function winText(settings: Settings, winner: number, r: RoundResult): string {
  const names = settings.names;
  const winnerName = names[winner];
  const toWinner = r.losers
    .map(
      (l) =>
        `${names[l.index]} ${money(l.toWinner)} (${plural(l.cards, 'card')}${l.mult > 1 ? ', ×' + l.mult : ''})`,
    )
    .join(', ');
  let txt = `${winnerName} won the round. Paid to ${winnerName}: ${toWinner}.`;
  if (r.pairs.length) {
    txt += ` Between losers: ${r.pairs.map((p) => `${names[p.from]} → ${names[p.to]} ${money(p.amount)}`).join(', ')}.`;
  }
  return txt;
}

export function bonusInfo(
  settings: Settings,
  type: 'royal' | 'four' | 'four2',
): { label: string; amount: number; instantWin?: boolean } {
  if (type === 'royal') return { label: 'Royal Flush', amount: settings.royalBonus };
  if (type === 'four') return { label: 'Four of a Kind', amount: settings.fourBonus };
  return {
    label: 'Four 2s',
    amount: round2(FOUR2_CARDS * settings.perCard * FOUR2_MULT),
    instantWin: true,
  };
}

export function computeSettlement(balances: number[]): Transfer[] {
  interface Entry {
    i: number;
    amt: number;
  }
  const debtors: Entry[] = [];
  const creditors: Entry[] = [];
  balances.forEach((b, i) => {
    const c = Math.round(b * 100);
    if (c < 0) debtors.push({ i, amt: -c });
    else if (c > 0) creditors.push({ i, amt: c });
  });
  const transfers: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);
    const d = debtors[0];
    const c = creditors[0];
    const x = Math.min(d.amt, c.amt);
    transfers.push({ from: d.i, to: c.i, amount: x / 100 });
    d.amt -= x;
    c.amt -= x;
    if (d.amt === 0) debtors.shift();
    if (c.amt === 0) creditors.shift();
  }
  return transfers;
}

export function kindOf(row: LedgerRow): 'win' | 'settle' | 'bonus' {
  if (row.type === 'Win' || row.type === 'Four 2s') return 'win';
  if (row.type === 'Settle Up') return 'settle';
  return 'bonus';
}

/* ── Log card view model, ported from renderLogs() ── */

export interface BdLine {
  from: string;
  to: string;
  amount: string;
}

export interface LogCardView {
  key: string;
  kind: 'win' | 'bonus' | 'settle';
  badge: string;
  time: string;
  winnerName: string | null;
  titleSuffix: string;
  cardsSummary: string | null;
  arrowLines: BdLine[];
  pairLines: BdLine[];
  settleLines: BdLine[];
  chips: { name: string; value: string; cls: 'pos' | 'neg' | 'zero' }[];
  highlight: number;
  fallbackText: string | null;
  hasBreakdown: boolean;
}

export function buildLogCards(state: State, filter: 'all' | 'win' | 'bonus' | 'settle'): LogCardView[] {
  const names = state.settings.names;
  if (state.ledger.length === 0) return [];

  const logsById = new Map<string, LogEntry>();
  state.logs.forEach((l) => {
    if (l.id) logsById.set(l.id, l);
  });
  const legacyLogs = state.logs.filter((l) => !l.id);
  let legacyIdx = 0;

  const roundNo: Record<number, number> = {};
  let count = 0;
  for (let i = state.ledger.length - 1; i >= 0; i--) {
    if (kindOf(state.ledger[i]) === 'win') roundNo[i] = ++count;
  }

  const result: LogCardView[] = [];

  state.ledger.forEach((row, idx) => {
    const log = row.id ? logsById.get(row.id) : legacyLogs[legacyIdx++];
    const kind = kindOf(row);
    if (filter !== 'all' && filter !== kind) return;

    const d = log?.detail;
    let badge = '';
    let winnerName: string | null = null;
    let titleSuffix = '';
    let cardsSummary: string | null = null;
    let arrowLines: BdLine[] = [];
    let pairLines: BdLine[] = [];
    let settleLines: BdLine[] = [];
    let highlight = -1;
    let fallbackText: string | null = null;

    if (kind === 'win' && row.type === 'Four 2s') {
      badge = `Round ${roundNo[idx]} · Four 2s`;
      const p = d && d.kind === 'bonus' ? d.player : row.changes.findIndex((c) => c > 0);
      highlight = p;
      winnerName = names[p];
      titleSuffix = 'won with Four 2s';
      cardsSummary = 'Everyone else 13 cards ×3';
      arrowLines = names
        .map((n, i) => ({ i, v: round2(row.changes[i] || 0) }))
        .filter(({ i, v }) => i !== p && v < 0)
        .map(({ i, v }) => ({ from: names[i], to: names[p], amount: money(-v) }));
    } else if (kind === 'win') {
      badge = `Round ${roundNo[idx]}`;
      if (d && d.kind === 'win') {
        highlight = d.winner;
        winnerName = names[d.winner];
        titleSuffix = 'won';
        cardsSummary = d.losers
          .map((l) => `${names[l.index]} ${l.cards}${l.mult > 1 ? ` ×${l.mult}` : ''}`)
          .join(' · ');
        arrowLines = d.losers.map((l) => ({ from: names[l.index], to: names[d.winner], amount: money(l.toWinner) }));
        pairLines = d.pairs.map((p) => ({ from: names[p.from], to: names[p.to], amount: money(p.amount) }));
      } else {
        const w = row.changes.findIndex((c) => c > 0 && c === Math.max(...row.changes));
        highlight = w;
        winnerName = w >= 0 ? names[w] : null;
        titleSuffix = w >= 0 ? 'won' : '';
        if (!titleSuffix) badge = badge || 'Round';
      }
    } else if (kind === 'bonus') {
      badge = row.type;
      const p = d && d.kind !== 'win' && d.kind !== 'settle' ? d.player : row.changes.findIndex((c) => c > 0);
      highlight = p;
      winnerName = p >= 0 ? names[p] : null;
      titleSuffix = 'bonus';
      if (p >= 0) {
        arrowLines = names
          .map((n, i) => ({ i, v: round2(row.changes[i] || 0) }))
          .filter(({ i, v }) => i !== p && v < 0)
          .map(({ i, v }) => ({ from: names[i], to: names[p], amount: money(-v) }));
      }
    } else {
      badge = 'Settle Up';
      titleSuffix = 'Settled up';
      if (d && d.kind === 'settle') {
        settleLines = d.transfers.map((t) => ({ from: names[t.from], to: names[t.to], amount: money(t.amount) }));
      }
    }

    if (!d && log && row.type === 'Win') {
      fallbackText = log.text;
    }
    if (!d && log && kind === 'settle') {
      settleLines = [];
      fallbackText = log.text;
    }

    const chips = names.map((n, i) => {
      const v = round2(row.changes[i] || 0);
      const cls: 'pos' | 'neg' | 'zero' = v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero';
      return { name: n, value: v === 0 ? '—' : signedMoney(v), cls };
    });

    result.push({
      key: row.id || `idx-${idx}`,
      kind,
      badge,
      time: row.time,
      winnerName,
      titleSuffix,
      cardsSummary,
      arrowLines,
      pairLines,
      settleLines,
      chips,
      highlight,
      fallbackText,
      hasBreakdown: arrowLines.length > 0 || pairLines.length > 0 || !!fallbackText,
    });
  });

  return result;
}

/**
 * Recalculates every 'Win' round since the last Settle Up from its saved card
 * counts, using the current settings. Mutates `state` in place (balances,
 * ledger rows, log text/detail) and returns how many rows changed/were skipped.
 */
export function recalcRounds(state: State): { changed: number; skipped: number } {
  const logsById = new Map<string, LogEntry>();
  state.logs.forEach((l) => {
    if (l.id) logsById.set(l.id, l);
  });
  const lastSettle = state.ledger.findIndex((r) => r.type === 'Settle Up');
  const limit = lastSettle === -1 ? state.ledger.length : lastSettle;
  let changed = 0;
  let skipped = 0;

  for (let i = 0; i < limit; i++) {
    const row = state.ledger[i];
    if (row.type !== 'Win') continue;
    const log = row.id ? logsById.get(row.id) : undefined;
    const d = log?.detail;
    if (!d || d.kind !== 'win') {
      skipped++;
      continue;
    }
    const cards = state.settings.names.map(() => 0);
    d.losers.forEach((l) => {
      cards[l.index] = l.cards;
    });
    const r = computeRound(state.settings, d.winner, cards);
    const same = r.changes.every((c, k) => round2(c) === round2(row.changes[k] || 0));
    if (same) continue;
    r.changes.forEach((c, k) => {
      state.balances[k] = round2(state.balances[k] + (c - (row.changes[k] || 0)));
    });
    row.changes = r.changes;
    if (log) {
      log.detail = { kind: 'win', winner: d.winner, losers: r.losers, pairs: r.pairs };
      log.text = winText(state.settings, d.winner, r);
    }
    changed++;
  }
  state.redo = [];
  return { changed, skipped };
}
