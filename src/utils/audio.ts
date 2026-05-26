/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let audioCtx: AudioContext | null = null;
let isMuted: boolean = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function toggleMute(): boolean {
  isMuted = !isMuted;
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('game_muted', JSON.stringify(isMuted));
  }
  return isMuted;
}

export function getMuted(): boolean {
  if (typeof localStorage !== 'undefined' && isMuted === false) {
    const saved = localStorage.getItem('game_muted');
    if (saved !== null) {
      isMuted = JSON.parse(saved);
    }
  }
  return isMuted;
}

// 1. Jump Sound (Frequency sweep up)
export function playJump(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(650, now + 0.15);

  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.16);
}

// 2. Coin Sound (Dual frequency high beep)
export function playCoin(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(987.77, now); // B5
  osc.frequency.setValueAtTime(1318.51, now + 0.08); // E6

  gain.gain.setValueAtTime(0.15, now);
  gain.gain.setValueAtTime(0.15, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.32);
}

// 3. Enemy Stomp Sound (Short low-frequency crunch)
export function playStomp(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.linearRampToValueAtTime(40, now + 0.1);

  gain.gain.setValueAtTime(0.3, now);
  gain.gain.linearRampToValueAtTime(0.01, now + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.11);
}

// 4. Hit / Damage Sound (Short noise blast)
export function playHit(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Create simple noise buffer or low square freq
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.setValueAtTime(110, now + 0.05);
  osc.frequency.setValueAtTime(55, now + 0.12);

  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.26);
}

// 5. Spring Board (Upward bouncy sweep)
export function playSpring(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
  osc.frequency.exponentialRampToValueAtTime(900, now + 0.25);

  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.26);
}

// 6. Power-up Mushroom Spawn
export function playPowerup(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [330, 392, 659, 523, 587, 784]; // E4, G4, E5, C5, D5, G5
  const step = 0.07;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + index * step);

    gain.gain.setValueAtTime(0.12, now + index * step);
    gain.gain.exponentialRampToValueAtTime(0.005, now + (index + 1) * step);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + index * step);
    osc.stop(now + (index + 1) * step);
  });
}

// 7. Victory Game Win (Jovial melody)
export function playWin(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // C4, E4, G4, C5, E5, G5 (victory chord arpeggio)
  const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
  const durations = [0.1, 0.1, 0.1, 0.15, 0.15, 0.15, 0.4];
  let timeAccum = 0;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now + timeAccum);

    gain.gain.setValueAtTime(0.15, now + timeAccum);
    gain.gain.exponentialRampToValueAtTime(0.001, now + timeAccum + durations[index]);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + timeAccum);
    osc.stop(now + timeAccum + durations[index]);
    timeAccum += durations[index] - 0.02; // slightly overlap
  });
}

// 8. Game Over Sound (Descending sad chord)
export function playLose(): void {
  if (getMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [392, 349, 311, 261]; // G4, F4, D#4, C4
  let timeAccum = 0;

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now + timeAccum);

    gain.gain.setValueAtTime(0.18, now + timeAccum);
    gain.gain.exponentialRampToValueAtTime(0.001, now + timeAccum + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + timeAccum);
    osc.stop(now + timeAccum + 0.25);
    timeAccum += 0.20;
  });
}
