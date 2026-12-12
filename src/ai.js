// Yapay zekâ: başlangıç yerini çevre değerine göre seçer; oyunda her eylemi deneyip
// ortaya çıkan konumu puanlar (aieval.js). DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { getLegalActions } from './rules.js';
import { scoreAfter } from './aieval.js';

const N = CONFIG.boardSize;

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
  if (state.phase === 'play') return chooseByLookahead(state, noise, rng);
  let best = null;
  let bestScore = -Infinity;
  for (const action of getLegalActions(state)) {
    const score = scoreStart(state, action) * (1 + noise * (rng() - 0.5));
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}

// Her eylem (ve turu bitirmek) denenir, en iyi konumu veren seçilir; turu bitirmek daha iyiyse null döner
function chooseByLookahead(state, noise, rng) {
  let best = null;
  let bestScore = scoreAfter(state, null);
  const spread = Math.abs(bestScore) + 10;
  for (const action of getLegalActions(state)) {
    const score = scoreAfter(state, action) + noise * spread * 0.05 * (rng() - 0.5);
    if (score > bestScore) { best = action; bestScore = score; }
  }
  return best;
}
