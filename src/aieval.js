// Yapay zekâ için bir adım ileri bakış: hamle denenir, ortaya çıkan konum puanlanır. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { applyAction, neighbors, countTiles, income } from './rules.js';

const N = CONFIG.boardSize;

// Rakip bu kareye saldırsa kaç kar öder (kuşatma indirimi dahil); kalkanlıysa saldıramaz
function attackCost(state, index, attacker) {
  const tile = state.board[index];
  if (tile.shield) return Infinity;
  const sides = neighbors(Math.floor(index / N), index % N)
    .filter(([r, c]) => state.board[r * N + c].owner === attacker).length;
  if (sides === 0) return Infinity;
  return Math.max(CONFIG.minCost, tile.value + CONFIG.attackExtra - (sides - 1) * CONFIG.siegeDiscount);
}

// Bir oyuncunun açıkları (ucuza alınabilecek kareleri) ve büyüme imkânı (ucuz boş komşular)
function sideStats(state, player) {
  // Rakibin bir sonraki turdaki bütçesi: gücünün yetmediği kare daha az tehlikeli
  const budget = state.players[1 - player].snow + income(state, 1 - player);
  let weak = 0;
  let room = 0;
  state.board.forEach((tile, i) => {
    if (tile.owner === player) {
      const cost = attackCost(state, i, 1 - player);
      if (cost < Infinity) weak += (cost <= budget ? 1 : CONFIG.ai.evFar) / cost;
    } else if (tile.owner === -1) {
      const near = neighbors(Math.floor(i / N), i % N).some(([r, c]) => state.board[r * N + c].owner === player);
      if (near) room += 1 / (tile.value + CONFIG.claimExtra);
    }
  });
  return { weak, room };
}

// Konum puanı (me açısından): kare farkı, gelir ve kar farkı, büyüme imkânı, açıklar
export function evaluate(state, me) {
  const w = CONFIG.ai;
  if (state.winner) return state.winner.player === me ? 1e6 : -1e6;
  const op = 1 - me;
  const mine = sideStats(state, me);
  const theirs = sideStats(state, op);
  return w.evTile * (countTiles(state, me) - countTiles(state, op))
    + w.evIncome * (income(state, me) - income(state, op))
    + w.evSnow * (state.players[me].snow - state.players[op].snow)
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
