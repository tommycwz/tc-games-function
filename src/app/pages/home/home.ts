import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface MenuItem {
  path: string;
  icon: string;
  title: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly items: MenuItem[] = [
    { path: '/mahjong-position', icon: '🀄', title: 'Mahjong Position' },
    { path: '/mahjong-rules', icon: '🀄', title: 'Mahjong Rules' },
    { path: '/balancer', icon: '⚖️', title: 'Score Balancer' },
    { path: '/players', icon: '🧮', title: 'Players Score Tracker' },
    { path: '/dou-niu', icon: '🃏', title: 'Dou Niu Calculator' },
    { path: '/big2', icon: '♣️', title: 'Big 2 Ledger' },
  ];
}
