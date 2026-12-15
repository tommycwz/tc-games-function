import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

interface PlayerCard {
  name: string;
  total: number;
  input: number;
  mode: 1 | -1;
}

const STORAGE_KEY = 'players_result';

@Component({
  selector: 'app-players',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './players.html',
  styleUrl: './players.css',
})
export class Players {
  readonly count = signal(4);
  readonly players = signal<PlayerCard[]>([]);

  constructor() {
    this.initGame();
  }

  onCountChange(value: number): void {
    this.count.set(value > 0 ? value : 1);
    this.initGame();
  }

  initGame(): void {
    const count = this.count();
    const saved = this.loadSaved();
    const players: PlayerCard[] = [];
    for (let i = 1; i <= count; i++) {
      const data = saved[i] || { name: `Player ${i}`, total: 0 };
      players.push({ name: data.name, total: data.total, input: 0, mode: 1 });
    }
    this.players.set(players);
  }

  private loadSaved(): Record<number, { name: string; total: number }> {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  setMode(index: number, mode: 1 | -1): void {
    const players = [...this.players()];
    players[index] = { ...players[index], mode };
    this.players.set(players);
  }

  updateInput(index: number, value: number): void {
    const players = [...this.players()];
    players[index] = { ...players[index], input: isNaN(value) ? 0 : value };
    this.players.set(players);
  }

  commitValue(index: number): void {
    const players = [...this.players()];
    const p = players[index];
    players[index] = { ...p, total: p.total + p.input * p.mode, input: 0 };
    this.players.set(players);
  }

  selectAll(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  clearInput(index: number): void {
    const players = [...this.players()];
    players[index] = { ...players[index], input: 0 };
    this.players.set(players);
  }

  rename(index: number): void {
    const current = this.players()[index];
    const n = prompt('New Name:', current.name);
    if (n) {
      const players = [...this.players()];
      players[index] = { ...players[index], name: n };
      this.players.set(players);
    }
  }

  resetEverything(): void {
    if (confirm('Reset all players to 0?')) {
      localStorage.removeItem(STORAGE_KEY);
      this.initGame();
    }
  }

  saveData(): void {
    const results: Record<number, { name: string; total: number }> = {};
    this.players().forEach((p, i) => {
      results[i + 1] = { name: p.name, total: p.total };
    });

    const jsonStr = JSON.stringify(results, null, 4);
    localStorage.setItem(STORAGE_KEY, jsonStr);

    const blob = new Blob([jsonStr], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'result.json';
    a.click();
    URL.revokeObjectURL(a.href);
    alert('Data saved to browser and result.json downloaded!');
  }
}
