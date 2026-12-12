// Başlangıç durumu ve seed'li harita üretimi. DOM'a dokunmaz.
import { CONFIG } from './config.js';

// Seed'li rastgele sayı üreteci (mulberry32): aynı seed, aynı dizi
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return Math.floor(Math.random() * 1e9);
}

// Karelerin değerlerini üretir: merkez yüksek, köşeler düşük, 180° simetrik
export function generateValues(seed) {
  const n = CONFIG.boardSize;
  const { minValue, maxValue, valueNoise } = CONFIG;
  const rng = makeRng(seed);
  const values = new Array(n * n).fill(0);
  const mid = (n - 1) / 2;
  const minDist = 1;       // merkezdeki 4 karenin uzaklığı
  const maxDist = mid * 2; // köşenin uzaklığı
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      const mirror = (n - 1 - r) * n + (n - 1 - c);
      // Karşı köşedeki eş zaten üretildiyse aynala
      if (values[mirror]) { values[i] = values[mirror]; continue; }
      const dist = Math.abs(r - mid) + Math.abs(c - mid);
      const closeness = 1 - (dist - minDist) / (maxDist - minDist);
      const base = minValue + closeness * (maxValue - minValue);
      const noise = (rng() * 2 - 1) * valueNoise;
      values[i] = Math.max(minValue, Math.min(maxValue, Math.round(base + noise)));
    }
  }
  return values;
}

// Yeni oyun durumu: düz, JSON'a çevrilebilir nesne
export function createGame(seed = randomSeed(), mode = 'ai') {
  // base: karenin asıl değeri (ezilen kar buna kadar geri birikir), held: aynı sahipte geçen tur sayısı
  const board = generateValues(seed).map((value) => ({ value, base: value, owner: -1, held: 0 }));
  // Yazı tura: kazanan ilk başlangıç karesini seçer (haritadan bağımsız rastgele)
  const coinWinner = Math.random() < 0.5 ? 0 : 1;
  return {
    seed,
    mode, // 'ai' ya da 'pvp'
    board,
    players: CONFIG.playerNames.map((name, i) => ({
      name,
      snow: CONFIG.startSnow + (i === 1 ? CONFIG.secondPlayerBonus : 0),
      clockMs: CONFIG.clock.startSeconds * 1000, // kalan süre
    })),
    phase: 'setup', // 'setup': başlangıç kareleri seçiliyor, 'play': oyun
    coinWinner,
    turn: coinWinner, // sırası gelen oyuncu (0 Mavi, 1 Turuncu)
    round: 1,
    winner: null,
    lastIncome: 0,
    actionsLeft: 1,
    turnsPlayed: 0, // oyun aşamasında oynanan tur sayısı
  };
}
