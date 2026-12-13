// Geçici görsel efektler (oyun durumu değildir): kare yükselmesi, kar parçacıkları, uçan yazılar,
// fırlatılan kartopları, yükseklik geçişleri, çarpma halkaları ve sarsıntı.
import { CONFIG } from './config.js';

const FX = CONFIG.effects;
const rises = [];     // { index, born, delay }
const particles = []; // { index, vx, vy, born, color }
const floaters = [];  // { index, text, color, born }
const tweens = [];    // { index, from, to, born, ms } karenin değeri yavaşça değişir
const ghosts = [];    // { index, owner, until } top çarpana kadar kare eski sahibinin renginde kalır
const shots = [];     // { from, to, born, ms, kind: throw | drop | roll, player, big }
const rings = [];     // { index, color, born } çarpma halkası
let shake = null;     // { born } saldırıda tahta sarsılır

const ease = (p) => 1 - Math.pow(1 - p, 3);
export function addTween(index, from, to, born, ms) { if (from !== to) tweens.push({ index, from, to, born, ms: Math.max(1, ms) }); }
export function addGhost(index, owner, until) { ghosts.push({ index, owner, until }); }
export function addShot(shot) { shots.push(shot); }
export function addRing(index, color, born) { rings.push({ index, color, born }); }
export function addShake(born) { shake = { born }; }

// Çizilecek değer: geçiş sürüyorsa aradaki değer
export function displayValue(index, value, now) {
  for (const t of tweens) {
    if (t.index !== index || now - t.born >= t.ms) continue;
    return now < t.born ? t.from : t.from + (t.to - t.from) * ease((now - t.born) / t.ms);
  }
  return value;
}

export function ghostOwner(index, owner, now) {
  const g = ghosts.find((x) => x.index === index && now < x.until);
  return g ? g.owner : owner;
}

const withT = (list, now, ms) => list.map((x) => ({ ...x, t: (now - x.born) / (x.ms || ms) })).filter((x) => x.t >= 0 && x.t < 1);
export const activeShots = (now) => withT(shots, now);
export const activeRings = (now) => withT(rings, now, FX.ringMs);

// Sarsıntı: hızla sönen titreşim (piksel)
export function shakeOffset(now) {
  if (!shake) return [0, 0];
  const p = (now - shake.born) / FX.shakeMs;
  if (p < 0 || p >= 1) return [0, 0];
  const amp = FX.shakePx * (1 - p);
  return [Math.sin(p * 40) * amp, Math.cos(p * 33) * amp * 0.5];
}

export function addCapture(indices, color, now) {
  indices.forEach((index, k) => {
    const delay = k * 90; // kartopu yolu sırayla kalksın
    rises.push({ index, born: now, delay });
    for (let i = 0; i < FX.particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.4 + Math.random() * 0.8;
      particles.push({
        index, born: now + delay, color: i % 3 === 0 ? color : CONFIG.colors.snow,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.5 - 0.9,
      });
    }
  });
}

export function addFloater(index, text, color, now) {
  floaters.push({ index, text, color, born: now });
}

// Bir karenin animasyondan gelen ek yüksekliği (0..1 arası çarpan)
export function riseAmount(index, now) {
  let amount = 0;
  for (const r of rises) {
    if (r.index !== index) continue;
    const p = (now - r.born - r.delay) / FX.riseMs;
    if (p > 0 && p < 1) amount = Math.max(amount, Math.sin(p * Math.PI));
  }
  return amount;
}

// Çizim için o anki parçacıklar: ilerleme (0..1) ile
export function activeParticles(now) {
  return particles
    .map((p) => ({ ...p, t: (now - p.born) / FX.particleMs }))
    .filter((p) => p.t >= 0 && p.t < 1);
}

export function activeFloaters(now) {
  return floaters
    .map((f) => ({ ...f, t: (now - f.born) / FX.floatMs }))
    .filter((f) => f.t >= 0 && f.t < 1);
}

// Süresi dolanları atar; hâlâ efekt varsa true döner (animasyon döngüsü için)
export function pruneEffects(now) {
  const prune = (list, alive) => {
    for (let i = list.length - 1; i >= 0; i--) if (!alive(list[i])) list.splice(i, 1);
  };
  prune(rises, (r) => now - r.born - r.delay < FX.riseMs);
  prune(particles, (p) => now - p.born < FX.particleMs);
  prune(floaters, (f) => now - f.born < FX.floatMs);
  prune(tweens, (t) => now - t.born < t.ms);
  prune(ghosts, (g) => now < g.until);
  prune(shots, (x) => now - x.born < x.ms);
  prune(rings, (r) => now - r.born < FX.ringMs);
  if (shake && now - shake.born >= FX.shakeMs) shake = null;
  return rises.length + particles.length + floaters.length + tweens.length + ghosts.length + shots.length + rings.length > 0 || !!shake;
}

export function clearEffects() {
  rises.length = 0;
  particles.length = 0;
  floaters.length = 0;
  for (const list of [tweens, ghosts, shots, rings]) list.length = 0;
  shake = null;
}
