// Oyun kuralları: yasal eylemler, eylem uygulama, tur ve kazanan. DOM'a dokunmaz.
import { CONFIG } from './config.js';

const N = CONFIG.boardSize;

export const tileIndex = (row, col) => row * N + col;

export function neighbors(row, col) {
  return [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]]
    .filter(([r, c]) => r >= 0 && c >= 0 && r < N && c < N);
}

export function countTiles(state, player) {
  return state.board.filter((t) => t.owner === player).length;
}

export function totalValue(state, player) {
  return state.board.reduce((sum, t) => sum + (t.owner === player ? t.value : 0), 0);
}

// Donmuş sınır (ayar açıksa): rakibe komşu kare gelir getirmez
export function isFrozen(state, index) {
  if (!CONFIG.frozenFrontier) return false;
  const owner = state.board[index].owner;
  if (owner === -1) return false;
  return neighbors(Math.floor(index / N), index % N)
    .some(([r, c]) => state.board[tileIndex(r, c)].owner === 1 - owner);
}

// Gelir = taban gelir + sahip olunan (donmamış) karelerin değer toplamı × gelir oranı
export function income(state, player) {
  const total = state.board.reduce((sum, t, i) => (
    sum + (t.owner === player && !isFrozen(state, i) ? t.value : 0)
  ), 0);
  return CONFIG.baseIncome + Math.floor(total * CONFIG.incomeRate);
}

// Bir kare için sıradaki oyuncunun yapabileceği eylem (kar ya da hamle hakkı yetmese bile)
export function actionAt(state, row, col) {
  if (state.winner) return null;
  if (row < 0 || col < 0 || row >= N || col >= N) return null;
  const me = state.turn;
  const tile = state.board[tileIndex(row, col)];
  if (tile.owner === me) return null;
  // Kuşatma: kaç yandan komşu olduğumuz; en az bir komşuluk şart
  const sides = neighbors(row, col).filter(([r, c]) => state.board[tileIndex(r, c)].owner === me).length;
  if (sides === 0) return null;
  const isClaim = tile.owner === -1;
  const base = tile.value + (isClaim ? CONFIG.claimExtra : CONFIG.attackExtra);
  const discount = (sides - 1) * CONFIG.siegeDiscount;
  const cost = Math.max(CONFIG.minCost, base - discount);
  return { type: isClaim ? 'claim' : 'attack', row, col, cost, discount };
}

// Eylem şu an yapılabilir mi: hamle hakkı ve kar yetiyor mu
export function canPerform(state, action) {
  return !!action && state.actionsLeft > 0 && action.cost <= state.players[state.turn].snow;
}

// Sıradaki oyuncunun şu an yapabildiği tüm eylemler
export function getLegalActions(state) {
  const actions = [];
  if (state.actionsLeft <= 0) return actions;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const a = actionAt(state, r, c);
      if (canPerform(state, a)) actions.push(a);
    }
  }
  return actions;
}

// Eylemi uygular; yasal değilse hiçbir şey değiştirmeden false döner
export function applyAction(state, action) {
  const a = actionAt(state, action.row, action.col);
  if (!canPerform(state, a)) return false;
  state.players[state.turn].snow -= a.cost;
  state.actionsLeft -= 1;
  const tile = state.board[tileIndex(a.row, a.col)];
  tile.owner = state.turn;
  // Ezilen kar: kavga edilen karenin değeri düşer, aynı karede sonsuz el değiştirme olmaz
  if (a.type === 'attack') tile.value = Math.max(CONFIG.minValue, tile.value - CONFIG.meltOnAttack);
  state.lastAction = { ...a, player: state.turn };
  state.winner = checkWinner(state);
  return true;
}

// Tur başı: gelir eklenir, hamle hakkı yenilenir. Fethedilen kare ancak sonraki turda gelir getirir.
export function startTurn(state) {
  state.lastIncome = income(state, state.turn);
  state.players[state.turn].snow += state.lastIncome;
  state.actionsLeft = CONFIG.actionsPerTurn;
}

// Sırayı rakibe geçirir; iki oyuncu da oynadıysa tur sayısı artar
export function endTurn(state) {
  if (state.winner) return;
  state.turn = 1 - state.turn;
  if (state.turn === 0) state.round += 1;
  state.lastAction = null;
  state.winner = checkWinner(state);
  if (!state.winner) startTurn(state);
}

// Kazananı bulur: { player: 0|1|-1 (berabere), reason } ya da null
export function checkWinner(state) {
  const counts = [countTiles(state, 0), countTiles(state, 1)];
  for (const p of [0, 1]) {
    if (counts[p] >= CONFIG.winTiles) return { player: p, reason: 'tiles' };
  }
  for (const p of [0, 1]) {
    if (counts[p] === 0) return { player: 1 - p, reason: 'wipeout' };
  }
  if (state.round > CONFIG.roundLimit) {
    if (counts[0] !== counts[1]) return { player: counts[0] > counts[1] ? 0 : 1, reason: 'rounds' };
    const values = [totalValue(state, 0), totalValue(state, 1)];
    if (values[0] !== values[1]) return { player: values[0] > values[1] ? 0 : 1, reason: 'value' };
    return { player: -1, reason: 'draw' };
  }
  return null;
}
