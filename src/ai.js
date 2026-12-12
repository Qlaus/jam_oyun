// Yapay zekâ: yasal eylemleri puanlayıp en iyisini seçer. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { getLegalActions } from './rules.js';

const N = CONFIG.boardSize;
const MID = (N - 1) / 2;

// Merkeze yakınlık bonusu: merkezde en yüksek, köşede 0
function centerBonus(row, col) {
  const dist = Math.abs(row - MID) + Math.abs(col - MID);
  return (MID * 2 - dist) / (MID * 2);
}

// puan = (değer * 2 + merkez bonusu) / maliyet; saldırılar küçük bir çarpan alır
export function scoreAction(state, action) {
  const { valueWeight, centerWeight, attackBonus } = CONFIG.ai;
  const value = state.board[action.row * N + action.col].value;
  let score = (value * valueWeight + centerBonus(action.row, action.col) * centerWeight) / action.cost;
  if (action.type === 'attack') score *= attackBonus;
  return score;
}

export function chooseAction(state) {
  let best = null;
  let bestScore = 0;
  for (const action of getLegalActions(state)) {
    const score = scoreAction(state, action);
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}
