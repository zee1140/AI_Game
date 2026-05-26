/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GameLevel, Tile, Enemy, Coin, BlockType, EnemyType } from '../types';

interface LevelEditorProps {
  onPlayCustomLevel: (customLevel: GameLevel) => void;
}

type ToolType = BlockType | 'enemy_goomba' | 'enemy_turtle' | 'coin_item' | 'eraser';

export default function LevelEditor({ onPlayCustomLevel }: LevelEditorProps) {
  const [bgStyle, setBgStyle] = useState<'sky' | 'underground' | 'sunset' | 'castle'>('sky');
  
  // Ukuran editor grid standard (40 lebar x 15 tinggi ubin)
  const gridWidth = 40;
  const gridHeight = 15;
  
  // State grid yang menampung jenis elemen apa saja yang ditaruh di letak koordinat (X, Y)
  // Default diisi kosong dan ubin tanah padat di 2 baris terbawah
  const [gridData, setGridData] = useState<{ [key: string]: ToolType }>(() => {
    const initial: { [key: string]: ToolType } = {};
    // Letakkan tanah dasar awal di baris 13 & 14
    for (let x = 0; x < gridWidth; x++) {
      initial[`${x}-13`] = 'ground';
      initial[`${x}-14`] = 'ground';
    }
    // Gantungkan satu bendera finish awal di kolom 38
    for (let y = 5; y <= 12; y++) {
      initial[`38-${y}`] = 'flag';
    }
    // Satu awan di atas bendera
    initial[`38-4`] = 'cloud';
    return initial;
  });

  const [selectedTool, setSelectedTool] = useState<ToolType>('brick');

  const handleCellClick = (x: number, y: number) => {
    const key = `${x}-${y}`;
    const newGrid = { ...gridData };

    if (selectedTool === 'eraser') {
      delete newGrid[key];
    } else {
      newGrid[key] = selectedTool;
    }
    setGridData(newGrid);
  };

  const clearGrid = () => {
    if (window.confirm('Apakah Anda yakin ingin mengosongkan level ini dan mulai dari lembar baru?')) {
      setGridData({});
    }
  };

  const loadPresetTemplate = () => {
    const template: { [key: string]: ToolType } = {};
    // Menggambar ground bawah
    for (let x = 0; x < gridWidth; x++) {
      if (x === 12 || x === 13 || x === 26 || x === 27) continue; // letakkan jurang maut
      template[`${x}-13`] = 'ground';
      template[`${x}-14`] = 'ground';
    }
    // Tambah platform gantung
    template['6-9'] = 'brick';
    template['7-9'] = 'box';
    template['8-9'] = 'brick';
    template['9-9'] = 'box';
    template['10-9'] = 'brick';

    // Tambah pegas meloncat jurang pertama
    template['11-12'] = 'spring';

    // Kelompok koin melayang
    template['15-6'] = 'coin_item';
    template['16-6'] = 'coin_item';
    template['17-6'] = 'coin_item';

    template['18-10'] = 'pipe';
    template['18-11'] = 'pipe';
    template['18-12'] = 'pipe';

    template['22-12'] = 'spike';
    template['23-12'] = 'spike';

    template['29-12'] = 'spring';

    // spawn bendera finish
    for (let y = 6; y <= 12; y++) {
      template[`37-${y}`] = 'flag';
    }
    template['37-5'] = 'cloud';

    // spawn musuh
    template['8-12'] = 'enemy_goomba';
    template['20-12'] = 'enemy_turtle';

    setGridData(template);
  };

  // Compile grid draf menjadi sasis GameLevel siap tempur
  const handleTestPlay = () => {
    const tiles: Tile[] = [];
    const enemies: Enemy[] = [];
    const coins: Coin[] = [];

    // Iterasi semua grid key
    Object.keys(gridData).forEach((key) => {
      const [strX, strY] = key.split('-');
      const x = parseInt(strX);
      const y = parseInt(strY);
      const val = gridData[key];

      const absoluteX = x * 40;
      const absoluteY = y * 40;
      const tileId = `custom-tile-${x}-${y}-${Math.random().toString(36).substring(2, 6)}`;

      if (val === 'enemy_goomba' || val === 'enemy_turtle') {
        const type: EnemyType = val === 'enemy_turtle' ? 'turtle' : 'goomba';
        const height = type === 'turtle' ? 44 : 32;
        enemies.push({
          id: `custom-enemy-${x}-${y}-${Math.random().toString(36).substring(2, 6)}`,
          x: absoluteX,
          y: absoluteY + (40 - height),
          startX: absoluteX,
          vx: type === 'turtle' ? -1.5 : -1.0,
          vy: 0,
          width: type === 'turtle' ? 36 : 32,
          height,
          type,
          isDead: false,
          deadTimer: 0,
          patrolRange: 100,
          direction: -1,
        });
      } else if (val === 'coin_item') {
        coins.push({
          id: `custom-coin-${x}-${y}-${Math.random().toString(36).substring(2, 6)}`,
          gridX: x,
          gridY: y,
          x: absoluteX + 10,
          y: absoluteY + 10,
          width: 20,
          height: 20,
          collected: false,
          isFloating: true,
        });
      } else {
        // block tiles reguler
        tiles.push({
          id: tileId,
          gridX: x,
          gridY: y,
          x: absoluteX,
          y: absoluteY,
          type: val as BlockType,
        });
      }
    });

    // Validasi bendera wajib ditaruh agar level bisa ditamatkan
    const hasFlag = tiles.some((t) => t.type === 'flag');
    if (!hasFlag) {
      alert('⚠️ Peringatan: Level Anda harus memiliki sekurang-kurangnya sebuah Tiang Bendera (Flag) agar pemain dapat menamatkan permainan ini!');
    }

    const customLevel: GameLevel = {
      id: 999, // ID khusus custom level kustom
      name: 'Karya Kreatif Saya',
      gridWidth,
      gridHeight,
      tiles,
      enemies,
      coins,
      bgStyle,
    };

    onPlayCustomLevel(customLevel);
  };

  return (
    <div className="bg-white border-4 border-black rounded-3xl p-6 shadow-retro-block mb-12 text-black">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 pb-6 border-b-4 border-black">
        <div>
          <h2 className="text-2xl font-sans tracking-tight font-black text-black flex items-center space-x-2 text-retro-shadow-sm uppercase">
            <span>🛠️</span> <span>Editor Level Sandbox</span>
          </h2>
          <p className="text-black text-xs font-mono font-bold uppercase tracking-wider mt-1">
            Gambarkan dunia Anda sendiri, sematkan musuh, koin, lahar panas, dan luncurkan tombol Playtest!
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            id="btn-load-preset"
            onClick={loadPresetTemplate}
            className="cursor-pointer bg-[#FFD700] hover:bg-yellow-300 border-4 border-black px-4 py-2 rounded-xl text-xs font-mono font-black text-black shadow-retro-block-sm transition active:scale-95 btn-retro-active"
          >
            📂 Muat Contoh Preset
          </button>
          <button
            id="btn-clear-canvas"
            onClick={clearGrid}
            className="cursor-pointer bg-[#E40010] hover:bg-red-700 text-white border-4 border-black px-4 py-2 rounded-xl text-xs font-mono font-black shadow-retro-block-sm transition active:scale-95 btn-retro-active"
          >
            🧹 Kosongkan Draf
          </button>
          <button
            id="btn-playtest"
            onClick={handleTestPlay}
            className="cursor-pointer bg-[#00A800] hover:bg-green-600 text-white shadow-retro-block border-4 border-black font-sans font-black tracking-wider px-6 py-2.5 rounded-xl text-xs uppercase transition active:scale-95 btn-retro-active"
          >
            🚀 Mulai Mainkan Level!
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
        {/* Kolom Kiri: Palet Alat Pembuat (Tools Palette) */}
        <div className="xl:col-span-1 bg-[#FFE135]/15 p-4 border-4 border-black rounded-2xl flex flex-col gap-5 shadow-retro-block-sm text-black">
          <div>
            <span className="text-black font-mono text-xs uppercase font-extrabold tracking-widest block mb-2">
              1. Pilihan Gaya Atmosfer
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['sky', 'underground', 'sunset', 'castle'] as const).map((style) => (
                <button
                  key={style}
                  onClick={() => setBgStyle(style)}
                  className={`cursor-pointer capitalize px-3 py-1.5 rounded-lg text-xs font-sans border-2 transition text-center font-black btn-retro-active ${
                    bgStyle === style
                      ? 'bg-black text-yellow-300 border-black shadow-retro-block-sm'
                      : 'bg-white text-black border-black/15 hover:border-black'
                  }`}
                >
                  {style === 'sky' && '🟢 Padang'}
                  {style === 'underground' && '🟣 Goa'}
                  {style === 'sunset' && '🟠 Senja'}
                  {style === 'castle' && '🔴 Benteng'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-black font-mono text-xs uppercase font-extrabold tracking-widest block mb-1.5">
              2. Palet Kuas Konstruksi
            </span>
            <p className="text-black text-xxs font-mono mb-3 leading-relaxed font-semibold">
              Klik kuas ubin, lalu gores ke kotak editor kanvas di sebelah kanan.
            </p>

            <div className="flex flex-col gap-2">
              {/* UBIN SOLID */}
              <div className="border-4 border-black p-2.5 rounded-xl bg-white flex flex-col gap-2 shadow-retro-block-sm">
                <span className="text-black text-xxs uppercase font-black tracking-widest">Platform & Bata:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setSelectedTool('ground')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'ground' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#22c55e]" />
                    <span>Tanah</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('brick')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'brick' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded bg-[#ea580c] border border-black" />
                    <span>Bata</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('box')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'box' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#eab308] flex justify-center items-center font-black text-xxs text-black">?</div>
                    <span>Kotak?</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('pipe')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'pipe' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#16a34a]" />
                    <span>Pipa</span>
                  </button>
                </div>
              </div>

              {/* RINTANGAN DAN BENDA LAIN */}
              <div className="border-4 border-black p-2.5 rounded-xl bg-white flex flex-col gap-2 shadow-retro-block-sm">
                <span className="text-black text-xxs uppercase font-black tracking-widest">Bahaya & Pegas:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setSelectedTool('spike')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'spike' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-2 bg-slate-400" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)', border: '1px solid black' }} />
                    <span>Duri</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('spring')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'spring' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-rose-600 flex items-center justify-center font-bold text-xxs text-white">S</div>
                    <span>Pegas</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('lava')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'lava' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#E40010]" />
                    <span>Lava</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('flag')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'flag' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 bg-[#E40010] rounded-tr-lg" style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }} />
                    <span>Bendera</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('cloud')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'cloud' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-3 rounded-full bg-slate-350 border border-black/30" />
                    <span>Awan</span>
                  </button>
                </div>
              </div>

              {/* COIN & ENEMIES */}
              <div className="border-4 border-black p-2.5 rounded-xl bg-white flex flex-col gap-2 shadow-retro-block-sm">
                <span className="text-black text-xxs uppercase font-black tracking-widest">Musuh & Koin:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => setSelectedTool('coin_item')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'coin_item' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full border border-black bg-[#FFD700]" />
                    <span>Koin</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('enemy_goomba')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'enemy_goomba' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#904800]" />
                    <span>Goomba</span>
                  </button>
                  <button
                    onClick={() => setSelectedTool('enemy_turtle')}
                    className={`flex items-center gap-2 px-2 py-1 rounded-lg text-xs font-mono border-2 transition font-bold ${
                      selectedTool === 'enemy_turtle' ? 'bg-[#FFD700] text-black border-black' : 'bg-slate-50 text-slate-500 border-black/10'
                    }`}
                  >
                    <div className="w-4 h-4 rounded border border-black bg-[#00A800]" />
                    <span>Kura-Kura</span>
                  </button>
                </div>
              </div>

              {/* PENGHAPUS */}
              <button
                onClick={() => setSelectedTool('eraser')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-sans font-black border-4 transition btn-retro-active ${
                  selectedTool === 'eraser'
                    ? 'bg-[#E40010] text-white border-black shadow-retro-block-sm'
                    : 'bg-white text-black border-black/15 hover:border-black font-semibold'
                }`}
              >
                <span>🧽</span> <span>PENGHAPUS (Hapus Ubin)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Lembar Kanvas Desain Level (Grid Area) */}
        <div className="xl:col-span-3 bg-white p-4 border-4 border-black rounded-2xl flex flex-col items-center shadow-retro-block text-black">
          <div className="w-full flex justify-between items-center text-xs font-mono font-bold text-black mb-3 border-b-2 border-black pb-2">
            <span>◄ KIRI (Mulai Spawn Player)</span>
            <span>KANAN (Target Finis Bendera) ►</span>
          </div>

          {/* Canvas editor viewport bergulir horizontal */}
          <div className="w-full overflow-x-auto overflow-y-hidden border-4 border-black rounded-xl bg-white flex">
            <div
              className="flex flex-col select-none relative"
              style={{
                width: `${gridWidth * 24}px`,
                height: `${gridHeight * 24}px`,
                // Render backdrop mini background sesuai suasana
                background:
                  bgStyle === 'underground'
                    ? '#0f172a'
                    : bgStyle === 'sunset'
                    ? 'linear-gradient(to bottom, #701a75, #f59e0b)'
                    : bgStyle === 'castle'
                    ? '#111827'
                    : 'linear-gradient(to bottom, #38bdf8, #bae6fd)',
              }}
            >
              {[...Array(gridHeight)].map((_, y) => (
                <div key={y} className="flex h-[24px]">
                  {[...Array(gridWidth)].map((_, x) => {
                    const key = `${x}-${y}`;
                    const val = gridData[key];

                    return (
                      <div
                        key={x}
                        id={`cell-${x}-${y}`}
                        onClick={() => handleCellClick(x, y)}
                        onMouseEnter={(e) => {
                          // Allow drag painting if click is held down
                          if (e.buttons === 1) {
                            handleCellClick(x, y);
                          }
                        }}
                        className="w-[24px] h-[24px] border-[1px] border-white/10 hover:bg-white/20 flex items-center justify-center cursor-cell transition-all"
                        title={`Koordinat: (${x}, ${y})`}
                      >
                        {val && (
                          <div className="w-full h-full flex items-center justify-center">
                            {val === 'ground' && <div className="w-full h-full bg-[#00A800] border border-black/30" />}
                            {val === 'brick' && <div className="w-full h-full bg-[#904800] border border-black" />}
                            {val === 'box' && <div className="w-full h-full bg-[#FFD700] text-[10px] flex items-center justify-center font-black text-black border border-black">?</div>}
                            {val === 'box_empty' && <div className="w-full h-full bg-[#707070] border border-black" />}
                            {val === 'pipe' && <div className="w-full h-full bg-[#00A800] border-x-2 border-black" />}
                            {val === 'spike' && <div className="w-4 h-4 bg-slate-300 border border-black" style={{ clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />}
                            {val === 'spring' && <div className="w-full h-[12px] mt-2 bg-[#E40010] border border-black rounded-sm" />}
                            {val === 'flag' && <div className="w-1.5 h-full bg-slate-250 border-r border-black" />}
                            {val === 'lava' && <div className="w-full h-full bg-[#E40010] animate-pulse" />}
                            {val === 'cloud' && <div className="w-5 h-3 bg-white border border-black/30 rounded-full" />}
                            {val === 'coin_item' && <div className="w-3.5 h-3.5 bg-[#FFD700] border border-black rounded-full shadow" />}
                            {val === 'enemy_goomba' && <div className="w-4 h-4 bg-[#451a03] border border-black rounded-t-lg" />}
                            {val === 'enemy_turtle' && <div className="w-4 h-5 bg-[#00A800] border-2 border-black rounded-b-lg" />}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="text-black font-semibold font-mono text-xxs leading-relaxed mt-4 w-full bg-[#FFE135]/15 border-2 border-black p-3 rounded-xl shadow-retro-block-sm">
            💡 <span className="text-black font-black uppercase">Tips Menggambar:</span> Anda bisa menahan Klik Kiri mouse dan menggeser pointer di kanvas untuk menggambar ubin panjang secara kilat (drag-painting). Jangan lupa untuk menempatkan bendera di sisi kanan sebagai tujuan finis!
          </div>
        </div>
      </div>
    </div>
  );
}
