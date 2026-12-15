import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface Player {
  name: string;
  raw: number;
}

interface PlayerRow extends Player {
  index: number;
  dotClass: string;
  conv: number;
  diff: number;
  diffClass: 'diff-pos' | 'diff-neg' | 'diff-zero';
  diffSign: string;
  diffLabel: string;
}

const DOT_COLORS = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'];

@Component({
  selector: 'app-balancer',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './balancer.html',
  styleUrl: './balancer.css',
})
export class Balancer {
  readonly baseline = signal(100);
  readonly target = signal(20);

  readonly players = signal<Player[]>([
    { name: 'Player 1', raw: 100 },
    { name: 'Player 2', raw: 100 },
    { name: 'Player 3', raw: 100 },
    { name: 'Player 4', raw: 100 },
  ]);

  readonly effectiveTarget = computed(() => {
    const t = this.target();
    return isNaN(t) || t <= 0 ? 20 : t;
  });

  readonly expectedTotal = computed(() => this.effectiveTarget() * this.players().length);

  readonly rows = computed<PlayerRow[]>(() => {
    const target = this.effectiveTarget();
    return this.players().map((p, i) => {
      const raw = isNaN(p.raw) ? 0 : p.raw;
      const conv = (raw / 100) * target;
      const diff = conv - target;
      const diffClass = diff > 0.005 ? 'diff-pos' : diff < -0.005 ? 'diff-neg' : 'diff-zero';
      const diffSign = diff > 0.005 ? '▲' : diff < -0.005 ? '▼' : '=';
      const diffLabel = Math.abs(diff) < 0.005 ? '0.00' : (diff > 0 ? '+' : '') + diff.toFixed(2);
      return {
        ...p,
        raw,
        index: i,
        dotClass: DOT_COLORS[i % DOT_COLORS.length],
        conv,
        diff,
        diffClass,
        diffSign,
        diffLabel,
      };
    });
  });

  readonly totalRaw = computed(() => this.rows().reduce((sum, r) => sum + r.raw, 0));
  readonly totalConv = computed(() => this.rows().reduce((sum, r) => sum + r.conv, 0));
  readonly totalDiff = computed(() => this.rows().reduce((sum, r) => sum + r.diff, 0));

  readonly status = computed(() => {
    const totalDiff = this.totalDiff();
    const totalConv = this.totalConv();
    const expected = this.expectedTotal();
    if (Math.abs(totalDiff) < 0.01) {
      return { kind: 'balanced' as const, text: '✓ Perfectly Balanced — all players equal the target total' };
    }
    const over = totalDiff > 0;
    return {
      kind: 'unbalanced' as const,
      text: `${over ? '▲ Over' : '▼ Under'} by ${Math.abs(totalDiff).toFixed(2)} pts · expected ${expected.toFixed(2)}, got ${totalConv.toFixed(2)}`,
    };
  });

  onBaselineChange(value: number): void {
    const newBaseline = isNaN(value) || value <= 0 ? 100 : value;
    this.baseline.set(newBaseline);
    this.players.set(this.players().map((p) => ({ ...p, raw: newBaseline })));
  }

  updateRaw(index: number, value: number): void {
    const players = [...this.players()];
    players[index] = { ...players[index], raw: isNaN(value) ? 0 : value };
    this.players.set(players);
  }

  rename(index: number, name: string): void {
    const players = [...this.players()];
    const trimmed = name.trim();
    players[index] = { ...players[index], name: trimmed || `Player ${index + 1}` };
    this.players.set(players);
  }

  addPlayer(): void {
    const n = this.players().length + 1;
    this.players.set([...this.players(), { name: `Player ${n}`, raw: this.baseline() }]);
  }

  removePlayer(index: number): void {
    if (this.players().length <= 1) return;
    this.players.set(this.players().filter((_, i) => i !== index));
  }
}
