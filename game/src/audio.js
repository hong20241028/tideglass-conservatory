// audio.js — every sound in The Tideglass Conservatory is synthesized with
// WebAudio: rain on glass, drips, keypad beeps, dial clicks, the safe's
// heavy clunk, draining water and the tide door's crank. No audio files.

let ctx = null;
let master = null;
let muted = false;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    startRain();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.9;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function startRain() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 900;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  rainNodes = { src, gain };
  // Occasional drips into the watering can.
  const drip = () => {
    if (!ctx) return;
    tone(1400 + Math.random() * 600, 0.09, 'sine', 0.05, 700);
    setTimeout(drip, 1800 + Math.random() * 4200);
  };
  setTimeout(drip, 1200);
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, vol, type = 'bandpass', delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.2, dur));
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

export const sfx = {
  click: () => tone(660, 0.05, 'triangle', 0.06),
  hover: () => tone(990, 0.03, 'sine', 0.015),
  pickup: () => { tone(523, 0.12, 'triangle', 0.1); tone(784, 0.16, 'triangle', 0.1, null, 0.07); },
  page: () => noiseBurst(0.16, 2400, 0.05),
  keyBeep: (n) => tone(880 + n * 40, 0.08, 'square', 0.035),
  keyBad: () => { tone(196, 0.22, 'square', 0.06); tone(185, 0.3, 'square', 0.06, null, 0.14); },
  safeOpen: () => {
    noiseBurst(0.3, 300, 0.16, 'lowpass');
    tone(98, 0.5, 'sine', 0.2, 55);
    tone(1568, 0.4, 'sine', 0.05, null, 0.18);
    tone(2093, 0.5, 'sine', 0.04, null, 0.3);
  },
  dialClick: () => { noiseBurst(0.05, 3200, 0.07); tone(1200, 0.04, 'square', 0.03); },
  leverClunk: () => { noiseBurst(0.18, 240, 0.18, 'lowpass'); tone(82, 0.35, 'sine', 0.16, 50); },
  drain: () => {
    noiseBurst(2.4, 700, 0.14, 'bandpass');
    tone(220, 2.2, 'sine', 0.05, 110);
    tone(1046, 0.5, 'sine', 0.06, null, 2.0);
  },
  dig: () => { noiseBurst(0.22, 500, 0.1, 'lowpass'); noiseBurst(0.2, 420, 0.09, 'lowpass', 0.24); },
  keyTurn: () => { noiseBurst(0.08, 2800, 0.08); tone(740, 0.1, 'triangle', 0.07, null, 0.06); },
  crank: (i) => {
    noiseBurst(0.28, 380 + i * 60, 0.09, 'bandpass');
    tone(140 + i * 22, 0.3, 'sawtooth', 0.035, 110 + i * 18);
  },
  doorOpen: () => {
    noiseBurst(1.6, 500, 0.12, 'bandpass');
    tone(65, 1.8, 'sine', 0.18, 98);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.09, null, 0.5 + i * 0.16));
  },
  thunder: () => { noiseBurst(1.8, 120, 0.2, 'lowpass'); tone(48, 1.6, 'sine', 0.14, 36); },
  hint: () => { tone(1175, 0.14, 'sine', 0.06); tone(1568, 0.2, 'sine', 0.05, null, 0.1); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'triangle', 0.1, null, i * 0.28)); },
};
