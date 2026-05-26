/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GameLevel } from './types';
import { getDefaultLevels } from './utils/levels';
import { getMuted, toggleMute } from './utils/audio';
import GameCanvas from './components/GameCanvas';
import LevelEditor from './components/LevelEditor';
import {
  Gamepad2,
  Hammer,
  Volume2,
  VolumeX,
  RotateCcw,
  Trophy,
  Star,
  Zap,
  HelpCircle,
  Coins,
  ShieldAlert,
  Flame,
  FlameKindling
} from 'lucide-react';

export default function App() {
  const [levels, setLevels] = useState<GameLevel[]>([]);
  const [selectedLevelIndex, setSelectedLevelIndex] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'play' | 'editor'>('play');
  
  // Custom level state dari sandbox editor
  const [customLevel, setCustomLevel] = useState<GameLevel | null>(null);
  
  // Game states untuk HUD eksternal
  const [coins, setCoins] = useState<number>(0);
  const [points, setPoints] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  
  const [resetKey, setResetKey] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isLevelCleared, setIsLevelCleared] = useState<boolean>(false);

  // Load level awal
  useEffect(() => {
    const list = getDefaultLevels();
    setLevels(list);
    setIsMuted(getMuted());

    // Load High score dari localStorage
    if (typeof window !== 'undefined') {
      const savedScore = localStorage.getItem('retro_high_score');
      if (savedScore) {
        setHighScore(parseInt(savedScore));
      }
    }
  }, []);

  const handleCoinsChange = (newCoins: number) => {
    setCoins(newCoins);
  };

  const handleScoreChange = (newScore: number) => {
    setPoints(newScore);
    if (newScore > highScore) {
      setHighScore(newScore);
      localStorage.setItem('retro_high_score', newScore.toString());
    }
  };

  const handleLivesChange = (diff: number) => {
    setLives((prev) => Math.max(0, prev + diff));
  };

  const handleLevelComplete = () => {
    setIsLevelCleared(true);
  };

  const handlePlayerDeath = () => {
    // Sesi tamat saat HP/nyawa nol, GameCanvas sudah handle popup internal draf kematian.
  };

  const handleMuteToggle = () => {
    const nextMute = toggleMute();
    setIsMuted(nextMute);
  };

  const handleReloadLevel = () => {
    setResetKey((prev) => prev + 1);
    setIsLevelCleared(false);
  };

  const handlePlayCustomLevel = (createdLevel: GameLevel) => {
    setCustomLevel(createdLevel);
    setActiveTab('play');
    setResetKey((prev) => prev + 1);
    setIsLevelCleared(false);
  };

  // Pilih Level Resmi dari Daftar
  const handleSelectOfficialLevel = (index: number) => {
    setCustomLevel(null); // Hapus mode kustom jika sedang aktif
    setSelectedLevelIndex(index);
    setResetKey((prev) => prev + 1);
    setIsLevelCleared(false);
  };

  const activeLevel = customLevel || levels[selectedLevelIndex];

  return (
    <div className="min-h-screen bg-plumber-sky text-black flex flex-col justify-between font-sans selection:bg-yellow-400 selection:text-black">
      {/* HEADER NAVIGASI RETRO */}
      <header className="border-b-4 border-black bg-[#FFD700] sticky top-0 z-40 px-4 py-3 sm:px-8 shadow-retro-block">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 border-4 border-black rounded-xl bg-[#E40010] flex items-center justify-center font-pixel text-white text-lg shadow-retro-block-sm cursor-pointer animate-retro-bounce">
              M
            </div>
            <div>
              <h1 className="text-xl font-sans font-black tracking-tight text-black flex items-center space-x-2">
                <span className="text-retro-shadow-sm uppercase">Retro 2D Platformer</span>
                <span className="text-xxs font-mono font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ml-2 bg-black text-yellow-400 border border-black shadow-retro-block-sm">
                  v1.2 Sandbox
                </span>
              </h1>
              <p className="text-black text-xxs font-mono font-bold uppercase tracking-widest">Super Jumping Adventures & Map Creator</p>
            </div>
          </div>

          <div className="flex items-center space-x-3.5">
            {/* TABS SELECT */}
            <div className="bg-white border-4 border-black p-1 rounded-2xl flex space-x-1 shadow-retro-block-sm">
              <button
                id="tab-play"
                onClick={() => setActiveTab('play')}
                className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-2 transition ${
                  activeTab === 'play'
                    ? 'bg-[#E40010] text-white border-2 border-black shadow-retro-block-sm'
                    : 'text-black hover:bg-slate-100'
                }`}
              >
                <Gamepad2 size={14} />
                <span>Play Game</span>
              </button>
              <button
                id="tab-editor"
                onClick={() => setActiveTab('editor')}
                className={`cursor-pointer px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-2 transition ${
                  activeTab === 'editor'
                    ? 'bg-[#00A800] text-white border-2 border-black shadow-retro-block-sm'
                    : 'text-black hover:bg-slate-100'
                }`}
              >
                <Hammer size={14} />
                <span>Level Editor</span>
              </button>
            </div>

            {/* MUTE SOUND */}
            <button
              id="btn-mute"
              onClick={handleMuteToggle}
              title={isMuted ? 'Aktifkan Suara' : 'Matikan Suara'}
              className="cursor-pointer p-2.5 rounded-xl bg-white hover:bg-slate-100 border-4 border-black text-black shadow-retro-block-sm transition-transform active:scale-95 btn-retro-active"
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* RODA UTAMA ISI HALAMAN */}
      <main className="max-w-7xl mx-auto w-full p-4 sm:p-8 flex-grow">
        {activeTab === 'play' ? (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
            {/* KOLOM LEBAR RENDER PERMAINAN */}
            <div className="lg:col-span-3 flex flex-col items-center">
              
              {/* Level Cleared Success banner */}
              {isLevelCleared && (
                <div id="banner-victory" className="w-full max-w-4xl p-5 mb-5 bg-[#00A800] border-4 border-black rounded-2xl shadow-retro-block flex flex-col md:flex-row justify-between items-center text-center md:text-left gap-4 transform transition-all duration-300 scale-100 z-10 animate-pulse text-white">
                  <div>
                    <h3 className="text-xl font-extrabold text-white flex items-center justify-center md:justify-start space-x-2 text-retro-shadow">
                      <span>🏆</span> <span className="uppercase">LEVEL SELESAI (STAGE CLEAR!)</span>
                    </h3>
                    <p className="text-white text-xs font-mono font-bold mt-1">
                      Luar biasa! Pahlawan Anda berhasil mengibarkan bendera finis dan lolos dari rintangan maut.
                    </p>
                  </div>
                  <button
                    id="btn-play-next"
                    onClick={() => {
                      if (customLevel) {
                        setCustomLevel(null);
                        setSelectedLevelIndex(0);
                      } else {
                        setSelectedLevelIndex((prev) => (prev + 1) % levels.length);
                      }
                      setIsLevelCleared(false);
                      setResetKey((prev) => prev + 1);
                    }}
                    className="cursor-pointer bg-[#FFD700] text-black border-4 border-black shadow-retro-block-sm hover:bg-yellow-300 px-5 py-2.5 rounded-xl font-black font-sans text-xs tracking-wider uppercase transition active:scale-95 btn-retro-active"
                  >
                    Bermain Level Selanjutnya ➔
                  </button>
                </div>
              )}

              {/* STATS HEADBAR */}
              <div className="w-full max-w-4xl bg-white border-4 border-black p-4 mb-4 rounded-2xl flex flex-wrap justify-between items-center gap-4 text-xs font-mono text-black shadow-retro-block">
                <div className="flex items-center space-x-2 bg-[#FFD700] text-black px-3.5 py-1.5 rounded-xl border-2 border-black shadow-retro-block-sm font-bold">
                  <span className="text-black">🏆 Highscore Teratas:</span>
                  <span className="font-extrabold text-black">{highScore} Pts</span>
                </div>

                <div className="flex items-center space-x-2">
                  <div className="text-black font-bold uppercase tracking-wider">Memainkan:</div>
                  <span className="bg-[#E40010] text-white border-2 border-black px-3 py-1 rounded-lg font-black shadow-retro-block-sm">
                    {activeLevel ? activeLevel.name : 'Memuat Level...'}
                  </span>
                </div>

                <div className="flex space-x-2">
                  <button
                    id="btn-reload-game"
                    onClick={handleReloadLevel}
                    className="cursor-pointer flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-black text-xxs font-bold transition active:scale-95 border-2 border-black shadow-retro-block-sm btn-retro-active"
                  >
                    <RotateCcw size={12} />
                    <span>Mulai Ulang Level</span>
                  </button>
                </div>
              </div>

              {/* CANVAS GAME ENGINE */}
              {activeLevel ? (
                <div className="border-4 border-black rounded-3xl overflow-hidden shadow-retro-block bg-[#5C94FC]">
                  <GameCanvas
                    level={activeLevel}
                    isPlaying={true}
                    isPaused={false}
                    onCoinsChange={handleCoinsChange}
                    onLivesChange={handleLivesChange}
                    onScoreChange={handleScoreChange}
                    onLevelComplete={handleLevelComplete}
                    onPlayerDeath={handlePlayerDeath}
                    gameResetKey={resetKey}
                    editorCustomLevel={customLevel}
                  />
                </div>
              ) : (
                <div className="w-full max-w-4xl p-24 bg-white border-4 border-black text-center rounded-2xl font-mono text-black shadow-retro-block animate-pulse">
                  Menyiapkan ubin tanah dasar retro...
                </div>
              )}
            </div>

            {/* KOLOM PANEL KANAN: LEVE SELECT DAN TIPS */}
            <div className="space-y-6">
              {/* PANEL 1: PILIHAN LEVEL RESMI */}
              <div className="bg-white border-4 border-black p-5 rounded-2xl shadow-retro-block text-black">
                <h3 className="text-sm font-extrabold text-black uppercase tracking-widest mb-3.5 flex items-center space-x-2 text-retro-shadow-sm">
                  <Star size={16} className="text-[#FFD700] fill-[#FFD700] stroke-black" />
                  <span>Kampanye Level Resmi</span>
                </h3>

                <div className="flex flex-col gap-2.5">
                  {levels.map((lvl, index) => {
                    const isSelected = selectedLevelIndex === index && !customLevel;
                    return (
                      <button
                        key={lvl.id}
                        id={`btn-select-level-${lvl.id}`}
                        onClick={() => handleSelectOfficialLevel(index)}
                        className={`cursor-pointer w-full text-left p-3 rounded-xl border-4 transition flex items-center justify-between group btn-retro-active ${
                          isSelected
                            ? 'bg-[#FFD700] text-black border-black shadow-retro-block-sm font-black'
                            : 'bg-white hover:bg-slate-50 text-black border-black/15 shadow-none'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <span className={`w-7 h-7 border-2 border-black rounded-lg flex items-center justify-center font-black text-xs ${
                            isSelected ? 'bg-black text-yellow-300' : 'bg-slate-100 text-black'
                          }`}>
                            {lvl.id}
                          </span>
                          <div>
                            <div className="font-extrabold text-xs group-hover:text-black">{lvl.name}</div>
                            <span className="text-[10px] font-mono font-bold text-slate-500">
                              {lvl.bgStyle === 'sky' && '🟢 Padang Rumput'}
                              {lvl.bgStyle === 'underground' && '🟣 Bawah Tanah'}
                              {lvl.bgStyle === 'castle' && '🔴 Kastil Bowser'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-lg font-black uppercase text-xs border-2 border-black ${
                            lvl.id === 1 ? 'bg-[#00A800] text-white' :
                            lvl.id === 2 ? 'bg-[#FFD700] text-black' :
                            'bg-[#E40010] text-white'
                          }`}>
                            {lvl.id === 1 ? 'Mudah' : lvl.id === 2 ? 'Sedang' : 'Sulit'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PANEL 2: LEVEL KUSTOM YANG DISIAPKAN */}
              {customLevel && (
                <div className="bg-[#000000]/5 border-4 border-black p-4 rounded-2xl shadow-retro-block-sm text-black">
                  <h4 className="text-xs font-extrabold text-[#00A800] uppercase tracking-wider mb-1 flex items-center space-x-2">
                    <span>⚡</span> <span>Level Kustom Aktif</span>
                  </h4>
                  <p className="text-black text-xxs font-mono leading-relaxed mb-3 font-semibold">
                    Anda sedang berada di sandbox! Untuk mengganti ubin kembali, buka tab Level Editor di atas.
                  </p>
                  <button
                    id="btn-back-to-official"
                    onClick={() => handleSelectOfficialLevel(0)}
                    className="cursor-pointer w-full bg-[#E40010] hover:bg-red-700 text-white text-xxs font-black py-2.5 rounded-lg border-2 border-black shadow-retro-block-sm transition btn-retro-active"
                  >
                    Kembali ke Level Resmi ➔
                  </button>
                </div>
              )}

              {/* PANEL 3: PETUNJUK RINTANGAN MENANTANG */}
              <div className="bg-[#FFE135]/20 border-4 border-black p-5 rounded-2xl shadow-retro-block text-black">
                <h3 className="text-sm font-extrabold text-black uppercase tracking-widest mb-4 flex items-center space-x-2 text-retro-shadow-sm">
                  <HelpCircle size={16} className="text-black" />
                  <span>Ensiklopedia Rintangan</span>
                </h3>

                <div className="flex flex-col gap-3">
                  <div className="flex items-start space-x-2.5 bg-white border-2 border-black p-2.5 rounded-xl shadow-retro-block-sm">
                    <div className="w-6 h-6 rounded border-2 border-black bg-white flex items-center justify-center text-xs font-bold mt-0.5 shadow-sm">🍄</div>
                    <div>
                      <h4 className="text-xs font-black text-black">Jamur Super (Mushroom)</h4>
                      <p className="text-black text-xxs font-mono mt-0.5 max-w-xs leading-relaxed font-semibold">
                        Keluar acak jika Kotak Tanda Tanya dipukul. Karakter membesar, kebal satu kali hantaman musuh, dan mampu menghancurkan ubin Bata Kokoh!
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2.5 bg-white border-2 border-black p-2.5 rounded-xl shadow-retro-block-sm">
                    <div className="w-6 h-6 rounded border-2 border-black bg-[#904800] flex items-center justify-center text-xs font-bold mt-0.5 shadow-sm">👾</div>
                    <div>
                      <h4 className="text-xs font-black text-black">Musuh Goomba & Kura-Kura</h4>
                      <p className="text-black text-xxs font-mono mt-0.5 max-w-xs leading-relaxed font-semibold">
                        Patroli mondar-mandir di tanah. Lompat langsung di atas kepalanya untuk stomping melumpuhkan mereka, atau Anda terluka jika bertabrakan dari samping!
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2.5 bg-white border-2 border-black p-2.5 rounded-xl shadow-retro-block-sm">
                    <div className="w-6 h-6 rounded border-2 border-black bg-slate-300 flex items-center justify-center text-xs font-bold mt-0.5 shadow-sm">▲</div>
                    <div>
                      <h4 className="text-xs font-black text-black">Duri & Lahar Panas (Spikes & Lava)</h4>
                      <p className="text-black text-xxs font-mono mt-0.5 max-w-xs leading-relaxed font-semibold">
                        Lahar mendidih di bagian bawah jurang. Menyentuhnya akan berakibat cedera instan tak terselamatkan. Lompat dengan perhitungan presisi!
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2.5 bg-white border-2 border-black p-2.5 rounded-xl shadow-retro-block-sm">
                    <div className="w-6 h-6 rounded border-2 border-black bg-[#E40010] flex items-center justify-center text-xs font-bold mt-0.5 text-white shadow-sm">S</div>
                    <div>
                      <h4 className="text-xs font-black text-black">Baterai Pegas Board</h4>
                      <p className="text-black text-xxs font-mono mt-0.5 max-w-xs leading-relaxed font-semibold">
                        Pijak permukaan pegas ini untuk memantulkan badan Retro Hero Anda tinggi melampaui kepungan dinding ubin gantung maupun jurang raksasa.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <LevelEditor onPlayCustomLevel={handlePlayCustomLevel} />
        )}
      </main>

      {/* FOOTER RETRO */}
      <footer className="border-t-4 border-black bg-[#FFD700] p-6 text-center text-black font-semibold shadow-retro-block">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-xs uppercase font-mono font-bold tracking-wider">
            Dibuat secara presisi dengan gaya Vibrant Arcade. Kontroler multiplatform didukung sepenuhnya (Keyboard & Layar Sentuh Mobile).
          </p>
          <div className="flex space-x-4">
            <span className="flex items-center space-x-1.5 border-2 border-black bg-white px-2.5 py-1 rounded-lg text-xs font-bold shadow-retro-block-sm"><span className="text-yellow-400">🪙</span> <span>Collect Coins</span></span>
            <span className="flex items-center space-x-1.5 border-2 border-black bg-white px-2.5 py-1 rounded-lg text-xs font-bold shadow-retro-block-sm"><span className="text-[#00A800]">🛠️</span> <span>Design Maps</span></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
