// Geçici görsel efektler (oyun durumu değildir): kare yükselmesi, kar parçacıkları, uçan yazılar.
import { CONFIG } from './config.js';

const FX = CONFIG.effects;
const rises = [];     // { index, born, delay }
const particles = []; // { index, vx, vy, born, color }
const floaters = [];  // { index, text, color, born }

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
  return rises.length + particles.length + floaters.length > 0;
}

export function clearEffects() {
  rises.length = 0;
  particles.length = 0;
  floaters.length = 0;
}
