/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameLevel, Tile, Enemy, Coin, BlockType, EnemyType } from '../types';

// Helper to generate a unique ID
function randomId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Helper to spawn a tile
function createTile(gridX: number, gridY: number, type: BlockType, hasCoin = false): Tile {
  return {
    id: `tile-${gridX}-${gridY}-${randomId()}`,
    gridX,
    gridY,
    x: gridX * 40,
    y: gridY * 40,
    type,
    hasCoin,
  };
}

// Helper to spawn an enemy
function createEnemy(gridX: number, gridY: number, type: EnemyType, patrolRange = 120): Enemy {
  const width = type === 'turtle' ? 36 : 32;
  const height = type === 'turtle' ? 44 : 32;
  return {
    id: `enemy-${gridX}-${gridY}-${randomId()}`,
    x: gridX * 40,
    y: gridY * 40 + (40 - height), // tempel di atas tanah
    startX: gridX * 40,
    vx: type === 'turtle' ? -1.5 : -1.0, // kura-kura jalan lebih cepat
    vy: 0,
    width,
    height,
    type,
    isDead: false,
    deadTimer: 0,
    patrolRange,
    direction: -1,
  };
}

// Helper to spawn a coin
function createCoin(gridX: number, gridY: number, isFloating = true): Coin {
  return {
    id: `coin-${gridX}-${gridY}-${randomId()}`,
    gridX,
    gridY,
    x: gridX * 40 + 10,
    y: gridY * 40 + 10,
    width: 20,
    height: 20,
    collected: false,
    isFloating,
  };
}

