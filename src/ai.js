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

// noise > 0: puanlara rastgelelik katar (simülasyon ve ileride zorluk seviyesi için)
export function chooseAction(state, noise = 0, rng = Math.random) {
  let best = null;
  let bestScore = 0;
  for (const action of getLegalActions(state)) {
    const score = scoreAction(state, action) * (1 + noise * (rng() - 0.5));
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}
