// Oyun kuralları: yasal eylemler, eylem uygulama, tur ve kazanan. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import {
  N, DIRS, tileIndex, inBounds, neighbors, countTiles, totalValue, income, interestFor, attackCost,
} from './board.js';

export { tileIndex, neighbors, countTiles, totalValue, income };

// Hedef kareye düz çizgide yuvarlanan en ucuz kartopu (komşu olmayan kareler için)
function bestRoll(state, row, col) {
  const me = state.turn;
  const target = state.board[tileIndex(row, col)];
  let best = null;
  for (const [dr, dc] of DIRS) {
    // Kartopu (dr, dc) yönünde ilerleyip hedefte durur; geriye doğru fırlatma karesini ara
    const path = [];
    let sum = 0;
    let r = row - dr;
    let c = col - dc;
    let from = -1;
    while (inBounds(r, c)) {
      const t = state.board[tileIndex(r, c)];
      if (t.owner === me) { from = tileIndex(r, c); break; }
      if (t.owner !== -1) break;
      path.unshift(tileIndex(r, c));
      sum += t.value;
      r -= dr;
      c -= dc;
    }
    if (from === -1 || path.length === 0) continue;
    const hit = target.owner === -1
      ? target.value
      : Math.max(1, attackCost(state, tileIndex(row, col)) - CONFIG.rollImpact * path.length);
    const cost = CONFIG.rollLaunch + sum + hit;
    if (!best || cost < best.cost) {
      best = { type: 'roll', row, col, cost, from, path: [...path, tileIndex(row, col)] };
    }
  }
  return best;
}

// Bir kare için sıradaki oyuncunun yapabileceği eylem (maliyet karşılanabilir olmasa bile)
export function actionAt(state, row, col) {
  if (state.winner || !inBounds(row, col)) return null;
  const me = state.turn;
  const index = tileIndex(row, col);
  const tile = state.board[index];
  if (tile.owner === me) {
    if (tile.snowman >= CONFIG.snowmanMax) return null;
    return { type: 'build', row, col, cost: CONFIG.snowmanCost };
  }
  const adjacent = neighbors(row, col).some(([r, c]) => state.board[tileIndex(r, c)].owner === me);
  if (adjacent) {
    if (tile.owner === -1) return { type: 'claim', row, col, cost: tile.value + CONFIG.claimExtra };
    return { type: 'attack', row, col, cost: attackCost(state, index) };
  }
  return bestRoll(state, row, col);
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

// Bir eylemin ele geçirdiği karelerin indeksleri
export function capturedTiles(action) {
  if (action.type === 'roll') return action.path;
  if (action.type === 'build') return [];
  return [tileIndex(action.row, action.col)];
}

// Eylemi uygular; yasal değilse hiçbir şey değiştirmeden null, yasalsa uygulanan eylemi döner
export function applyAction(state, action) {
  const a = actionAt(state, action.row, action.col);
  const player = state.players[state.turn];
  if (!a || a.type !== action.type || a.cost > player.snow) return null;
  player.snow -= a.cost;
  if (a.type === 'build') {
    state.board[tileIndex(a.row, a.col)].snowman += 1;
  } else {
    for (const i of capturedTiles(a)) {
      state.board[i].owner = state.turn;
      state.board[i].snowman = 0;
    }
  }
  state.lastAction = { ...a, player: state.turn };
  state.winner = checkWinner(state);
  return state.lastAction;
}

// Tur başı: önce harcanmayan kara faiz, sonra kaleye bağlı karelerden gelir
export function startTurn(state) {
  const player = state.players[state.turn];
  state.lastInterest = interestFor(player.snow);
  state.lastIncome = income(state, state.turn);
  player.snow += state.lastInterest + state.lastIncome;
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
