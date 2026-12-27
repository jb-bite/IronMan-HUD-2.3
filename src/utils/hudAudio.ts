// Lightweight Web Audio API sci-fi synthesizer for Mark LXXXV visor feedback

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0
) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + Math.min(0.014, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playHudTap(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 1320, 1760, 0.065, 'sine', 0.065);
  playTone(ctx, 2640, 2200, 0.04, 'triangle', 0.025, 0.015);
}

export function playScanStart(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 420, 1480, 0.18, 'sine', 0.065, 0);
  playTone(ctx, 840, 2200, 0.22, 'triangle', 0.032, 0.06);
  playTone(ctx, 1680, 1680, 0.05, 'sine', 0.045, 0.24);
}

export function playScanComplete(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 880, 880, 0.08, 'sine', 0.055, 0);
  playTone(ctx, 1318.5, 1318.5, 0.14, 'sine', 0.065, 0.085);
  playTone(ctx, 1760, 1975.5, 0.18, 'triangle', 0.03, 0.15);
}

export function playMicOn(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 520, 1040, 0.11, 'sine', 0.06, 0);
  playTone(ctx, 780, 1560, 0.13, 'triangle', 0.03, 0.05);
}

export function playMicOff(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 980, 480, 0.11, 'sine', 0.055, 0);
}

export function playHudError(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 290, 210, 0.14, 'sawtooth', 0.04, 0);
  playTone(ctx, 240, 170, 0.18, 'sawtooth', 0.035, 0.14);
}

export function playHudBoot(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 180, 880, 0.28, 'sine', 0.04, 0);
  playTone(ctx, 523.25, 1046.5, 0.24, 'triangle', 0.025, 0.12);
}
