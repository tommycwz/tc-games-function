import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    title: 'Games Tools',
  },
  {
    path: 'mahjong-position',
    loadComponent: () =>
      import('./pages/mahjong-position/mahjong-position').then((m) => m.MahjongPosition),
    title: 'Mahjong Position',
  },
  {
    path: 'mahjong-rules',
    loadComponent: () =>
      import('./pages/mahjong-rules/mahjong-rules').then((m) => m.MahjongRules),
    title: 'Mahjong Rules',
  },
  {
    path: 'balancer',
    loadComponent: () => import('./pages/balancer/balancer').then((m) => m.Balancer),
    title: 'Score Balancer',
  },
  {
    path: 'dou-niu',
    loadComponent: () => import('./pages/dou-niu/dou-niu').then((m) => m.DouNiu),
    title: 'Dou Niu Calculator',
  },
  {
    path: 'big2',
    loadComponent: () => import('./pages/big2/big2').then((m) => m.Big2),
    title: 'Big 2 Ledger',
  },
  {
    path: 'players',
    loadComponent: () => import('./pages/players/players').then((m) => m.Players),
    title: 'Players',
  },
  { path: '**', redirectTo: '' },
];
