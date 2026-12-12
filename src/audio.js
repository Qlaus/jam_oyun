// Web Audio ile üretilen sesler; dosya gerekmez.
import { CONFIG } from './config.js';

let ctx = null;
let muted = false;
try { muted = localStorage.getItem('kartopu-muted') === '1'; } catch { /* depolama yoksa sesli kal */ }

// Tarayıcılar sesi ilk kullanıcı etkileşiminden sonra açar
function ensure() {
  if (muted) return null;
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, duration, { type = 'sine', delay = 0, slide = 1, gain = 1 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + duration);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(CONFIG.audio.volume * gain, t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

// Kısa beyaz gürültü: kar çıtırtısı ve çarpma
function noise(duration, { delay = 0, gain = 0.6, freq = 1800 } = {}) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  amp.gain.value = CONFIG.audio.volume * gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sounds = {
  claim() { tone(660, 0.12, { slide: 1.5 }); noise(0.08, { gain: 0.4, freq: 3000 }); },
  attack() { tone(160, 0.25, { type: 'triangle', slide: 0.5, gain: 1.2 }); noise(0.2, { gain: 0.9, freq: 700 }); },
  roll(steps) {
    noise(0.12 * steps + 0.1, { gain: 0.7, freq: 500 });
    for (let i = 0; i < steps; i++) tone(440 + i * 70, 0.1, { delay: i * 0.09, slide: 1.3, gain: 0.7 });
  },
  build() { tone(523, 0.1); tone(784, 0.16, { delay: 0.09 }); },
  turn() { tone(880, 0.15, { type: 'triangle', gain: 0.5 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { delay: i * 0.12, type: 'triangle' })); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.35, { delay: i * 0.16, type: 'triangle' })); },
  deny() { tone(140, 0.12, { type: 'square', gain: 0.3 }); },
};

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('kartopu-muted', muted ? '1' : '0'); } catch { /* yoksay */ }
  return muted;
}
