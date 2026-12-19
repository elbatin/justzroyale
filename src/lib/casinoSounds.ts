/**
 * Casino Sound Engine — Web Audio API (procedural, no files)
 */

let _ctx: AudioContext | null = null;
let _vol = 0.65;
let _muted = false;

function ctx(): AudioContext {
  if (!_ctx) _ctx = new AudioContext();
  if (_ctx.state === 'suspended') void _ctx.resume();
  return _ctx;
}

function v() { return _muted ? 0 : _vol; }

function tone(
  freq: number, vol: number, start: number, dur: number,
  type: OscillatorType = 'sine', freqEnd?: number
) {
  const c = ctx();
  const g = c.createGain();
  g.gain.setValueAtTime(vol * v(), start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(c.destination);
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (freqEnd !== undefined) o.frequency.linearRampToValueAtTime(freqEnd, start + dur);
  o.connect(g);
  o.start(start);
  o.stop(start + dur + 0.01);
}

function burst(vol: number, start: number, dur: number) {
  const c = ctx();
  const size = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, size, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < size; i++) d[i] = Math.random() * 2 - 1;
  const g = c.createGain();
  g.gain.setValueAtTime(vol * v(), start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  g.connect(c.destination);
  const s = c.createBufferSource();
  s.buffer = buf;
  s.connect(g);
  s.start(start);
  s.stop(start + dur + 0.01);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function setVolume(vol: number) { _vol = Math.max(0, Math.min(1, vol)); }
export function getVolume() { return _vol; }
export function toggleMute() { _muted = !_muted; return _muted; }
export function isMuted() { return _muted; }

/** Call on first user interaction to unlock AudioContext */
export function unlockAudio() {
  try { ctx(); } catch { /* ignore */ }
}

/** Immediately silences all sounds and closes the AudioContext (navigate away, page unload). */
export function stopCasinoSounds() {
  try {
    if (_ctx) {
      void _ctx.close();
      _ctx = null;
    }
  } catch {
    /* ignore */
  }
}

export function playSpinStart() {
  const c = ctx(); const now = c.currentTime;
  burst(0.12, now, 0.35);
  for (let i = 0; i < 7; i++) {
    tone(120 + Math.random() * 60, 0.08, now + i * 0.048, 0.04, 'square');
  }
}

export function playSymbolDrop(col = 0) {
  const now = ctx().currentTime + col * 0.035;
  tone(160 + col * 15, 0.09, now, 0.07, 'triangle');
  burst(0.05, now, 0.05);
}

export function playClusterWin() {
  const now = ctx().currentTime;
  [523, 659, 784, 1047].forEach((f, i) => {
    tone(f, 0.13, now + i * 0.07, 0.14);
    tone(f * 2, 0.04, now + i * 0.07 + 0.02, 0.09, 'triangle');
  });
}

export function playTumble() {
  const now = ctx().currentTime;
  tone(220, 0.07, now, 0.08, 'square');
  tone(330, 0.04, now + 0.05, 0.07, 'sine');
}

export function playWin() {
  const now = ctx().currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, now + i * 0.1, 0.2));
}

export function playBigWin() {
  const now = ctx().currentTime;
  [392, 494, 587, 740, 880, 1047].forEach((f, i) => {
    tone(f, 0.2, now + i * 0.1, 0.28);
    tone(f * 1.5, 0.06, now + i * 0.1 + 0.04, 0.13, 'triangle');
  });
  tone(1047, 0.18, now + 0.64, 0.55);
  tone(1319, 0.12, now + 0.74, 0.45);
}

export function playSuperWin() {
  const now = ctx().currentTime;
  [262, 330, 392, 494, 587, 740, 880, 1047, 1319].forEach((f, i) => {
    tone(f, 0.19, now + i * 0.08, 0.24);
    tone(f * 2, 0.06, now + i * 0.08, 0.13, 'triangle');
  });
  tone(1047, 0.22, now + 0.78, 0.7);
  tone(1319, 0.17, now + 0.85, 0.6);
  tone(1568, 0.13, now + 0.95, 0.5);
}

