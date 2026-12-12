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

// Gelir = sahip olunan karelerin değer toplamı
export const income = totalValue;

// Bir kare için sıradaki oyuncunun yapabileceği eylem (maliyet karşılanabilir olmasa bile)
export function actionAt(state, row, col) {
  if (state.winner) return null;
  if (row < 0 || col < 0 || row >= N || col >= N) return null;
  const me = state.turn;
  const tile = state.board[tileIndex(row, col)];
  if (tile.owner === me) return null;
  const adjacent = neighbors(row, col).some(([r, c]) => state.board[tileIndex(r, c)].owner === me);
  if (!adjacent) return null;
  const isClaim = tile.owner === -1;
  const cost = tile.value + (isClaim ? CONFIG.claimExtra : CONFIG.attackExtra);
  return { type: isClaim ? 'claim' : 'attack', row, col, cost };
}

// Sıradaki oyuncunun karşılayabildiği tüm eylemler
export function getLegalActions(state) {
  const actions = [];
  const snow = state.players[state.turn].snow;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const a = actionAt(state, r, c);
      if (a && a.cost <= snow) actions.push(a);
    }
  }
  return actions;
}

// Eylemi uygular; yasal değilse hiçbir şey değiştirmeden false döner
export function applyAction(state, action) {
  const a = actionAt(state, action.row, action.col);
  const player = state.players[state.turn];
  if (!a || a.cost > player.snow) return false;
  player.snow -= a.cost;
  state.board[tileIndex(a.row, a.col)].owner = state.turn;
  state.lastAction = { ...a, player: state.turn };
  state.winner = checkWinner(state);
  return true;
}

// Tur başı geliri: fethedilen kareler ancak sahibinin bir sonraki turunda gelir getirir
export function startTurn(state) {
  state.lastIncome = income(state, state.turn);
  state.players[state.turn].snow += state.lastIncome;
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
