// Tahta yardımcıları: komşuluk, kale, ikmal hattı, gelir. DOM'a dokunmaz.
import { CONFIG } from './config.js';

export const N = CONFIG.boardSize;
export const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export const tileIndex = (row, col) => row * N + col;
export const inBounds = (row, col) => row >= 0 && col >= 0 && row < N && col < N;

export function neighbors(row, col) {
  return DIRS.map(([dr, dc]) => [row + dr, col + dc]).filter(([r, c]) => inBounds(r, c));
}

// Her oyuncunun kalesi kendi başlangıç köşesidir
export function homeIndex(player) {
  return player === 0 ? 0 : N * N - 1;
}

export function homeOwnerOf(index) {
  if (index === homeIndex(0)) return 0;
  if (index === homeIndex(1)) return 1;
  return -1;
}

export function countTiles(state, player) {
  return state.board.filter((t) => t.owner === player).length;
}

export function totalValue(state, player) {
  return state.board.reduce((sum, t) => sum + (t.owner === player ? t.value : 0), 0);
}

// Kaleye kendi kareleri üzerinden bağlı karelerin indeksleri (ikmal hattı)
export function suppliedSet(state, player) {
  const set = new Set();
  if (!CONFIG.supplyRequired) {
    state.board.forEach((t, i) => { if (t.owner === player) set.add(i); });
    return set;
  }
  const home = homeIndex(player);
  if (state.board[home].owner !== player) return set;
  const queue = [home];
  set.add(home);
  while (queue.length) {
    const i = queue.shift();
    for (const [r, c] of neighbors(Math.floor(i / N), i % N)) {
      const j = tileIndex(r, c);
      if (!set.has(j) && state.board[j].owner === player) { set.add(j); queue.push(j); }
    }
  }
  return set;
}

// Gelir = kaleye bağlı karelerin değer toplamı
export function income(state, player) {
  let sum = 0;
  for (const i of suppliedSet(state, player)) sum += state.board[i].value;
  return sum;
}

// Faiz = harcanmayan karın bir kısmı, üst sınırlı
export function interestFor(snow) {
  return Math.min(CONFIG.interestCap, Math.floor(snow * CONFIG.interestRate));
}

// Bir rakip kareye doğrudan saldırının maliyeti (kardan adam ve kale dahil)
export function attackCost(state, index) {
  const tile = state.board[index];
  const home = homeOwnerOf(index) === tile.owner ? CONFIG.homeDefense : 0;
  return tile.value + CONFIG.attackExtra + tile.snowman * CONFIG.snowmanDefense + home;
}

// Rakip karelerine komşu olan kareler (sınır)
export function isFrontier(state, index, player) {
  const opp = 1 - player;
  return neighbors(Math.floor(index / N), index % N)
    .some(([r, c]) => state.board[tileIndex(r, c)].owner === opp);
}
