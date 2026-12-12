// Yapay zekâ: yasal eylemleri puanlayıp en iyisini seçer. DOM'a dokunmaz.
// Hamle hakkı kıt olduğu için puan, orana değil net kazanca bakar.
import { CONFIG } from './config.js';
import { countTiles, getLegalActions, neighbors } from './rules.js';

const N = CONFIG.boardSize;
const MID = (N - 1) / 2;

// Merkeze yakınlık bonusu: merkezde 1, köşede 0
function centerBonus(row, col) {
  const dist = Math.abs(row - MID) + Math.abs(col - MID);
  return (MID * 2 - dist) / (MID * 2);
}

// puan = değer kazancı (+ saldırıda rakibin kaybı) + kare sayısı + merkez bonusu - maliyet cezası
// Saldırı kare farkını iki kat değiştirir; rakip 33 kareye yaklaşınca saldırı acil olur
export function scoreAction(state, action) {
  const { valueWeight, centerWeight, attackValue, costWeight, tileWeight, urgentGap, urgentBonus } = CONFIG.ai;
  const attack = action.type === 'attack';
  const value = state.board[action.row * N + action.col].value;
  const valueGain = value * (valueWeight + (attack ? attackValue : 0));
  const tileGain = tileWeight * (attack ? 2 : 1);
  const urgent = attack && countTiles(state, 1 - state.turn) >= CONFIG.winTiles - urgentGap ? urgentBonus : 0;
  return valueGain + tileGain + urgent + centerBonus(action.row, action.col) * centerWeight - action.cost * costWeight;
}

// Rakibe kaç kenarla değiyor: sınırdaki kare saldırıya açıktır
function exposure(state, row, col) {
  return neighbors(row, col).filter(([r, c]) => state.board[r * N + c].owner === 1 - state.turn).length;
}

// Kar yuvarla puanı: kar iç kareden saldırıya açık sınıra taşınınca değerli
export function scoreRoll(state, action) {
  const gain = exposure(state, action.row, action.col) - exposure(state, action.fromRow, action.fromCol);
  return gain * action.amount * CONFIG.ai.rollWeight;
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
  let bestScore = -Infinity; // yapılabilen hamle varsa sıra boşa geçmesin
  for (const action of getLegalActions(state)) {
    const isRoll = action.type === 'roll';
    const base = action.type === 'start' ? scoreStart(state, action) : isRoll ? scoreRoll(state, action) : scoreAction(state, action);
    if (isRoll && base <= 0) continue; // anlamsız yuvarlamayla hamle harcanmaz
    const score = base * (1 + noise * (rng() - 0.5));
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}
