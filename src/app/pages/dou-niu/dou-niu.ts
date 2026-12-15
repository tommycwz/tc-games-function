import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Card,
  SUITS,
  SUIT_NAMES,
  SWING_VALS,
  VALUES,
  buildBreakdown,
  evaluateHand,
  isFace,
  isRed,
} from './dou-niu-logic';

const LABELS = ['一', '二', '三', '四', '五'];

@Component({
  selector: 'app-dou-niu',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dou-niu.html',
  styleUrl: './dou-niu.css',
})
export class DouNiu {
  readonly values = VALUES;
  readonly suits = SUITS;
  readonly suitNames = SUIT_NAMES;
  readonly labels = LABELS;
  readonly isFace = isFace;
  readonly isRed = isRed;
  readonly isSwing = (v: string) => SWING_VALS.has(v);

  readonly cards = signal<Card[]>(Array.from({ length: 5 }, () => ({ value: null, suit: '♠' })));
  readonly activeCard = signal(-1);
  readonly resultVisible = signal(false);
  readonly shaking = signal<Set<number>>(new Set());
  readonly refOpen = signal(false);

  readonly result = computed(() => {
    const cards = this.cards();
    if (cards.some((c) => !c.value)) return null;
    return evaluateHand(cards);
  });

  readonly displayResult = computed(() => (this.resultVisible() ? this.result() : null));

  readonly breakdown = computed(() => {
    const r = this.displayResult();
    return r ? buildBreakdown(r, this.cards()) : [];
  });

  readonly highlightedIndices = computed<Set<number>>(() => {
    const r = this.displayResult();
    if (!r) return new Set();
    if (r.type === 'special' && r.power === 10) return new Set([0, 1, 2, 3, 4]);
    return new Set(r.groupIdx ?? []);
  });

  readonly badge = computed(() => {
    const r = this.displayResult();
    if (!r) return null;
    const map: Record<string, [string, string]> = {
      special: ['badge-special', r.power === 10 ? '最高牌型' : '特殊牌型'],
      double: ['badge-double', '双牛'],
      ngau: ['badge-single', '牛牛'],
      single: ['badge-single', '单牛'],
      none: ['badge-none', '无牛'],
    };
    const [cls, text] = map[r.type] || ['badge-none', ''];
    return { cls, text };
  });

  readonly multClass = computed(() => {
    const r = this.displayResult();
    if (!r) return 'mult-dim';
    if (r.multiplier === 7 || r.multiplier === 5) return 'mult-gold';
    if (r.multiplier === 3) return 'mult-purple';
    return 'mult-dim';
  });

  openSheet(i: number): void {
    this.activeCard.set(i);
  }

  closeSheet(): void {
    const was = this.activeCard();
    this.activeCard.set(-1);
    if (was >= 0) this.resultVisible.set(true);
  }

  setValue(value: string): void {
    const i = this.activeCard();
    if (i < 0) return;
    const cards = [...this.cards()];
    cards[i] = { ...cards[i], value };
    this.cards.set(cards);
  }

  setSuit(suit: string): void {
    const i = this.activeCard();
    if (i < 0) return;
    const cards = [...this.cards()];
    cards[i] = { ...cards[i], suit };
    this.cards.set(cards);
  }

  calculate(): void {
    const cards = this.cards();
    if (cards.some((c) => !c.value)) {
      const missing = new Set<number>();
      cards.forEach((c, i) => {
        if (!c.value) missing.add(i);
      });
      this.shaking.set(missing);
      setTimeout(() => this.shaking.set(new Set()), 400);
      return;
    }
    this.resultVisible.set(true);
    setTimeout(() => {
      document.getElementById('resultPanel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  resetCards(): void {
    this.cards.set(Array.from({ length: 5 }, () => ({ value: null, suit: '♠' })));
    this.resultVisible.set(false);
  }

  toggleRef(): void {
    this.refOpen.set(!this.refOpen());
  }
}
