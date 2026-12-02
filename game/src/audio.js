// Sound without audio files: a handful of WebAudio bleeps synthesised on
// the spot. The context is created lazily on the first user gesture (a key
// press or click), which is when browsers allow sound to start.

let context = null;
let muted = false;

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  context = new AC();
  return context;
}

function blip(freqFrom, freqTo, seconds, type, volume) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export const sfx = {
  unlock() {
    ensureContext();
  },
  shoot() {
    blip(880, 320, 0.08, 'square', 0.05);
  },
  explosion(big) {
    blip(big ? 220 : 300, 40, big ? 0.35 : 0.2, 'sawtooth', 0.12);
  },
  pickup() {
    blip(660, 1320, 0.12, 'sine', 0.09);
  },
  hurt() {
    blip(320, 60, 0.4, 'sawtooth', 0.16);
  },
  wave() {
    blip(440, 880, 0.25, 'triangle', 0.1);
  },
  gameOver() {
    blip(392, 98, 0.9, 'triangle', 0.14);
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
