/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { GameLevel, Tile, Enemy, Coin, Particle, Player, BlockType } from '../types';
import { playJump, playCoin, playStomp, playHit, playSpring, playPowerup, playWin, playLose } from '../utils/audio';

interface GameCanvasProps {
  level: GameLevel;
  isPlaying: boolean;
  isPaused: boolean;
  onCoinsChange: (coins: number) => void;
  onLivesChange: (lives: number) => void;
  onScoreChange: (score: number) => void;
  onLevelComplete: () => void;
  onPlayerDeath: () => void;
  gameResetKey: number; // Dipicu untuk mereset komponen canvas
  editorCustomLevel?: GameLevel | null; // Hubungan dengan level editor
}

interface Mushroom {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isGrounded: boolean;
}

function randomId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export default function GameCanvas({
  level,
  isPlaying,
  isPaused,
  onCoinsChange,
  onLivesChange,
  onScoreChange,
  onLevelComplete,
  onPlayerDeath,
  gameResetKey,
  editorCustomLevel,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Referensi internal untuk game loop (untuk performa super lancar 60fps bebas re-render lag)
  const playerRef = useRef<Player>({
    x: 80,
    y: 350,
    vx: 0,
    vy: 0,
    width: 32,
    height: 40,
    health: 3,
    maxHealth: 3,
    coins: 0,
    score: 0,
    isGrounded: false,
    isJumping: false,
    isInvulnerable: false,
    invulnerableTimer: 0,
    facing: 'right',
    animFrame: 0,
    animTimer: 0,
    state: 'idle',
    powerState: 'normal',
  });

  const levelTilesRef = useRef<Tile[]>([]);
  const levelEnemiesRef = useRef<Enemy[]>([]);
  const levelCoinsRef = useRef<Coin[]>([]);
  const mushroomsRef = useRef<Mushroom[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const cameraX = useRef<number>(0);
  const screenShake = useRef<number>(0);
  const animationFrameId = useRef<number | null>(null);
  const finishTriggered = useRef<boolean>(false);

  // Stats dalam React state untuk UI jika diperlukan
  const [playerHP, setPlayerHP] = useState(3);
  const [isSuper, setIsSuper] = useState(false);

  // Inisialisasi level aktif ke referensi internal
  useEffect(() => {
    // Gunakan custom level dari editor jika ada, jika tidak gunakan level bawaan
    const activeLevel = editorCustomLevel || level;
    
    // Reset player position & states
    playerRef.current = {
      x: 80,
      y: 350,
      vx: 0,
      vy: 0,
      width: 32,
      height: 40,
      health: playerRef.current.powerState === 'super' ? 4 : 3,
      maxHealth: 4,
      coins: playerRef.current.coins,
      score: playerRef.current.score,
      isGrounded: false,
      isJumping: false,
      isInvulnerable: false,
      invulnerableTimer: 0,
      facing: 'right',
      animFrame: 0,
      animTimer: 0,
      state: 'idle',
      powerState: playerRef.current.powerState,
    };

    // Deep copy level data ke ref agar bisa dimodifikasi selama gameplay
    levelTilesRef.current = JSON.parse(JSON.stringify(activeLevel.tiles));
    levelEnemiesRef.current = JSON.parse(JSON.stringify(activeLevel.enemies));
    levelCoinsRef.current = JSON.parse(JSON.stringify(activeLevel.coins));
    
    mushroomsRef.current = [];
    particlesRef.current = [];
    cameraX.current = 0;
    screenShake.current = 0;
    finishTriggered.current = false;

    // Sinkronisasi ukuran tinggi jika super
    if (playerRef.current.powerState === 'super') {
      playerRef.current.height = 56;
      setIsSuper(true);
    } else {
      playerRef.current.height = 40;
      setIsSuper(false);
    }
    setPlayerHP(playerRef.current.health);
  }, [level, gameResetKey, editorCustomLevel]);

  // Handle Input virtual controller
  const handleVirtualButton = (action: string, isPressed: boolean) => {
    if (action === 'left') keysPressed.current['ArrowLeft'] = isPressed;
    if (action === 'right') keysPressed.current['ArrowRight'] = isPressed;
    if (action === 'jump') keysPressed.current['Space'] = isPressed;
    if (action === 'dash') keysPressed.current['Shift'] = isPressed;
  };

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'Space', 'ArrowLeft', 'ArrowRight'].includes(e.code) && isPlaying) {
        e.preventDefault(); // Mencegah scrolling browser
      }
      keysPressed.current[e.code] = true;
      keysPressed.current[e.key] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPlaying]);

  // Spawning Particles
  const spawnExplosionParticles = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 6,
        vy: -Math.random() * 5 - 2,
        color,
        size: Math.random() * 4 + 3,
        alpha: 1,
        life: 0,
        maxLife: Math.random() * 30 + 20,
        gravity: 0.18,
      });
    }
  };

  const spawnDustParticles = (x: number, y: number, count = 3) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 1.2,
        color: 'rgba(230, 230, 230, 0.6)',
        size: Math.random() * 5 + 2,
        alpha: 0.7,
        life: 0,
        maxLife: Math.random() * 15 + 10,
        gravity: -0.01, // Melayang sedikit ke atas
      });
    }
  };

  // -------------------------------------------------------------
  // FISIKA & UPDATE LOOP
  // -------------------------------------------------------------
  const GRAVITY = 0.6;
  const MOVEMENT_SPEED = 0.45;
  const DASH_SPEED_MULTIPLIER = 1.6;
  const MAX_WALK_SPEED = 4.2;
  const MAX_DASH_SPEED = 6.5;
  const FRICTION = 0.82;
  const JUMP_FORCE = -11.5;

  const checkAABBCollision = (r1: { x: number; y: number; width: number; height: number }, r2: { x: number; y: number; width: number; height: number }) => {
    return (
      r1.x < r2.x + r2.width &&
      r1.x + r1.width > r2.x &&
      r1.y < r2.y + r2.height &&
      r1.y + r1.height > r2.y
    );
  };

  const updateGame = () => {
    if (!isPlaying || isPaused || finishTriggered.current) return;

    const player = playerRef.current;
    if (player.state === 'dead') {
      // Pemain jatuh ke jurang atau mati
      player.vy += 0.4; // Jatuh bebas
      player.y += player.vy;
      if (player.y > 750) {
        onPlayerDeath();
      }
      return;
    }

    // --- TIMERS ---
    if (player.isInvulnerable) {
      player.invulnerableTimer -= 1;
      if (player.invulnerableTimer <= 0) {
        player.isInvulnerable = false;
      }
    }

    if (screenShake.current > 0) {
      screenShake.current -= 0.5;
    }

    // --- INPUT GEREKAN HORIZONTAL ---
    const isMovingLeft = keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA'] || keysPressed.current['a'];
    const isMovingRight = keysPressed.current['ArrowRight'] || keysPressed.current['KeyD'] || keysPressed.current['d'];
    const isDashing = keysPressed.current['Shift'];

    const targetSpeed = isDashing ? MAX_DASH_SPEED : MAX_WALK_SPEED;
    const accel = MOVEMENT_SPEED * (isDashing ? DASH_SPEED_MULTIPLIER : 1);

    if (isMovingLeft) {
      player.vx -= accel;
      player.facing = 'left';
      if (player.vx < -targetSpeed) player.vx = -targetSpeed;
      if (player.isGrounded && Math.random() < 0.15) spawnDustParticles(player.x + player.width / 2, player.y + player.height);
    } else if (isMovingRight) {
      player.vx += accel;
      player.facing = 'right';
      if (player.vx > targetSpeed) player.vx = targetSpeed;
      if (player.isGrounded && Math.random() < 0.15) spawnDustParticles(player.x + player.width / 2, player.y + player.height);
    } else {
      player.vx *= FRICTION; // Gesekan jika tidak ada tombol ditekan
      if (Math.abs(player.vx) < 0.05) player.vx = 0;
    }

    // --- INPUT LOMPAT ---
    const isJumpPressed = keysPressed.current['ArrowUp'] || keysPressed.current['Space'] || keysPressed.current['KeyW'] || keysPressed.current['w'];
    if (isJumpPressed) {
      if (player.isGrounded) {
        player.vy = JUMP_FORCE;
        player.isGrounded = false;
        player.isJumping = true;
        playJump();
        spawnDustParticles(player.x + player.width / 2, player.y + player.height, 6);
      } else if (player.vy < 0) {
        // Kontrol lompatan tinggi bervariasi: tahan tombol untuk terbang sedikit lebih tinggi (gravitasi dikurangi)
        player.vy -= 0.15;
      }
    } else {
      player.isJumping = false;
    }

    // Gravitasi pemain
    player.vy += GRAVITY;
    if (player.vy > 14) player.vy = 14; // batasi kecepatan jatuh maksimum (terminal velocity)

    // --- UPDATE ANIMASI FRAME ---
    if (!player.isGrounded) {
      player.state = 'jump';
    } else if (Math.abs(player.vx) > 0.15) {
      player.state = 'run';
      player.animTimer += 1;
      if (player.animTimer > (isDashing ? 4 : 7)) {
        player.animFrame = (player.animFrame + 1) % 4; // 4 frame animasi lari
        player.animTimer = 0;
      }
    } else {
      player.state = 'idle';
      player.animFrame = 0;
    }

    // --- MOBILITAS PER HARI SENSOR PLATFORM COLLISION (DUAL PASS: X lalu Y) ---
    // 1. Bergerak secara horizontal & cek Tabrakan X
    player.x += player.vx;

    // Batasi pergerakan di sisi kiri terjauh layar
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }

    // Ambil ubin (tiles) solid yang berdekatan dengan pemain untuk diuji efisien
    let activeLevelWidth = (editorCustomLevel || level).gridWidth * 40;
    
    levelTilesRef.current.forEach((tile) => {
      // Hiraukan bentuk ubin tidak solid (cloud, hancur, dll) dalam fase ini
      if (tile.type === 'cloud' || tile.type === 'lava' || tile.type === 'flag') return;

      const tileRect = { x: tile.x, y: tile.y, width: 40, height: 40 };
      const playerRect = { x: player.x, y: player.y, width: player.width, height: player.height };

      if (checkAABBCollision(playerRect, tileRect)) {
        // Tabrakan terjadi di sumbu X
        if (player.vx > 0) {
          // Bergerak ke kanan, tabrak sisi kiri ubin
          player.x = tile.x - player.width;
          player.vx = 0;
        } else if (player.vx < 0) {
          // Bergerak ke kiri, tabrak sisi kanan ubin
          player.x = tile.x + 40;
          player.vx = 0;
        }
      }
    });

    // 2. Bergerak secara vertikal & cek Tabrakan Y
    player.y += player.vy;
    player.isGrounded = false;

    // Deteksi jika pemain menyentuh lava cair mematikan
    const playerFeetRect = { x: player.x, y: player.y + player.height - 5, width: player.width, height: 5 };
    
    levelTilesRef.current.forEach((tile) => {
      if (tile.type === 'cloud') {
        // Semisolid: Pemain hanya berdiri di atas awan, bisa melompat menembusnya dari bawah
        if (player.vy > 0 && 
            player.y + player.height <= tile.y + 12 && 
            player.y + player.height + player.vy >= tile.y &&
            player.x + player.width > tile.x && 
            player.x < tile.x + 40) {
          player.y = tile.y - player.height;
          player.vy = 0;
          player.isGrounded = true;
        }
        return;
      }

      if (tile.type === 'lava') {
        const lavaRect = { x: tile.x, y: tile.y, width: 40, height: 40 };
        if (checkAABBCollision(playerFeetRect, lavaRect)) {
          // Terkena lahar: Pemain langsung gosong & tewas
          handlePlayerDamage(true);
        }
        return;
      }

      if (tile.type === 'flag') {
        // Deteksi tiang bendera untuk menyelesaikan permainan (FINISH)
        const flagRect = { x: tile.x + 12, y: tile.y, width: 16, height: 40 };
        if (checkAABBCollision(playerRef.current, flagRect) && !finishTriggered.current) {
          triggerLevelComplete();
        }
        return;
      }

      const tileRect = { x: tile.x, y: tile.y, width: 40, height: 40 };
      const playerRect = { x: player.x, y: player.y, width: player.width, height: player.height };

      if (checkAABBCollision(playerRect, tileRect)) {
        if (player.vy > 0) {
          // Jatuh ke bawah, mendarat di atas ubin
          player.y = tile.y - player.height;
          player.vy = 0;
          player.isGrounded = true;

          // Khusus ubin Pegas (Spring Board)
          if (tile.type === 'spring') {
            player.vy = -16.5; // Meluncur super tinggi!
            player.isGrounded = false;
            playSpring();
            spawnDustParticles(tile.x + 20, tile.y, 8);
            tile.hitTimer = 10; // trigger pegas memantul
          }
        } else if (player.vy < 0) {
          // Melompat ke atas, menabrak kolong ubin (bumping)
          player.y = tile.y + 40;
          player.vy = 0;

          // Tangani efek kolong blok jika ditabrak
          if (tile.type === 'box') {
            tile.type = 'box_empty';
            tile.hitTimer = 8;
            playCoin();
            player.coins += 1;
            onCoinsChange(player.coins);
            player.score += 200;
            onScoreChange(player.score);

            // Bikin efek koin melompat dari dalam boks
            spawnExplosionParticles(tile.x + 20, tile.y - 10, '#facc15', 5);

            // 35% kemungkinan memunculkan Jamur Super (Mushroom)
            if (Math.random() < 0.35 || tile.hasCoin === false) {
              spawnMushroom(tile.x, tile.y - 40);
            }
          } else if (tile.type === 'brick') {
            if (player.powerState === 'super') {
              // Hancurkan bata (Super Mario!)
              playHit();
              levelTilesRef.current = levelTilesRef.current.filter((t) => t.id !== tile.id);
              spawnExplosionParticles(tile.x + 20, tile.y + 20, '#d97706', 12);
              player.score += 100;
              onScoreChange(player.score);
              screenShake.current = 4;
            } else {
              // Jika normal, hanya menggoyangkan bata sedikit
              tile.hitTimer = 8;
              playHit();
              spawnExplosionParticles(tile.x + 20, tile.y + 20, '#d97706', 2);
            }
          }
        }
      }
    });

    // Cek jika jatuh melalui dasar jurang
    if (player.y > (editorCustomLevel || level).gridHeight * 40 + 80) {
      handlePlayerDamage(true); // Mati total jatuh jurang
    }

    // --- TIMERS TILE HIT ANIMASI ---
    levelTilesRef.current.forEach((tile) => {
      if (tile.hitTimer && tile.hitTimer > 0) {
        tile.hitTimer -= 1;
      }
    });

    // --- UPDATE JAMUR SUPER (MUSHROOMS) ---
    mushroomsRef.current.forEach((shroom) => {
      shroom.vy += GRAVITY;
      shroom.x += shroom.vx;

      // Cek tabrakan tanah untuk jamur agar tidak tembus boks
      let grounded = false;
      levelTilesRef.current.forEach((tile) => {
        if (tile.type === 'cloud' || tile.type === 'flag' || tile.type === 'lava') return;
        const tileR = { x: tile.x, y: tile.y, width: 40, height: 40 };
        const shroomR = { x: shroom.x, y: shroom.y, width: shroom.width, height: shroom.height };

        if (checkAABBCollision(shroomR, tileR)) {
          // Tabrakan horizontal
          if (shroom.vx > 0 && shroom.x + shroom.width - shroom.vx <= tile.x) {
            shroom.x = tile.x - shroom.width;
            shroom.vx *= -1; // balik arah jalan jamur
          } else if (shroom.vx < 0 && shroom.x - shroom.vx >= tile.x + 40) {
            shroom.x = tile.x + 40;
            shroom.vx *= -1;
          }

          // Tabrakan vertikal
          if (shroom.vy > 0 && shroom.y + shroom.height - shroom.vy <= tile.y + 5) {
            shroom.y = tile.y - shroom.height;
            shroom.vy = 0;
            grounded = true;
          }
        }
      });
      shroom.isGrounded = grounded;
      shroom.y += shroom.vy;

      // Hancurkan jamur jika jatuh bebas
      if (shroom.y > 700) {
        mushroomsRef.current = mushroomsRef.current.filter((s) => s.id !== shroom.id);
      }

      // Deteksi dimakan player (Eaten Mushroom)
      if (checkAABBCollision(player, shroom)) {
        playPowerup();
        spawnExplosionParticles(shroom.x + 16, shroom.y + 16, '#22c55e', 15);
        player.powerState = 'super';
        player.height = 56; // tumbuh lebih tinggi
        player.score += 1000;
        onScoreChange(player.score);
        setIsSuper(true);
        // Hapus jamur dari canvas
        mushroomsRef.current = mushroomsRef.current.filter((s) => s.id !== shroom.id);
      }
    });

    // --- COLLISION DENGAN COINS LIAR (FLOATING COINS) ---
    levelCoinsRef.current.forEach((coin) => {
      if (!coin.collected && checkAABBCollision(player, coin)) {
        coin.collected = true;
        playCoin();
        player.coins += 1;
        onCoinsChange(player.coins);
        player.score += 200;
        onScoreChange(player.score);
        spawnExplosionParticles(coin.x + 10, coin.y + 10, '#facc15', 8);
      }
    });

    // --- PERGERAKAN & TABRAKAN MUSUH (ENEMIES) ---
    levelEnemiesRef.current.forEach((enemy) => {
      if (enemy.isDead) {
        enemy.deadTimer -= 1;
        return; // Tidak perlu memproses musuh mati
      }

      // Gravitasi & jalan musuh
      enemy.vy += GRAVITY;
      enemy.x += enemy.vx;

      // Batasi jelajah patroli mutlak jika melebihi range aslinya
      if (Math.abs(enemy.x - enemy.startX) > enemy.patrolRange) {
        enemy.vx *= -1;
        enemy.direction *= -1;
        enemy.x = enemy.startX + Math.sign(enemy.x - enemy.startX) * enemy.patrolRange;
      }

      // Tabrakan musuh dengan ubin (tiles) solid jalanan
      let enemyGrounded = false;
      levelTilesRef.current.forEach((tile) => {
        if (tile.type === 'cloud' || tile.type === 'flag' || tile.type === 'lava') return;
        const tileR = { x: tile.x, y: tile.y, width: 40, height: 40 };
        const enemyR = { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height };

        if (checkAABBCollision(enemyR, tileR)) {
          // Tabrakan sumbu X ubin
          if (enemy.vx > 0 && enemy.x + enemy.width - enemy.vx <= tile.x) {
            enemy.x = tile.x - enemy.width;
            enemy.vx *= -1;
            enemy.direction *= -1;
          } else if (enemy.vx < 0 && enemy.x - enemy.vx >= tile.x + 40) {
            enemy.x = tile.x + 40;
            enemy.vx *= -1;
            enemy.direction *= -1;
          }

          // Tabrakan sumbu Y ubin
          if (enemy.vy > 0 && enemy.y + enemy.height - enemy.vy <= tile.y + 5) {
            enemy.y = tile.y - enemy.height;
            enemy.vy = 0;
            enemyGrounded = true;
          }
        }
      });

      enemy.y += enemy.vy;

      // Cek tabrakan Tubuh Pemain dengan Musuh ini
      const playerRect = { x: player.x, y: player.y, width: player.width, height: player.height };
      const enemyRect = { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height };

      if (checkAABBCollision(playerRect, enemyRect)) {
        // PEMAIN MENGINJAK KEPALA MUSUH (Bounce & Stomp)
        // Pemain menukik jatuh (vy > 0) dan posisi kaki pemain berada di atas bahu atas musuh
        const isSinking = player.vy > 0 && (player.y + player.height - player.vy) <= (enemy.y + 12);
        
        if (isSinking) {
          playStomp();
          player.vy = JUMP_FORCE * 0.72; // Memantul ke atas
          player.isGrounded = false;
          
          enemy.isDead = true;
          enemy.deadTimer = 25; // perlihatkan tubuh tergilas 25 ticks
          
          player.score += 500;
          onScoreChange(player.score);

          // Efek debu cipratan stomping
          spawnExplosionParticles(enemy.x + enemy.width / 2, enemy.y, '#f87171', 10);
        } else {
          // PEMAIN TERKENA TABRAKAN SAMPING (Terluka)
          if (!player.isInvulnerable) {
            handlePlayerDamage(false);
          }
        }
      }
    });

    // Hilangkan musuh yang sudah mati total dari memori
    levelEnemiesRef.current = levelEnemiesRef.current.filter((e) => !e.isDead || e.deadTimer > 0);

    // --- PARALLAX CAMERA HORIZONTAL ---
    // Camera menjepit posisi player di tengah layar lebar 800px
    const targetCamX = player.x - 400 + player.width / 2;
    // interpolasi kamera (smooth camera follow)
    cameraX.current += (targetCamX - cameraX.current) * 0.1;
    
    // Batasi kamera agar tidak keluar batas peta ubin (dari 0 s/d gridWidth * 40 - 800)
    const maxCameraBound = activeLevelWidth - 800;
    if (cameraX.current < 0) cameraX.current = 0;
    if (cameraX.current > maxCameraBound) cameraX.current = maxCameraBound;

    // --- UPDATE SYSTEM PARTIKEL ---
    particlesRef.current.forEach((p) => {
      p.x += p.vx;
      if (p.gravity) p.vy += p.gravity;
      p.y += p.vy;
      p.life += 1;
      p.alpha = 1 - p.life / p.maxLife; // fade out
    });
    // Saring partikel yang habis umurnya
    particlesRef.current = particlesRef.current.filter((p) => p.life < p.maxLife);
  };

  const spawnMushroom = (x: number, y: number) => {
    mushroomsRef.current.push({
      id: `mushroom-${randomId()}`,
      x,
      y,
      vx: 1.8, // Jalan ke kanan perlahan
      vy: -2,  // Terpental kecil saat keluar boks
      width: 32,
      height: 32,
      isGrounded: false,
    });
  };

  // Logika Kerusakan Player (HP decrement / Super state shrink)
  const handlePlayerDamage = (instantKill = false) => {
    const player = playerRef.current;
    if (player.state === 'dead') return;

    if (instantKill) {
      player.health = 0;
      setPlayerHP(0);
      killPlayer();
      return;
    }

    // Jika berstatus Super (Mushroom), kita mengecil kembali dan mendapat kebal sementara hancurnya perisai
    if (player.powerState === 'super') {
      playHit();
      player.powerState = 'normal';
      player.height = 40; // ukurannya ciut kembali
      player.isInvulnerable = true;
      player.invulnerableTimer = 90; // Kebal 1.5 detik
      setIsSuper(false);
      screenShake.current = 8;
      // Berikan pantulan kecil mundur saat kena damage
      player.vy = -5;
      player.vx = player.facing === 'left' ? 4 : -4;
      spawnExplosionParticles(player.x + 16, player.y + 20, '#ef4444', 15);
    } else {
      // Mengurangi HP aslinya
      player.health -= 1;
      setPlayerHP(player.health);
      screenShake.current = 12;

      if (player.health <= 0) {
        killPlayer();
      } else {
        playHit();
        player.isInvulnerable = true;
        player.invulnerableTimer = 90;
        player.vy = -5.5;
        player.vx = player.facing === 'left' ? 4.5 : -4.5;
        spawnExplosionParticles(player.x + 16, player.y + 20, '#f87171', 12);
      }
    }
  };

  const killPlayer = () => {
    const player = playerRef.current;
    player.state = 'dead';
    player.vy = -10; // Terpental dramatis ke atas
    player.vx = 0;
    playLose();
    onLivesChange(-1);
  };

  const triggerLevelComplete = () => {
    finishTriggered.current = true;
    playWin();
    // Animasi pemain berjalan anggun di dekat bendera
    const player = playerRef.current;
    player.vx = 0;
    player.vy = 2; // turun perlahan mengikuti tiang bendera
    
    // Berikan jeda 2 detik untuk mendengarkan lagu kemenangan sebelum callback lanjut
    setTimeout(() => {
      onLevelComplete();
    }, 2800);
  };

  // -------------------------------------------------------------
  // RENDERING & CANVAS DRAWING
  // -------------------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localResetKey = gameResetKey;

    const render = () => {
      // 1. Update Game States
      updateGame();

      // Clear Screen
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      // Efek Guncangan Layar (Screen Shake) saat cedera
      if (screenShake.current > 0) {
        const dx = (Math.random() - 0.5) * screenShake.current;
        const dy = (Math.random() - 0.5) * screenShake.current;
        ctx.translate(dx, dy);
      }

      // 2. Gambar Background Parallax Cantik sesuai Tema Level
      const bgStyle = (editorCustomLevel || level).bgStyle;
      const camX = cameraX.current;

      drawBackground(ctx, bgStyle, camX, canvas.width, canvas.height);

      // Gunakan kamera follow
      ctx.translate(-camX, 0);

      // 3. Gambar Ubin (Tiles)
      levelTilesRef.current.forEach((tile) => {
        // Cek jika ubin masuk dalam rentang rendering kamera agar performa mantap
        if (tile.x + 40 < camX || tile.x > camX + canvas.width + 40) return;

        ctx.save();
        // Efek lentur/goyang saat ditabrak dari bawah
        if (tile.hitTimer && tile.hitTimer > 0) {
          const bounceOffset = Math.sin((tile.hitTimer / 8) * Math.PI) * 10;
          ctx.translate(0, -bounceOffset);
        }

        drawTile(ctx, tile);
        ctx.restore();
      });

      // 4. Gambar Koin Mengambang (Coins)
      levelCoinsRef.current.forEach((coin) => {
        if (coin.collected) return;
        if (coin.x + 20 < camX || coin.x > camX + canvas.width + 20) return;
        drawCoin(ctx, coin);
      });

      // 5. Gambar Jamur Super (Mushrooms)
      mushroomsRef.current.forEach((shroom) => {
        drawMushroomEntity(ctx, shroom);
      });

      // 6. Gambar Musuh (Enemies)
      levelEnemiesRef.current.forEach((enemy) => {
        if (enemy.x + enemy.width < camX || enemy.x > camX + canvas.width) return;
        drawEnemyEntity(ctx, enemy);
      });

      // 7. Gambar Sistem Partkel
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 8. Gambar Karakter Pemain (Retro Hero)
      const player = playerRef.current;
      if (player.isInvulnerable && Math.floor(Date.now() / 80) % 2 === 0) {
        // Efek kedip kebal damage
      } else {
        drawPlayerEntity(ctx, player);
      }

      ctx.restore(); // pulihkan dari translasi kamera & guncang

      // Request frame berikutnya jika permainan berjalan aktif
      if (isPlaying) {
        animationFrameId.current = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [isPlaying, isPaused, level, gameResetKey, editorCustomLevel]);

  // -------------------------------------------------------------
  // DESAIN RUPA METODE DRAWING (CANVAS VECTOR SPRITES)
  // -------------------------------------------------------------

  const drawBackground = (ctx: CanvasRenderingContext2D, style: string, camX: number, w: number, h: number) => {
    let gradient = ctx.createLinearGradient(0, 0, 0, h);

    if (style === 'underground') {
      // Biru gelap ke ungu gelap gua misterius
      gradient.addColorStop(0, '#0f172a');
      gradient.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Gambar detail bebatuan latar belakang goresan halus
      ctx.fillStyle = '#1e293b';
      for (let i = 0; i < 6; i++) {
        const stoneX = ((i * 200 - camX * 0.25) % (w + 100));
        ctx.fillRect(stoneX, 100 + (i * 40) % 200, 30, 20);
        ctx.fillRect(stoneX + 80, 250 + (i * 70) % 150, 45, 25);
      }
    } else if (style === 'sunset') {
      // Jingga oranye gradasi ke ungu romantis awan senja
      gradient.addColorStop(0, '#701a75');
      gradient.addColorStop(0.5, '#be185d');
      gradient.addColorStop(1, '#f59e0b');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Gunung siluet hitam latar belakang
      ctx.fillStyle = 'rgba(112, 26, 117, 0.45)';
      for (let i = 0; i < 4; i++) {
        const mX = (i * 300 - camX * 0.1) % (w + 300);
        ctx.beginPath();
        ctx.moveTo(mX - 150, h);
        ctx.lineTo(mX + 100, h - 180);
        ctx.lineTo(mX + 350, h);
        ctx.fill();
      }
    } else if (style === 'castle') {
      // Abu-abu besi kastil dengan lahar panas membara di kolong bawah
      gradient.addColorStop(0, '#111827');
      gradient.addColorStop(1, '#1f2937');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Tiang-tiang pilar kastil gothic
      ctx.fillStyle = '#111827';
      for (let i = 0; i < 8; i++) {
        const pillarX = (i * 180 - camX * 0.15) % (w + 100);
        ctx.fillRect(pillarX, 50, 40, h - 100);
        // Dekorasi garis horizontal pilar
        ctx.fillStyle = '#030712';
        ctx.fillRect(pillarX, 120, 40, 8);
        ctx.fillRect(pillarX, 280, 40, 8);
        ctx.fillStyle = '#111827';
      }
    } else {
      // DEFAULT: SKYOVERWORLD (Langit cerah biru retro Plumber)
      gradient.addColorStop(0, '#5C94FC');
      gradient.addColorStop(0.8, '#5C94FC');
      gradient.addColorStop(1, '#78a6ff');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      // Bukit hijau pastel mengambang dengan garis tepi hitam tebal retro
      ctx.fillStyle = '#00A844';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const hillX = (i * 350 - camX * 0.12) % (w + 300);
        ctx.beginPath();
        ctx.arc(hillX + 150, h - 20, 160, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      }

      // Partikel awan retro bulat putih bersinar dengan garis tepi hitam
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const cloudX = (i * 260 - camX * 0.05) % (w + 200);
        const cloudY = 50 + (i * 45) % 120;
        ctx.beginPath();
        ctx.arc(cloudX, cloudY, 24, 0, Math.PI * 2);
        ctx.arc(cloudX + 30, cloudY, 32, 0, Math.PI * 2);
        ctx.arc(cloudX + 60, cloudY, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  };

  const drawTile = (ctx: CanvasRenderingContext2D, tile: Tile) => {
    const { x, y, type } = tile;

    switch (type) {
      case 'ground': {
        // Flat vibrant Ground: #944824, solid border top, dotted pattern
        ctx.fillStyle = '#944824';
        ctx.fillRect(x, y, 40, 40);

        // Grass top accent
        ctx.fillStyle = '#00A800';
        ctx.fillRect(x, y, 40, 10);

        // Grid borders
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 40, 40);

        // Line below grass
        ctx.beginPath();
        ctx.moveTo(x, y + 10);
        ctx.lineTo(x + 40, y + 10);
        ctx.stroke();

        // Dotted brick details inside soil
        ctx.fillStyle = '#63331b';
        ctx.fillRect(x + 8, y + 18, 5, 5);
        ctx.fillRect(x + 24, y + 26, 5, 5);
        ctx.fillRect(x + 12, y + 30, 4, 4);
        break;
      }
      case 'brick': {
        // Bata retro oranye: #FC9838, border hitam tebal, inset shadow #944824
        ctx.fillStyle = '#FC9838';
        ctx.fillRect(x, y, 40, 40);

        // Inset shadow #944824 (bottom/right)
        ctx.fillStyle = '#944824';
        ctx.fillRect(x + 30, y + 4, 6, 32);
        ctx.fillRect(x + 4, y + 30, 32, 6);

        // Semen pembatas bata hitam
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 40, 40);

        // Goresan horizontal tengah semen
        ctx.beginPath();
        ctx.moveTo(x, y + 14); ctx.lineTo(x + 40, y + 14);
        ctx.moveTo(x, y + 27); ctx.lineTo(x + 40, y + 27);
        // Garis pemisah vertical
        ctx.moveTo(x + 12, y); ctx.lineTo(x + 12, y + 14);
        ctx.moveTo(x + 28, y + 14); ctx.lineTo(x + 28, y + 27);
        ctx.moveTo(x + 16, y + 27); ctx.lineTo(x + 16, y + 40);
        ctx.stroke();

        break;
      }
      case 'box': {
        // Blok Misteri Tanda Tanya kuning retro bersinar: #FFD700
        const cycle = Math.floor(Date.now() / 150) % 3;
        const boxColors = ['#FFD700', '#FFE135', '#E5C100'];
        ctx.fillStyle = boxColors[cycle];
        ctx.fillRect(x, y, 40, 40);

        // Inset shadow #B8860B
        ctx.fillStyle = '#B8860B';
        ctx.fillRect(x + 32, y + 4, 4, 32);
        ctx.fillRect(x + 4, y + 32, 32, 4);

        // Rim luar hitam tebal
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 40, 40);

        // Menggambar Tanda Tanya "?" ikonik di pusat
        ctx.fillStyle = '#000000';
        ctx.font = 'black 28px "Arial", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + 20, y + 20);

        // 4 baut di sudut kotak
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + 4, y + 4, 4, 4);
        ctx.fillRect(x + 32, y + 4, 4, 4);
        ctx.fillRect(x + 4, y + 32, 4, 4);
        ctx.fillRect(x + 32, y + 32, 4, 4);
        break;
      }
      case 'box_empty': {
        // Blok kosong setelah ditabrak (berubah abu-abu kelam flat border hitam)
        ctx.fillStyle = '#7a7a7a';
        ctx.fillRect(x, y, 40, 40);

        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 40, 40);

        // Inset shadow abu-abu tua
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(x + 32, y + 4, 4, 32);
        ctx.fillRect(x + 4, y + 32, 32, 4);

        // Tanda baut kecil sudut hitam
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + 4, y + 4, 4, 4);
        ctx.fillRect(x + 32, y + 4, 4, 4);
        ctx.fillRect(x + 4, y + 32, 4, 4);
        ctx.fillRect(x + 32, y + 32, 4, 4);
        break;
      }
      case 'pipe': {
        // Pipa hijau retro: #00A800 dengan border hitam tebal
        ctx.fillStyle = '#00A800';
        ctx.fillRect(x, y, 40, 40);

        // Highlights/shadows vertikal flat retro
        ctx.fillStyle = '#00D800'; // light stripe
        ctx.fillRect(x + 4, y, 8, 40);
        ctx.fillStyle = '#007800'; // dark stripe
        ctx.fillRect(x + 28, y, 8, 40);

        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(x, y, 40, 40);
        break;
      }
      case 'spike': {
        // Duri baja abu-abu runcing mematikan dengan black borders
        ctx.fillStyle = '#c0c0c0';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;

        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const wOffset = i * 13.3;
          ctx.moveTo(x + wOffset, y + 40);
          ctx.lineTo(x + wOffset + 6.6, y + 8);
          ctx.lineTo(x + wOffset + 13.3, y + 40);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'spring': {
        // Pegas pemantul (Spring Board) dengan gaya Vibrant Palette
        ctx.fillStyle = '#c0c0c0';
        ctx.fillRect(x + 4, y + 24, 32, 16); // dasar logam

        // Border dasar
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 24, 32, 16);

        ctx.fillStyle = '#E40010'; // bantalan merah pegas
        ctx.fillRect(x + 2, y + 8, 36, 8);
        ctx.strokeRect(x + 2, y + 8, 36, 8);

        // Kawat pegas spiral di tengah hitam tebal
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 24);
        ctx.lineTo(x + 28, y + 16);
        ctx.lineTo(x + 12, y + 16);
        ctx.lineTo(x + 24, y + 8);
        ctx.stroke();
        break;
      }
      case 'flag': {
        // Tiang bendera finish cokelat baja silinder dengan border hitam
        ctx.fillStyle = '#eaeaea';
        ctx.fillRect(x + 15, y, 10, 40);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 15, y, 10, 40);

        // Di koordinat gridY tertinggi diisi kibaran bendera segitiga merah menyala dengan outline hitam
        if (tile.gridY === 5) {
          ctx.fillStyle = '#E40010';
          ctx.beginPath();
          ctx.moveTo(x + 16, y + 2);
          ctx.lineTo(x - 22, y + 16);
          ctx.lineTo(x + 16, y + 30);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Beri lambang retro bunderan kuning di bendera
          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.arc(x - 2, y + 16, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'lava': {
        // Lahar membara animasi gelembung gelombang
        const bubbleHeight = Math.sin((Date.now() / 180) + x * 0.08) * 4;
        ctx.fillStyle = '#ef4444'; // lahar dasar oranye merah menyala
        ctx.fillRect(x, y + 8 + bubbleHeight, 41, 32 - bubbleHeight);

        // Permukaan magma cairan
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x, y + bubbleHeight, 41, 8);

        // gelembung lahar yang pecah meletup
        if (Math.random() < 0.08) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x + Math.random() * 30, y + 12 + Math.random() * 20, 3, 3);
        }
        break;
      }
      case 'cloud': {
        // Awan semitransparan background/semisolid
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(x + 10, y + 25, 12, 0, Math.PI * 2);
        ctx.arc(x + 20, y + 15, 15, 0, Math.PI * 2);
        ctx.arc(x + 30, y + 25, 12, 0, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        break;
      }
    }
  };

  const drawCoin = (ctx: CanvasRenderingContext2D, coin: Coin) => {
    const { x, y } = coin;

    // Koin berputar bersinar secara sekuensial waktu
    const scaleX = Math.abs(Math.sin(Date.now() / 120));

    ctx.save();
    // Translasi ke titik tengah koin
    ctx.translate(x + 10, y + 10);
    ctx.scale(scaleX, 1);

    // Lingkaran koin kuning emas dengan outline hitam tebal
    ctx.fillStyle = '#FFD700';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Garis interior pixel tengah koin kemilau
    ctx.fillStyle = '#000000';
    ctx.fillRect(-1.5, -5, 3, 10);

    ctx.restore();
  };

  const drawMushroomEntity = (ctx: CanvasRenderingContext2D, shroom: Mushroom) => {
    const { x, y } = shroom;

    // Batok jamur merah polkadot putih dengan outline hitam
    ctx.fillStyle = '#E40010';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 16, y + 14, 15, Math.PI, 0); // kubah batok
    ctx.lineTo(x + 31, y + 20);
    ctx.lineTo(x + 1, y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // polkadot putih di jamur
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 16, y + 8, 4, 0, Math.PI * 2);
    ctx.arc(x + 7, y + 15, 3, 0, Math.PI * 2);
    ctx.arc(x + 25, y + 15, 3, 0, Math.PI * 2);
    ctx.fill();

    // Gagang/Kaki jamur warna krim dengan outline hitam
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 8, y + 20, 16, 12);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 8, y + 20, 16, 12);

    // Mata kecil hitam
    ctx.fillStyle = '#000';
    ctx.fillRect(x + 11, y + 22, 2.5, 5);
    ctx.fillRect(x + 18, y + 22, 2.5, 5);
  };

  const drawEnemyEntity = (ctx: CanvasRenderingContext2D, enemy: Enemy) => {
    const { x, y, width, height, type, isDead, direction } = enemy;

    if (isDead) {
      // Gambar gepeng tergilas jika tewas dinonaktifkan
      ctx.fillStyle = type === 'turtle' ? '#22c55e' : '#b45309';
      ctx.fillRect(x, y + height - 10, width, 10);
      ctx.fillStyle = '#f87171';
      ctx.font = '8px Arial';
      ctx.fillText('500', x + width / 4, y + height - 16);
      return;
    }

    if (type === 'goomba') {
      // GOOMBA: Jamur cokelat pemarah stubby jengkel (Gaya Vibrant Palette)
      ctx.save();
      // Translasi horizontal flip jika berjalan kanan kiri
      if (direction === 1) {
        ctx.translate(x + width, y);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(x, y);
      }

      // Kubah kepala segitiga cokelat bulat dengan border hitam tebal
      ctx.fillStyle = '#904800';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(32, 2, 32, 18);
      ctx.lineTo(0, 18);
      ctx.quadraticCurveTo(0, 2, 16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mata cemberut Goomba
      ctx.fillStyle = '#000000';
      ctx.fillRect(6, 6, 4, 6);
      ctx.fillRect(22, 6, 4, 6);
      // Alis pemarah miring
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(3, 4); ctx.lineTo(12, 8);
      ctx.moveTo(29, 4); ctx.lineTo(20, 8);
      ctx.stroke();

      // Mulut bertaring tajam naik
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(11, 15); ctx.lineTo(13, 11); ctx.lineTo(15, 15);
      ctx.moveTo(21, 15); ctx.lineTo(19, 11); ctx.lineTo(17, 15);
      ctx.fill();

      // Pantat/Tubuh krim bawah dengan border hitam
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(8, 18, 16, 10);
      ctx.strokeRect(8, 18, 16, 10);

      // Kaki sepatu cokelat melompat alternasi tik dengan stroke hitam
      const stepWalk = Math.floor(Date.now() / 150) % 2;
      ctx.fillStyle = '#451a03';
      if (stepWalk === 0) {
        ctx.fillRect(2, 27, 11, 6); // kaki kiri maju
        ctx.strokeRect(2, 27, 11, 6);
        ctx.fillRect(17, 27, 11, 6);
        ctx.strokeRect(17, 27, 11, 6);
      } else {
        ctx.fillRect(4, 27, 11, 6);
        ctx.strokeRect(4, 27, 11, 6);
        ctx.fillRect(19, 27, 11, 6); // kaki kanan maju
        ctx.strokeRect(19, 27, 11, 6);
      }

      ctx.restore();
    } else if (type === 'turtle') {
      // TURTLE: Kura-kura bertempur baju baja hijau/merah dengan outline hitam tebal
      ctx.save();
      if (direction === 1) {
        ctx.translate(x + width, y);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(x, y);
      }

      // 1. Gambar tempurung punggung hijau retro dengan outline hitam
      ctx.fillStyle = '#00A800';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(18, 22, 14, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineTo(31, 28);
      ctx.lineTo(5, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pola tekstur tempurung kura-kura hitam
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 16); ctx.lineTo(26, 16);
      ctx.moveTo(18, 8); ctx.lineTo(18, 28);
      ctx.stroke();

      // Rim putih list bawah tempurung dengan stroke hitam
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 27, 30, 4);
      ctx.strokeRect(3, 27, 30, 4);

      // 2. Leher panjang & Kepala kuning menoleh mandiri dengan stroke hitam
      ctx.fillStyle = '#FFD700'; // Vibrant yellow
      ctx.fillRect(24, 12, 9, 10);
      ctx.strokeRect(24, 12, 9, 10);

      ctx.beginPath();
      ctx.arc(28, 11, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Paruh tajam & Mata hitam putih retro
      ctx.fillStyle = '#fff';
      ctx.fillRect(26, 7, 3, 5);
      ctx.fillStyle = '#000';
      ctx.fillRect(27, 8, 2, 4);

      // 3. Kaki kura-kura berjalan dengan stroke hitam
      const stepT = Math.floor(Date.now() / 130) % 2;
      ctx.fillStyle = '#FFD700';
      if (stepT === 0) {
        ctx.fillRect(8, 30, 7, 14); // kaki depan
        ctx.strokeRect(8, 30, 7, 14);
        ctx.fillRect(20, 30, 7, 11);
        ctx.strokeRect(20, 30, 7, 11);
      } else {
        ctx.fillRect(8, 30, 7, 11);
        ctx.strokeRect(8, 30, 7, 11);
        ctx.fillRect(20, 30, 7, 14); // kaki belakang maju
        ctx.strokeRect(20, 30, 7, 14);
      }

      ctx.restore();
    }
  };

  const drawPlayerEntity = (ctx: CanvasRenderingContext2D, player: Player) => {
    const { x, y, width, height, facing, state, animFrame, powerState } = player;

    ctx.save();
    // Gunakan flip horizontal untuk menghadap kiri/kanan
    if (facing === 'left') {
      ctx.translate(x + width, y);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, y);
    }

    // Warna pakaian hero (Merah menyala, celana biru retro, kulit krim peach, stroke hitam tebal)
    const capColor = '#E40010';
    const shirtColor = '#E40010';
    const overallsColor = '#0050B0';
    const skinColor = '#fed7aa';
    const shoeColor = '#451a03';

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.0;

    if (state === 'dead') {
      // Gambar ekspresi mata silang X jika mati robotik
      ctx.fillStyle = capColor;
      ctx.fillRect(6, 4, 18, 10);
      ctx.strokeRect(6, 4, 18, 10);
    }

    // --- STRUKTUR PIXEL PROGRAMMATIC HERO MARIO-STYLE ---
    const scale = powerState === 'super' ? 1.4 : 1.0;
    ctx.scale(scale, scale);

    // 1. Kaki / Sepatu
    ctx.fillStyle = shoeColor;
    if (state === 'run') {
      if (animFrame === 0 || animFrame === 2) {
        ctx.fillRect(2, 35, 10, 5);
        ctx.strokeRect(2, 35, 10, 5);
        ctx.fillRect(16, 35, 8, 5);
        ctx.strokeRect(16, 35, 8, 5);
      } else {
        ctx.fillRect(4, 35, 8, 5);
        ctx.strokeRect(4, 35, 8, 5);
        ctx.fillRect(14, 35, 10, 5);
        ctx.strokeRect(14, 35, 10, 5);
      }
    } else if (state === 'jump') {
      ctx.fillRect(1, 33, 11, 5);
      ctx.strokeRect(1, 33, 11, 5);
      ctx.fillRect(14, 34, 10, 5);
      ctx.strokeRect(14, 34, 10, 5);
    } else {
      ctx.fillRect(3, 35, 9, 5);
      ctx.strokeRect(3, 35, 9, 5);
      ctx.fillRect(14, 35, 9, 5);
      ctx.strokeRect(14, 35, 9, 5);
    }

    // 2. Celana Overalls Biru
    ctx.fillStyle = overallsColor;
    ctx.fillRect(4, 24, 18, 11);
    ctx.strokeRect(4, 24, 18, 11);
    
    // Tali bahu suspender baju monyet biru dengan outline hitam
    ctx.fillRect(6, 18, 4, 6);
    ctx.strokeRect(6, 18, 4, 6);
    ctx.fillRect(16, 18, 4, 6);
    ctx.strokeRect(16, 18, 4, 6);

    // Kancing kuning overalls bersinar
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(7, 21, 2, 2);
    ctx.fillRect(17, 21, 2, 2);

    // 3. Kaos Lengan Merah
    ctx.fillStyle = shirtColor;
    ctx.fillRect(5, 18, 16, 6);
    ctx.strokeRect(5, 18, 16, 6);

    // Lengan kanan kiri mengayun dinamis dengan stroke hitam
    if (state === 'run') {
      if (animFrame % 2 === 0) {
        ctx.fillRect(0, 18, 5, 8);
        ctx.strokeRect(0, 18, 5, 8);
        ctx.fillRect(21, 21, 5, 8);
        ctx.strokeRect(21, 21, 5, 8);
      } else {
        ctx.fillRect(1, 21, 5, 8);
        ctx.strokeRect(1, 21, 5, 8);
        ctx.fillRect(20, 18, 5, 8);
        ctx.strokeRect(20, 18, 5, 8);
      }
    } else if (state === 'jump') {
      ctx.fillRect(0, 10, 5, 10);
      ctx.strokeRect(0, 10, 5, 10);
      ctx.fillRect(21, 20, 5, 8);
      ctx.strokeRect(21, 20, 5, 8);
    } else {
      ctx.fillRect(1, 19, 4, 10);
      ctx.strokeRect(1, 19, 4, 10);
      ctx.fillRect(21, 19, 4, 10);
      ctx.strokeRect(21, 19, 4, 10);
    }

    // 4. Kepala & Wajah (Skin + Hair)
    ctx.fillStyle = skinColor;
    ctx.fillRect(6, 6, 14, 12);
    ctx.strokeRect(6, 6, 14, 12);

    // Hidung besar retro dengan stroke hitam
    ctx.fillRect(18, 10, 5, 4);
    ctx.strokeRect(18, 10, 5, 4);

    // Kumis hitam tebal legendaris!
    ctx.fillStyle = '#000000';
    ctx.fillRect(16, 13, 6, 2.5);

    // Mata hitam menatap tajam ke depan
    ctx.fillStyle = '#000000';
    ctx.fillRect(13, 8, 3, 4);

    // Rambut coklat belakang kelopak
    ctx.fillStyle = '#451a03';
    ctx.fillRect(4, 9, 4, 8);
    ctx.strokeRect(4, 9, 4, 8);

    // 5. Topi Merah Retro (Cap) dengan stroke hitam
    ctx.fillStyle = capColor;
    ctx.fillRect(4, 3, 16, 4);
    ctx.strokeRect(4, 3, 16, 4);

    ctx.fillRect(8, 1, 11, 2);
    ctx.strokeRect(8, 1, 11, 2);

    ctx.fillRect(12, 4, 11, 2);
    ctx.strokeRect(12, 4, 11, 2);

    ctx.restore();
  };

  return (
    <div className="relative overflow-hidden w-full h-full bg-slate-950 flex flex-col justify-center items-center">
      {/* HUD Bar Overlay minimalis di atas canvas untuk mobile/desktop info */}
      <div className="absolute top-3 left-4 right-4 z-10 flex justify-between items-center text-white text-sm font-mono bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-lg border border-slate-700 pointer-events-none select-none">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1">
            <span className="text-red-500">❤️</span>
            <span className="font-bold text-red-400">
              {playerHP <= 0 ? 'MATI' : '█'.repeat(playerHP) + '░'.repeat(Math.max(0, 4 - playerHP))}
            </span>
            {isSuper && <span className="text-emerald-400 text-xs font-bold px-1 py-0.5 rounded border border-emerald-500/30 ml-2 bg-emerald-500/20">SUPER</span>}
          </div>
        </div>
        <div className="flex items-center space-x-6 text-xs md:text-sm">
          <div><span className="text-yellow-400">🪙</span> {playerRef.current.coins}</div>
          <div className="hidden sm:block"><span className="text-sky-400">PTS:</span> {playerRef.current.score}</div>
          <div><span className="text-emerald-400">LVL:</span> {editorCustomLevel ? 'CUSTOM' : level.id}</div>
        </div>
      </div>

      <div className="bg-slate-950 flex justify-center items-center w-full px-2 sm:px-6">
        <div className="relative w-full max-w-4xl border-4 border-slate-800 rounded-2xl overflow-hidden shadow-2xl bg-slate-900 aspect-[4/3]">
          <canvas
            id="game-canvas"
            ref={canvasRef}
            width={800}
            height={600}
            className="w-full h-full object-cover select-none"
          />

          {/* overlay pause */}
          {isPaused && isPlaying && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-30 flex flex-col justify-center items-center text-white">
              <h2 className="text-4xl font-sans tracking-tight font-black text-rose-500 text-center uppercase drop-shadow-lg mb-2">Permainan Ditunda</h2>
              <p className="text-slate-300 font-mono text-xs max-w-sm text-center px-4 leading-relaxed mb-6">
                Tekan tombol pause kembali atau ESC untuk lanjut meloncat rintangan.
              </p>
              <div className="animate-pulse bg-rose-500/20 text-rose-300 border border-rose-500/40 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase font-mono">
                Sesi Terhenti
              </div>
            </div>
          )}

          {/* overlay game over */}
          {playerHP <= 0 && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-xs z-30 flex flex-col justify-center items-center text-white">
              <span className="text-6xl mb-4">💀</span>
              <h1 className="text-5xl font-sans tracking-tight font-black text-red-500 uppercase drop-shadow-md mb-2">GAME OVER</h1>
              <p className="text-slate-400 font-mono text-sm max-w-sm text-center px-4 leading-relaxed mb-6">
                Nyawa pahlawan retro Anda telah habis terkuras. Jangan menyerah! Pelajari rintangan dan taklukkan kembali.
              </p>
              <button
                id="btn-restart-death"
                onClick={() => window.location.reload()}
                className="cursor-pointer bg-red-600 hover:bg-red-500 transition px-6 py-2.5 rounded-xl font-bold tracking-wide shadow-lg border-b-4 border-red-800 hover:border-red-600 text-sm font-mono text-white active:scale-95"
              >
                Mulai Ulang Penuh (Reset)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* VIRTUAL GAMEPAD SUPPORT FOR TOUCH SCREENS / MOBILE DEVICES */}
      <div className="w-full max-w-4xl p-4 flex justify-between items-center bg-slate-950 select-none px-6">
        {/* D-PAD / Padarah kiri kanan */}
        <div className="flex space-x-3">
          <button
            id="btn-left"
            onTouchStart={() => handleVirtualButton('left', true)}
            onTouchEnd={() => handleVirtualButton('left', false)}
            onMouseDown={() => handleVirtualButton('left', true)}
            onMouseUp={() => handleVirtualButton('left', false)}
            onMouseLeave={() => handleVirtualButton('left', false)}
            className="w-14 h-14 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-2xl flex justify-center items-center text-white border-2 border-slate-700 shadow-md touch-none cursor-pointer text-xl select-none"
          >
            ◀
          </button>
          <button
            id="btn-right"
            onTouchStart={() => handleVirtualButton('right', true)}
            onTouchEnd={() => handleVirtualButton('right', false)}
            onMouseDown={() => handleVirtualButton('right', true)}
            onMouseUp={() => handleVirtualButton('right', false)}
            onMouseLeave={() => handleVirtualButton('right', false)}
            className="w-14 h-14 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-2xl flex justify-center items-center text-white border-2 border-slate-700 shadow-md touch-none cursor-pointer text-xl select-none"
          >
            ▶
          </button>
        </div>

        {/* Keyboard hints */}
        <div id="keyboard-hint" className="hidden md:flex flex-col items-center text-slate-500 font-mono text-xxs leading-relaxed">
          <span>Gunakan Tombol Keyboard:</span>
          <span>◄ / ► / A / D : Jalan | ▲ / Space / W : Lompat</span>
          <span>Tahan SHIFT : Lari Cepat (Dash)</span>
        </div>

        {/* Action Pad: Lompat */}
        <div className="flex space-x-3">
          <button
            id="btn-virtual-dash"
            onTouchStart={() => handleVirtualButton('dash', true)}
            onTouchEnd={() => handleVirtualButton('dash', false)}
            onMouseDown={() => handleVirtualButton('dash', true)}
            onMouseUp={() => handleVirtualButton('dash', false)}
            onMouseLeave={() => handleVirtualButton('dash', false)}
            className="w-12 h-12 bg-indigo-900 active:bg-indigo-800 rounded-full flex justify-center items-center text-white text-xs font-bold border border-indigo-500 shadow-md touch-none cursor-pointer select-none"
          >
            RUN
          </button>
          <button
            id="btn-jump"
            onTouchStart={() => handleVirtualButton('jump', true)}
            onTouchEnd={() => handleVirtualButton('jump', false)}
            onMouseDown={() => handleVirtualButton('jump', true)}
            onMouseUp={() => handleVirtualButton('jump', false)}
            onMouseLeave={() => handleVirtualButton('jump', false)}
            className="w-16 h-16 bg-rose-600 hover:bg-rose-500 active:bg-rose-400 rounded-full flex justify-center items-center text-white text-lg font-bold border-2 border-rose-400 shadow-xl touch-none cursor-pointer select-none"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
}
