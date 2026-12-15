import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

const WINDS = ['東', '南', '西', '北'];
const SEAT_ORDER = ['bottom', 'right', 'top', 'left'] as const;
type SeatPos = (typeof SEAT_ORDER)[number];

interface Seat {
  pos: SeatPos;
  name: string;
  wind: string;
  isDealer: boolean;
}

@Component({
  selector: 'app-mahjong-position',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './mahjong-position.html',
  styleUrl: './mahjong-position.css',
})
export class MahjongPosition {
  readonly names = signal<Record<SeatPos, string>>({
    bottom: '玩家一',
    right: '玩家二',
    top: '玩家三',
    left: '玩家四',
  });

  readonly dealerSeatIndex = signal(0);
  readonly roundWindIndex = signal(0);
  readonly starterSeat = signal<SeatPos>('bottom');

  readonly roundWindText = computed(() => WINDS[this.roundWindIndex()]);

  readonly seats = computed<Seat[]>(() => {
    const dealerIdx = this.dealerSeatIndex();
    const names = this.names();
    return SEAT_ORDER.map((pos, i) => {
      const windIndex = (i - dealerIdx + SEAT_ORDER.length) % SEAT_ORDER.length;
      return {
        pos,
        name: names[pos],
        wind: WINDS[windIndex],
        isDealer: i === dealerIdx,
      };
    });
  });

  readonly seatOptions = SEAT_ORDER;

  renameSeat(pos: SeatPos, el: HTMLElement): void {
    const newName = el.textContent?.trim() || this.names()[pos];
    this.names.set({ ...this.names(), [pos]: newName });
    el.textContent = newName;
  }

  onNameKeydown(event: KeyboardEvent, el: HTMLElement): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      el.blur();
    }
  }

  setStarter(): void {
    this.dealerSeatIndex.set(SEAT_ORDER.indexOf(this.starterSeat()));
    this.roundWindIndex.set(0);
  }

  nextRound(): void {
    const next = (this.dealerSeatIndex() + 1) % SEAT_ORDER.length;
    this.dealerSeatIndex.set(next);
    if (next === 0) {
      this.roundWindIndex.set((this.roundWindIndex() + 1) % WINDS.length);
    }
  }
}
