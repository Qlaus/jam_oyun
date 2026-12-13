// Yapay zekâ için bir adım ileri bakış: hamle denenir, ortaya çıkan konum puanlanır. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { applyAction, neighbors, countTiles, totalValue } from './rules.js';

const N = CONFIG.boardSize;
const owners = (state, index, player) => neighbors(Math.floor(index / N), index % N)
  .map(([r, c]) => state.board[r * N + c]).filter((t) => t.owner === player);

// Bu kareyi player komşularından alabilir mi: hemen alabiliyorsa 1, komşu var ama kar yetmiyorsa evFar, yoksa 0
function reach(state, index, player) {
  const tile = state.board[index];
  if (tile.owner !== -1 && tile.shield) return 0;
  const near = owners(state, index, player);
  if (near.length === 0) return 0;
  const cost = Math.max(CONFIG.minCost, tile.value - (near.length - 1) * CONFIG.siegeDiscount);
  const best = Math.max(...near.map((t) => t.value));
  return best - CONFIG.minValue - cost >= CONFIG.minValue ? 1 : CONFIG.ai.evFar;
}

// Bir oyuncunun açıkları (rakibin alabileceği kareler), büyüme imkânı ve dolacak kare sayısı
function sideStats(state, player) {
  let weak = 0;
  let room = 0;
  let regen = 0;
  state.board.forEach((tile, i) => {
    if (tile.owner === player) {
      weak += reach(state, i, 1 - player);
      if (tile.value < tile.base) regen += 1;
    } else if (tile.owner === -1) {
      room += reach(state, i, player) / (tile.value + 1);
    }
  });
  return { weak, room, regen };
}

// Konum puanı (me açısından): kare farkı, dolan kare ve toplam kar farkı, büyüme imkânı, açıklar
export function evaluate(state, me) {
  const w = CONFIG.ai;
  if (state.winner) return state.winner.player === me ? 1e6 : -1e6;
  const op = 1 - me;
  const mine = sideStats(state, me);
  const theirs = sideStats(state, op);
  return w.evTile * (countTiles(state, me) - countTiles(state, op))
    + w.evIncome * (mine.regen - theirs.regen)
    + w.evSnow * (totalValue(state, me) - totalValue(state, op))
    + w.evRoom * (mine.room - theirs.room)
    - w.evWeak * mine.weak + w.evOppWeak * theirs.weak;
}

// Eylemden sonraki konumun puanı (durum kopyası üzerinde denenir; null = turu bitirmek)
export function scoreAfter(state, action) {
  const me = state.turn;
  if (!action) return evaluate(state, me);
  const copy = JSON.parse(JSON.stringify(state));
  applyAction(copy, action);
  return evaluate(copy, me);
}
