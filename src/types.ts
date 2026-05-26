/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type BlockType =
  | 'ground'      // Tanah padat berlapis rumput
  | 'brick'       // Batu bata (bisa hancur)
  | 'box'         // Blok misteri berisikan koin
  | 'box_empty'   // Blok misteri kosong setelah dipukul
  | 'pipe'        // Pipa hijau retro
  | 'spike'       // Duri mematikan
  | 'spring'      // Pegas pendorong lompatan tinggi
  | 'flag'        // Tiang bendera finish
  | 'lava'        // Lahar membara di bagian bawah
  | 'cloud';      // Awan background/semisolid

export interface Tile {
  id: string;
  x: number; // Posisi absolut X
  y: number; // Posisi absolut Y
  gridX: number; // Posisi koordinat grid X
  gridY: number; // Posisi koordinat grid Y
  type: BlockType;
  hitTimer?: number; // Animasi goyang jika dipukul
  hasCoin?: boolean; // Khusus box
}

export type EnemyType = 'goomba' | 'turtle' | 'piranha';

export interface Enemy {
  id: string;
  x: number;
  y: number;
  startX: number; // titik acuan patroli
  vx: number;
  vy: number;
  width: number;
  height: number;
  type: EnemyType;
  isDead: boolean;
  deadTimer: number; // durasi tampilan mati sebelum hilang
  patrolRange: number;
  direction: number; // -1 untuk kiri, 1 untuk kanan
}

export interface Coin {
  id: string;
  gridX: number;
  gridY: number;
  x: number;
  y: number;
  width: number;
  height: number;
  collected: boolean;
  bounceY?: number; // Animasi koin melayang saat diambil dari box
  isFloating?: boolean; // Koin liar melayang di dunia permainan
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  health: number;
  maxHealth: number;
  coins: number;
  score: number;
  isGrounded: boolean;
  isJumping: boolean;
  isInvulnerable: boolean;
  invulnerableTimer: number;
  facing: 'left' | 'right';
  animFrame: number;
  animTimer: number;
  state: 'idle' | 'run' | 'jump' | 'hurt' | 'dead';
  powerState: 'normal' | 'super'; // super: ukuran membesar, punya tambahan 1 HP
}

export interface GameLevel {
  id: number;
  name: string;
  gridWidth: number; // panjang level dalam satuan grid
  gridHeight: number; // tinggi level dalam satuan grid (default 15)
  tiles: Tile[];
  enemies: Enemy[];
  coins: Coin[];
  bgStyle: 'sky' | 'underground' | 'sunset' | 'castle';
}
