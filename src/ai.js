// Yapay zekâ: yasal eylemleri puanlayıp en iyisini seçer. DOM'a dokunmaz.
// Hamle hakkı kıt olduğu için puan, orana değil net kazanca bakar.
import { CONFIG } from './config.js';
import { getLegalActions } from './rules.js';

const N = CONFIG.boardSize;
const MID = (N - 1) / 2;

// Merkeze yakınlık bonusu: merkezde 1, köşede 0
function centerBonus(row, col) {
  const dist = Math.abs(row - MID) + Math.abs(col - MID);
  return (MID * 2 - dist) / (MID * 2);
}

// puan = değer kazancı (+ saldırıda rakibin kaybı) + merkez bonusu - maliyet cezası
export function scoreAction(state, action) {
  const { valueWeight, centerWeight, attackValue, costWeight } = CONFIG.ai;
  const value = state.board[action.row * N + action.col].value;
  const valueGain = value * (valueWeight + (action.type === 'attack' ? attackValue : 0));
  return valueGain + centerBonus(action.row, action.col) * centerWeight - action.cost * costWeight;
}

// Başlangıç karesi puanı: çevresindeki (startRadius içindeki) değerlerin uzaklıkla azalan toplamı
export function scoreStart(state, action) {
  const R = CONFIG.ai.startRadius;
  let score = 0;
  for (let r = action.row - R; r <= action.row + R; r++) {
    for (let c = action.col - R; c <= action.col + R; c++) {
      const d = Math.abs(r - action.row) + Math.abs(c - action.col);
      if (r < 0 || c < 0 || r >= N || c >= N || d > R) continue;
      score += state.board[r * N + c].value / (1 + d);
    }
  }
  return score;
}

// noise > 0: puanlara rastgelelik katar (simülasyon ve ileride zorluk seviyesi için)
export function chooseAction(state, noise = 0, rng = Math.random) {
  let best = null;
  let bestScore = 0;
  for (const action of getLegalActions(state)) {
    const base = action.type === 'start' ? scoreStart(state, action) : scoreAction(state, action);
    const score = base * (1 + noise * (rng() - 0.5));
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}
