import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  LogCardView,
  MAX_CARDS,
  Settings,
  State,
  Transfer,
  bonusInfo,
  buildLogCards,
  computeRound,
  computeSettlement,
  freshState,
  loadState,
  money,
  nowLabel,
  plural,
  recalcRounds,
  round2,
  saveState,
  signedMoney,
  winText,
} from './big2-logic';

type LogFilter = 'all' | 'win' | 'bonus' | 'settle';

@Component({
  selector: 'app-big2',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './big2.html',
  styleUrl: './big2.css',
})
export class Big2 {
  readonly state = signal<State>(loadState());
  readonly storageWarning = signal(false);
  readonly historyStatus = signal('');

  readonly logOpen = signal(false);
  readonly logFilter = signal<LogFilter>('all');

  readonly settingsOpen = signal(false);
  readonly settingsDraft = signal<Settings | null>(null);
  readonly settingsError = signal('');

  readonly winOpen = signal(false);
  readonly winWinnerIndex = signal<number | null>(null);
  readonly winCards = signal<Record<number, number>>({});
  readonly winError = signal('');

  readonly bonusOpen = signal(false);
  readonly bonusPlayerIndex = signal<number | null>(null);
  readonly bonusType = signal<'royal' | 'four' | 'four2' | null>(null);
  readonly bonusError = signal('');

  readonly settleOpen = signal(false);
  readonly settleTransfers = signal<Transfer[]>([]);

  readonly confirmOpen = signal(false);
  readonly confirmMessage = signal('');
  readonly confirmOkLabel = signal('Confirm');
  private confirmCallback: (() => void) | null = null;