export function playMegaWin() {
  const c = ctx(); const now = c.currentTime;
  burst(0.22, now, 0.45);
  tone(65, 0.28, now, 0.35, 'sawtooth');
  [131, 165, 196, 247, 294, 370, 440, 523, 659, 784, 987, 1174].forEach((f, i) => {
    tone(f, 0.16, now + i * 0.065, 0.32);
    tone(f * 1.5, 0.05, now + i * 0.065 + 0.02, 0.18, 'triangle');
  });
  [523, 659, 784, 1047].forEach((f) => tone(f, 0.17, now + 0.85, 1.1));
}

export function playUltraWin() {
  const c = ctx(); const now = c.currentTime;
  burst(0.32, now, 0.75);
  tone(55, 0.35, now, 0.7, 'sawtooth');
  tone(82, 0.27, now + 0.05, 0.6, 'sawtooth');
  // Rising sweep
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(100, now);
  o.frequency.exponentialRampToValueAtTime(2200, now + 1.1);
  g.gain.setValueAtTime(0.13 * v(), now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
  o.connect(g); g.connect(c.destination);
  o.start(now); o.stop(now + 1.15);
  // Epic fanfare
  [262, 330, 392, 523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => {
    tone(f, 0.2, now + 0.28 + i * 0.078, 0.38);
    tone(f * 2, 0.06, now + 0.28 + i * 0.078 + 0.03, 0.18, 'triangle');
  });
  [523, 659, 784, 1047, 1319].forEach((f) => tone(f, 0.16, now + 1.1, 1.4));
}

export function playFreeSpinTrigger() {
  const c = ctx(); const now = c.currentTime;
  burst(0.06, now, 1.4);
  [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => {
    tone(f, 0.18, now + i * 0.11, 0.28);
    tone(f * 2, 0.07, now + i * 0.11 + 0.03, 0.18, 'triangle');
    tone(f / 2, 0.04, now + i * 0.11, 0.14);
  });
}

export function playScatterLand() {
  const now = ctx().currentTime;
  [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.13, now + i * 0.07, 0.18));
}

export function playZeusStrike() {
  const c = ctx(); const now = c.currentTime;
  burst(0.38, now, 0.75);
  tone(55, 0.32, now, 0.55, 'sawtooth');
  tone(3200, 0.28, now, 0.025, 'sawtooth');
  tone(1600, 0.18, now + 0.02, 0.07, 'square');
  tone(800, 0.13, now + 0.07, 0.14, 'sine');
  burst(0.18, now + 0.1, 1.0);
}

export function playLightningSmall() {
  const c = ctx(); const now = c.currentTime;
  burst(0.15, now, 0.18);
  tone(2000, 0.2, now, 0.02, 'sawtooth');
  tone(800, 0.1, now + 0.02, 0.09, 'square');
}

export function playMultiplierReveal(value: number) {
  const now = ctx().currentTime;
  const base = Math.min(260 + value * 4, 1100);
  tone(base, 0.18, now, 0.13);
  tone(base * 1.5, 0.1, now + 0.05, 0.1, 'triangle');
  tone(base * 2, 0.06, now + 0.09, 0.1);
}

export function playCoinRain() {
  const now = ctx().currentTime;
  for (let i = 0; i < 14; i++) {
    tone(700 + Math.random() * 500, 0.06, now + i * 0.045, 0.07);
  }
}

/** Returns tier label for a given win multiplier */
export function getWinTier(winAmount: number, bet: number): WinTier | null {
  const m = bet > 0 ? winAmount / bet : 0;
  if (m <= 0) return null;
  if (m < 5) return 'win';
  if (m < 15) return 'big_win';
  if (m < 35) return 'super_win';
  if (m < 80) return 'mega_win';
  return 'ultra_win';
}

export type WinTier = 'win' | 'big_win' | 'super_win' | 'mega_win' | 'ultra_win';

export function playWinByTier(tier: WinTier) {
  switch (tier) {
    case 'win':       return playWin();
    case 'big_win':   return playBigWin();
    case 'super_win': return playSuperWin();
    case 'mega_win':  return playMegaWin();
    case 'ultra_win': return playUltraWin();
  }
}