export function getDefaultLevels(): GameLevel[] {
  const levels: GameLevel[] = [];

  // ==========================================
  // LEVEL 1: Petualangan Padang Rumput (Sky / Overworld)
  // ==========================================
  const lvl1Tiles: Tile[] = [];
  const lvl1Enemies: Enemy[] = [];
  const lvl1Coins: Coin[] = [];
  const lvl1Width = 120; // grid length

  // 1. Buat tanah dasar dengan beberapa jurang (pits)
  for (let x = 0; x < lvl1Width; x++) {
    // Lewati beberapa kolom untuk membuat jurang (pits)
    if ((x >= 28 && x <= 30) || (x >= 55 && x <= 58) || (x >= 85 && x <= 88)) {
      continue;
    }

    // Tanah dasar baris 13-14
    lvl1Tiles.push(createTile(x, 13, 'ground'));
    lvl1Tiles.push(createTile(x, 14, 'ground'));
  }

  // 2. Tambah rintangan pipa hijau (Pipes)
  lvl1Tiles.push(createTile(15, 12, 'pipe'));
  lvl1Tiles.push(createTile(15, 11, 'pipe')); // pipa tinggi 2 blok
  
  lvl1Tiles.push(createTile(38, 12, 'pipe'));
  lvl1Tiles.push(createTile(38, 11, 'pipe'));
  lvl1Tiles.push(createTile(38, 10, 'pipe')); // pipa tinggi 3 blok

  lvl1Tiles.push(createTile(72, 12, 'pipe'));
  lvl1Tiles.push(createTile(72, 11, 'pipe'));

  // 3. Tambahkan Tumpukan Bata (Bricks) dan Blok Misteri (Boxes)
  // Struktur pertama
  lvl1Tiles.push(createTile(20, 9, 'brick'));
  lvl1Tiles.push(createTile(21, 9, 'box', true));
  lvl1Tiles.push(createTile(22, 9, 'brick'));
  lvl1Tiles.push(createTile(23, 9, 'box', true));
  lvl1Tiles.push(createTile(24, 9, 'brick'));
  // Koin melayang di atas struktur bata
  lvl1Coins.push(createCoin(21, 6));
  lvl1Coins.push(createCoin(23, 6));

  // Tumpukan box melayang tinggi
  lvl1Tiles.push(createTile(22, 5, 'box', true));

  // Struktur kedua di atas jurang pertama
  lvl1Tiles.push(createTile(33, 9, 'brick'));
  lvl1Tiles.push(createTile(34, 9, 'box', true));
  lvl1Tiles.push(createTile(35, 9, 'brick'));

  // Tangga retro menjelang jurang kedua
  for (let step = 1; step <= 4; step++) {
    for (let col = 46 + step; col <= 50; col++) {
      lvl1Tiles.push(createTile(col, 13 - step, 'brick'));
    }
  }
  // Pendaratan setelah jurang kedua menggunakan baterai Pegas (Spring)
  lvl1Tiles.push(createTile(52, 12, 'spring'));

  // Bata zigzag dan barisan koin mengambang
  const midPointsY = [9, 8, 7, 8, 9];
  for (let i = 0; i < 5; i++) {
    lvl1Tiles.push(createTile(62 + i, midPointsY[i], 'brick'));
    lvl1Coins.push(createCoin(62 + i, midPointsY[i] - 2));
  }

  // Pegas sebelum jurang ketiga
  lvl1Tiles.push(createTile(82, 12, 'spring'));

  // Rentetan koin miring di udara di atas jurang ketiga
  lvl1Coins.push(createCoin(85, 9));
  lvl1Coins.push(createCoin(86, 7));
  lvl1Coins.push(createCoin(87, 7));
  lvl1Coins.push(createCoin(88, 9));

  // Struktur Menara Akhir sebelum bendera
  for (let rowMax = 1; rowMax <= 5; rowMax++) {
    for (let col = 100 + rowMax; col <= 106; col++) {
      lvl1Tiles.push(createTile(col, 13 - rowMax, 'brick'));
    }
  }

  // Tiang Bendera Finis (Flag)
  // Letakkan tiang bendera di kolom 112 dari baris 5 sampai 12
  for (let y = 5; y <= 12; y++) {
    lvl1Tiles.push(createTile(112, y, 'flag'));
  }
  // Pinacle bendera paling atas
  lvl1Tiles.push(createTile(112, 4, 'cloud'));

  // 4. Tebar Musuh (Goomba & Turtle)
  lvl1Enemies.push(createEnemy(18, 12, 'goomba', 150));
  lvl1Enemies.push(createEnemy(25, 12, 'goomba', 100));
  lvl1Enemies.push(createEnemy(41, 12, 'turtle', 200));
  lvl1Enemies.push(createEnemy(64, 12, 'goomba', 80));
  lvl1Enemies.push(createEnemy(76, 12, 'turtle', 120));
  lvl1Enemies.push(createEnemy(93, 12, 'goomba', 140));
  lvl1Enemies.push(createEnemy(96, 12, 'goomba', 100));

  // Dekorasi awan melayang di langit
  lvl1Tiles.push(createTile(8, 3, 'cloud'));
  lvl1Tiles.push(createTile(9, 3, 'cloud'));
  lvl1Tiles.push(createTile(10, 3, 'cloud'));

  lvl1Tiles.push(createTile(30, 2, 'cloud'));
  lvl1Tiles.push(createTile(31, 2, 'cloud'));

  lvl1Tiles.push(createTile(50, 4, 'cloud'));
  lvl1Tiles.push(createTile(51, 4, 'cloud'));

  levels.push({
    id: 1,
    name: 'Padang Rumput Retro',
    gridWidth: lvl1Width,
    gridHeight: 15,
    tiles: lvl1Tiles,
    enemies: lvl1Enemies,
    coins: lvl1Coins,
    bgStyle: 'sky',
  });

  // ==========================================
  // LEVEL 2: Labirin Bawah Tanah (Underground)
  // ==========================================
  const lvl2Tiles: Tile[] = [];
  const lvl2Enemies: Enemy[] = [];
  const lvl2Coins: Coin[] = [];
  const lvl2Width = 140;

  // 1. Tanah dasar bawah tanah dipenuhi genangan lahar panas (Lava)
  // Atap gua padat
  for (let x = 0; x < lvl2Width; x++) {
    lvl2Tiles.push(createTile(x, 0, 'ground'));
    lvl2Tiles.push(createTile(x, 1, 'ground'));

    // Bikin jurang lahar panas (Lava) di baris bawah
    const isLava = (x >= 20 && x <= 25) || (x >= 45 && x <= 52) || (x >= 80 && x <= 90) || (x >= 110 && x <= 116);
    if (isLava) {
      lvl2Tiles.push(createTile(x, 14, 'lava'));
    } else {
      lvl2Tiles.push(createTile(x, 13, 'ground'));
      lvl2Tiles.push(createTile(x, 14, 'ground'));
    }
  }

  // 2. Jebakan Duri (Spikes) di bawah tanah
  lvl2Tiles.push(createTile(12, 12, 'spike'));
  lvl2Tiles.push(createTile(13, 12, 'spike'));
  lvl2Tiles.push(createTile(32, 12, 'spike'));
  lvl2Tiles.push(createTile(65, 12, 'spike'));
  lvl2Tiles.push(createTile(66, 12, 'spike'));
  lvl2Tiles.push(createTile(67, 12, 'spike'));

  // 3. Platform Melayang / Jembatan di atas lahar
  // Jembatan lahar pertama (x = 20 s/d 25)
  lvl2Tiles.push(createTile(19, 9, 'brick'));
  lvl2Tiles.push(createTile(21, 9, 'brick'));
  lvl2Tiles.push(createTile(22, 9, 'box', true));
  lvl2Tiles.push(createTile(24, 9, 'brick'));
  lvl2Coins.push(createCoin(21, 11));
  lvl2Coins.push(createCoin(23, 11));

  // Bagian terowongan sempit berkelok
  for (let col = 30; col <= 40; col++) {
    lvl2Tiles.push(createTile(col, 8, 'brick')); // Penghalang tengah
  }
  // Koin di bawah terowongan bata
  for (let col = 32; col <= 38; col += 2) {
    lvl2Coins.push(createCoin(col, 11));
  }

  // Lahar kedua (x = 45 s/d 52) dengan platform pegas
  lvl2Tiles.push(createTile(44, 12, 'spring'));
  lvl2Tiles.push(createTile(48, 8, 'brick'));
  lvl2Tiles.push(createTile(49, 8, 'box', true));
  lvl2Tiles.push(createTile(50, 8, 'brick'));
  lvl2Coins.push(createCoin(48, 6));
  lvl2Coins.push(createCoin(50, 6));

  // Terowongan Pipa raksasa
  lvl2Tiles.push(createTile(58, 12, 'pipe'));
  lvl2Tiles.push(createTile(58, 11, 'pipe'));
  lvl2Tiles.push(createTile(58, 10, 'pipe'));

  lvl2Tiles.push(createTile(62, 12, 'pipe'));
  lvl2Tiles.push(createTile(62, 11, 'pipe'));
  lvl2Tiles.push(createTile(62, 10, 'pipe'));
  lvl2Tiles.push(createTile(62, 9, 'pipe')); // Pipa lebih tinggi

  // Arena labirin atas dan bawah (pilihan rute)
  for (let xBranch = 70; xBranch <= 78; xBranch++) {
    lvl2Tiles.push(createTile(xBranch, 7, 'brick'));
    if (xBranch % 2 === 0) {
      lvl2Coins.push(createCoin(xBranch, 5));
    } else {
      lvl2Coins.push(createCoin(xBranch, 11));
    }
  }

  // Lahar besar ketiga (x = 80 s/d 90) dengan lompatan krusial
  lvl2Tiles.push(createTile(79, 12, 'spring'));
  lvl2Tiles.push(createTile(83, 8, 'brick'));
  lvl2Tiles.push(createTile(85, 5, 'brick'));
  lvl2Tiles.push(createTile(87, 8, 'brick'));
  lvl2Tiles.push(createTile(91, 12, 'spring'));

  // Musuh patroli cerdas
  lvl2Enemies.push(createEnemy(15, 12, 'goomba', 80));
  lvl2Enemies.push(createEnemy(28, 12, 'turtle', 120));
  lvl2Enemies.push(createEnemy(35, 12, 'goomba', 60));
  lvl2Enemies.push(createEnemy(55, 12, 'goomba', 90));
  lvl2Enemies.push(createEnemy(73, 12, 'turtle', 120));
  lvl2Enemies.push(createEnemy(94, 12, 'goomba', 150));
  lvl2Enemies.push(createEnemy(102, 12, 'turtle', 100));

  // Tiang bendera di akhir level bawah tanah (kolom 130)
  for (let y = 5; y <= 12; y++) {
    lvl2Tiles.push(createTile(130, y, 'flag'));
  }
  lvl2Tiles.push(createTile(130, 4, 'cloud'));

  levels.push({
    id: 2,
    name: 'Labirin Bawah Tanah',
    gridWidth: lvl2Width,
    gridHeight: 15,
    tiles: lvl2Tiles,
    enemies: lvl2Enemies,
    coins: lvl2Coins,
    bgStyle: 'underground',
  });

  // ==========================================
  // LEVEL 3: Kastil Bowser Berbahaya (Castle)
  // ==========================================
  const lvl3Tiles: Tile[] = [];
  const lvl3Enemies: Enemy[] = [];
  const lvl3Coins: Coin[] = [];
  const lvl3Width = 150;

  // Kastil memiliki lantai Lava di sepanjang peta kecuali area-area tertentu yang aman
  for (let x = 0; x < lvl3Width; x++) {
    // Atap batu kastil kokoh
    lvl3Tiles.push(createTile(x, 0, 'ground'));
    lvl3Tiles.push(createTile(x, 1, 'brick'));

    // Mayoritas lantai adalah lahar membara, kecuali pilar-pilar pengaman
    const isLava = (x >= 12 && x <= 18) || (x >= 28 && x <= 35) || (x >= 50 && x <= 62) || (x >= 75 && x <= 90) || (x >= 105 && x <= 125);
    if (isLava) {
      lvl3Tiles.push(createTile(x, 14, 'lava'));
    } else {
      lvl3Tiles.push(createTile(x, 13, 'ground'));
      lvl3Tiles.push(createTile(x, 14, 'ground'));
    }
  }

  // Tebaran duri gantung mematikan (Spikes di langit-langit)
  lvl3Tiles.push(createTile(8, 2, 'spike'));
  lvl3Tiles.push(createTile(15, 2, 'spike'));
  lvl3Tiles.push(createTile(25, 2, 'spike'));
  lvl3Tiles.push(createTile(38, 2, 'spike'));
  lvl3Tiles.push(createTile(48, 2, 'spike'));
  lvl3Tiles.push(createTile(70, 2, 'spike'));
  lvl3Tiles.push(createTile(92, 2, 'spike'));

  // Pilar-pilar kecil di atas lahar pertama (12 - 18)
  lvl3Tiles.push(createTile(13, 10, 'brick'));
  lvl3Tiles.push(createTile(15, 7, 'brick'));
  lvl3Tiles.push(createTile(17, 10, 'brick'));
  lvl3Coins.push(createCoin(15, 5));

  // Lintasan melompat presisi di atas lahar kedua (28 - 35)
  lvl3Tiles.push(createTile(29, 11, 'spike')); // duri diletakkan di batu pilar dasar
  lvl3Tiles.push(createTile(31, 8, 'box', true));
  lvl3Tiles.push(createTile(33, 11, 'spike'));
  lvl3Coins.push(createCoin(31, 6));

  // Tantangan ekstrem dengan pegas meluncur tinggi (50 - 62)
  lvl3Tiles.push(createTile(49, 12, 'spring'));
  // Blok menggantung tinggi
  for (let bX = 52; bX <= 60; bX += 2) {
    lvl3Tiles.push(createTile(bX, 5, 'brick'));
    lvl3Coins.push(createCoin(bX, 3));
  }

  // Tembok musuh & Duri gantung besar sebelum puncak kastil
  lvl3Tiles.push(createTile(68, 12, 'spike'));
  lvl3Tiles.push(createTile(69, 12, 'spike'));
  lvl3Tiles.push(createTile(70, 12, 'spike'));

  // Jembatan lahar terpanjang (75 - 90) - kombinasi pegas dan platform dinamis
  lvl3Tiles.push(createTile(74, 12, 'spring'));
  lvl3Tiles.push(createTile(78, 9, 'brick'));
  lvl3Tiles.push(createTile(79, 9, 'box', true));
  lvl3Tiles.push(createTile(80, 9, 'brick'));
  lvl3Tiles.push(createTile(84, 6, 'brick'));
  lvl3Tiles.push(createTile(85, 6, 'box', true));
  lvl3Tiles.push(createTile(86, 6, 'brick'));
  lvl3Coins.push(createCoin(79, 7));
  lvl3Coins.push(createCoin(85, 4));

  // Tangga Kastil Ekstrem (Tumpukan batu naik turun tinggi)
  for (let sX = 96; sX <= 104; sX++) {
    const relativeHeight = 13 - (sX - 96);
    // buat pilar
    for (let currentY = relativeHeight; currentY <= 12; currentY++) {
      lvl3Tiles.push(createTile(sX, currentY, 'brick'));
    }
  }

  // Banyak musuh patroli menyerang
  lvl3Enemies.push(createEnemy(5, 12, 'goomba', 100));
  lvl3Enemies.push(createEnemy(10, 12, 'turtle', 150));
  lvl3Enemies.push(createEnemy(22, 12, 'goomba', 80));
  lvl3Enemies.push(createEnemy(26, 12, 'turtle', 90));
  lvl3Enemies.push(createEnemy(42, 12, 'goomba', 120));
  lvl3Enemies.push(createEnemy(66, 12, 'turtle', 80));
  lvl3Enemies.push(createEnemy(72, 12, 'goomba', 100));
  lvl3Enemies.push(createEnemy(93, 12, 'turtle', 110));
  lvl3Enemies.push(createEnemy(104, 5, 'goomba', 40)); // Goomba ditaruh tinggi di atas struktur

  // Istana Penguasa Terakhir (135 s/d 145) sebelum Bendera
  for (let y = 5; y <= 12; y++) {
    lvl3Tiles.push(createTile(142, y, 'flag'));
  }
  lvl3Tiles.push(createTile(142, 4, 'cloud'));

  levels.push({
    id: 3,
    name: 'Benteng Kastil Lahar',
    gridWidth: lvl3Width,
    gridHeight: 15,
    tiles: lvl3Tiles,
    enemies: lvl3Enemies,
    coins: lvl3Coins,
    bgStyle: 'castle',
  });

  return levels;
}