  readonly logFilters: { key: LogFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'win', label: 'Rounds' },
    { key: 'bonus', label: 'Bonuses' },
    { key: 'settle', label: 'Settle Ups' },
  ];

  readonly bonusTypes: { key: 'royal' | 'four' | 'four2'; label: string }[] = [
    { key: 'royal', label: 'Royal Flush' },
    { key: 'four', label: 'Four of a Kind' },
    { key: 'four2', label: 'Four 2s — instant win' },
  ];

  readonly players = computed(() =>
    this.state().settings.names.map((name, i) => ({
      name,
      bal: this.state().balances[i],
    })),
  );

  readonly canUndo = computed(() => this.state().ledger.length > 0);
  readonly canRedo = computed(() => this.state().redo.length > 0);
  readonly redoCount = computed(() => this.state().redo.length);

  readonly logCards = computed<LogCardView[]>(() => buildLogCards(this.state(), this.logFilter()));

  private persist(): void {
    const ok = saveState(this.state());
    this.storageWarning.set(!ok);
  }

  private mutate(fn: (draft: State) => void): void {
    const draft: State = JSON.parse(JSON.stringify(this.state()));
    fn(draft);
    this.state.set(draft);
    this.persist();
  }

  private recordTransaction(type: string, changes: number[], text: string, detail: State['logs'][number]['detail']): void {
    this.mutate((draft) => {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const time = nowLabel();
      const rounded = changes.map(round2);
      rounded.forEach((c, i) => (draft.balances[i] = round2(draft.balances[i] + c)));
      draft.ledger.unshift({ id, time, type, changes: rounded });
      draft.logs.unshift({ id, time, text, detail });
      if (draft.logs.length > 300) draft.logs.pop();
      draft.redo = [];
    });
    this.historyStatus.set('');
  }

  money = money;
  signedMoney = signedMoney;

  showConfirm(message: string, onConfirm: () => void, okLabel = 'Confirm'): void {
    this.confirmMessage.set(message);
    this.confirmOkLabel.set(okLabel);
    this.confirmCallback = onConfirm;
    this.confirmOpen.set(true);
  }

  closeConfirm(): void {
    this.confirmCallback = null;
    this.confirmOpen.set(false);
  }

  confirmOk(): void {
    const cb = this.confirmCallback;
    this.closeConfirm();
    cb?.();
  }

  /* ---------- Undo / Redo ---------- */

  undo(): void {
    if (this.state().ledger.length === 0) return;
    let describeText = '';
    this.mutate((draft) => {
      const row = draft.ledger.shift()!;
      row.changes.forEach((c, i) => (draft.balances[i] = round2(draft.balances[i] - c)));

      let idx = -1;
      if (row.id) idx = draft.logs.findIndex((l) => l.id === row.id);
      else if (draft.logs.length && !draft.logs[0].id) idx = 0;
      const log = idx >= 0 ? draft.logs.splice(idx, 1)[0] : null;

      draft.redo.push({ row, log });
      describeText = this.describe(row, log);
    });
    this.historyStatus.set(`Undone: ${describeText}`);
  }

  redo(): void {
    if (this.state().redo.length === 0) return;
    let describeText = '';
    this.mutate((draft) => {
      const { row, log } = draft.redo.pop()!;
      row.changes.forEach((c, i) => (draft.balances[i] = round2(draft.balances[i] + c)));
      draft.ledger.unshift(row);
      if (log) draft.logs.unshift(log);
      describeText = this.describe(row, log);
    });
    this.historyStatus.set(`Redone: ${describeText}`);
  }

  private describe(row: State['ledger'][number], log: State['logs'][number] | null): string {
    const text = log ? log.text : row.type;
    return text.length > 90 ? text.slice(0, 87) + '…' : text;
  }

  /* ---------- Reset ---------- */

  resetTransactions(): void {
    this.showConfirm(
      "This will clear the transaction log and reset all balances to $0. Settings will be kept. This can't be undone. Continue?",
      () => {
        this.mutate((draft) => {
          draft.logs = [];
          draft.ledger = [];
          draft.redo = [];
          draft.balances = [0, 0, 0, 0];
        });
        this.historyStatus.set('');
      },
    );
  }

  resetAll(): void {
    this.showConfirm(
      'This will clear all balances, logs, and settings, and cannot be undone. Continue?',
      () => {
        try {
          localStorage.removeItem('bigTwoLedger_v1');
        } catch {
          /* ignore */
        }
        this.state.set(freshState());
        this.historyStatus.set('');
        this.settingsOpen.set(false);
      },
    );
  }

  /* ---------- Settings ---------- */

  openSettings(): void {
    this.settingsDraft.set(JSON.parse(JSON.stringify(this.state().settings)));
    this.settingsError.set('');
    this.settingsOpen.set(true);
  }

  updateDraftName(i: number, value: string): void {
    const draft = this.settingsDraft();
    if (!draft) return;
    const names = [...draft.names];
    names[i] = value;
    this.settingsDraft.set({ ...draft, names });
  }

  saveSettings(): boolean {
    const draft = this.settingsDraft();
    if (!draft) return false;

    if (draft.doubleThreshold < 1 || draft.doubleThreshold > MAX_CARDS) {
      this.settingsError.set('Cards for double must be between 1 and 13.');
      return false;
    }
    if (draft.tripleThreshold <= draft.doubleThreshold) {
      this.settingsError.set(
        'Cards for triple must be higher than cards for double (use 14 to turn triple off).',
      );
      return false;
    }

    const names = draft.names.map((v, i) => v.trim() || `Player ${i + 1}`);

    this.mutate((d) => {
      d.settings = { ...draft, names };
    });
    this.settingsOpen.set(false);
    return true;
  }

  recalc(): void {
    this.showConfirm(
      'Save these settings and recalculate every round since the last Settle Up? Balances will be updated to match.',
      () => {
        if (!this.saveSettings()) return;
        let changed = 0;
        let skipped = 0;
        this.mutate((draft) => {
          const r = recalcRounds(draft);
          changed = r.changed;
          skipped = r.skipped;
        });
        this.historyStatus.set(
          changed
            ? `Recalculated ${changed} round${changed === 1 ? '' : 's'}.` +
                (skipped
                  ? ` ${skipped} older round${skipped === 1 ? '' : 's'} had no card counts saved and were left as is.`
                  : '')
            : 'All rounds already match these settings.',
        );
      },
      'Recalculate',
    );
  }

  /* ---------- Win modal ---------- */

  openWinModal(): void {
    this.winWinnerIndex.set(null);
    this.winCards.set({});
    this.winError.set('');
    this.winOpen.set(true);
  }

  selectWinner(i: number): void {
    this.winWinnerIndex.set(i);
  }

  updateWinCards(i: number, value: number): void {
    let n = isNaN(value) ? 0 : Math.round(value);
    if (n < 0) n = 0;
    if (n > MAX_CARDS) n = MAX_CARDS;
    this.winCards.set({ ...this.winCards(), [i]: n });
  }

  readonly winComputed = computed(() => {
    const winner = this.winWinnerIndex();
    if (winner === null) return null;
    const cards = this.state().settings.names.map((_, i) => this.winCards()[i] || 0);
    return computeRound(this.state().settings, winner, cards);
  });

  confirmWin(): void {
    const winner = this.winWinnerIndex();
    if (winner === null) {
      this.winError.set('Please select the winner first.');
      return;
    }
    const r = this.winComputed()!;
    this.recordTransaction('Win', r.changes, winText(this.state().settings, winner, r), {
      kind: 'win',
      winner,
      losers: r.losers,
      pairs: r.pairs,
    });
    this.winOpen.set(false);
  }

  /* ---------- Bonus modal ---------- */

  openBonusModal(): void {
    this.bonusPlayerIndex.set(null);
    this.bonusType.set(null);
    this.bonusError.set('');
    this.bonusOpen.set(true);
  }

  selectBonusPlayer(i: number): void {
    this.bonusPlayerIndex.set(i);
  }

  selectBonusType(t: 'royal' | 'four' | 'four2'): void {
    this.bonusType.set(t);
  }

  readonly bonusComputed = computed(() => {
    const p = this.bonusPlayerIndex();
    const type = this.bonusType();
    if (p === null || !type) return null;
    const { label, amount, instantWin } = bonusInfo(this.state().settings, type);
    const others = this.state().settings.names.length - 1;
    const total = round2(amount * others);
    return { label, amount, instantWin, total, name: this.state().settings.names[p] };
  });

  confirmBonus(): void {
    if (this.bonusPlayerIndex() === null) {
      this.bonusError.set('Please select the player who earned the bonus.');
      return;
    }
    if (!this.bonusType()) {
      this.bonusError.set('Please select a bonus type.');
      return;
    }
    const p = this.bonusPlayerIndex()!;
    const b = this.bonusComputed()!;
    const changes = this.state().settings.names.map((_, i) => (i === p ? b.total : -b.amount));
    const text = b.instantWin
      ? `${b.name} won with Four 2s: each other player -${money(b.amount)} (13 cards ×3) → ${b.name} +${money(b.total)}`
      : `${b.name} earned a ${b.label} bonus: each other player -${money(b.amount)} → ${b.name} +${money(b.total)}`;
    this.recordTransaction(b.label, changes, text, {
      kind: b.instantWin ? 'four2' : 'bonus',
      player: p,
      amount: b.amount,
      total: b.total,
    });
    this.bonusOpen.set(false);
  }

  /* ---------- Settle up ---------- */

  openSettle(): void {
    this.settleTransfers.set(computeSettlement(this.state().balances));
    this.settleOpen.set(true);
  }

  markSettled(): void {
    this.showConfirm(
      'Record these payments as done and reset every balance to $0? The settlement is saved in the log.',
      () => {
        const names = this.state().settings.names;
        const transfers = computeSettlement(this.state().balances);
        const changes = this.state().balances.map((b) => round2(-b));
        this.recordTransaction(
          'Settle Up',
          changes,
          'Settled up: ' +
            transfers.map((t) => `${names[t.from]} paid ${names[t.to]} ${money(t.amount)}`).join(', ') +
            '. All balances reset to $0.',
          { kind: 'settle', transfers },
        );
        this.settleOpen.set(false);
      },
      'Mark as Settled',
    );
  }

  /* ---------- Log modal ---------- */

  openLog(): void {
    this.logOpen.set(true);
  }

  setLogFilter(f: LogFilter): void {
    this.logFilter.set(f);
  }
}
