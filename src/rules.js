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

// Kurulum: ikinci başlangıç karesi ilkine değemez (çapraz dahil), aynı satır ya da sütunda olamaz
export function canPickStart(state, row, col) {
  const first = state.board.findIndex((t) => t.owner !== -1);
  if (first < 0) return true;
  const r = Math.floor(first / N);
  const c = first % N;
  return r !== row && c !== col && (Math.abs(r - row) > 1 || Math.abs(c - col) > 1);
}

// Bir kare için sıradaki oyuncunun yapabileceği eylem (kar ya da hamle hakkı yetmese bile)
export function actionAt(state, row, col) {
  if (state.winner) return null;
  if (row < 0 || col < 0 || row >= N || col >= N) return null;
  return actionFor(state, state.turn, row, col);
}

// Buz tutar: saldırıyla iceAfter kez el değiştiren kare buzlanır, artık saldırılamaz
export function isIced(tile) {
  return CONFIG.iceAfter > 0 && tile.flips >= CONFIG.iceAfter;
}

// Belirli bir oyuncu için eylem (sıra kimde olursa olsun); kilitlenme kontrolü de bunu kullanır
function actionFor(state, me, row, col) {
  const tile = state.board[tileIndex(row, col)];
  if (state.phase === 'setup') {
    if (tile.owner !== -1 || !canPickStart(state, row, col)) return null;
    return { type: 'start', row, col, cost: 0, discount: 0 };
  }
  if (tile.owner === me) return null;
  // Kuşatma: kaç yandan komşu olduğumuz; en az bir komşuluk şart
  const sides = neighbors(row, col).filter(([r, c]) => state.board[tileIndex(r, c)].owner === me).length;
  if (sides === 0) return null;
  const isClaim = tile.owner === -1;
  if (!isClaim && isIced(tile)) return null;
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
  tile.held = 0;
  // Ezilen kar: kavga edilen karenin değeri düşer, aynı karede sonsuz el değiştirme olmaz
  if (a.type === 'start') { state.lastAction = { ...a, player: state.turn }; return true; }
  if (a.type === 'attack') tile.flips += 1;
  if (a.type === 'attack') tile.value = Math.max(CONFIG.minValue, tile.value - CONFIG.meltOnAttack);
  state.lastAction = { ...a, player: state.turn };
  state.winner = checkWinner(state);
  return true;
}

// Kar yeniden birikir: sıradaki oyuncunun kareleri bir tur daha tutuldu; regrowAfter turu
// dolan ezik kare her tur +1 değer kazanır (asıl değerini geçmez). Artan karelerin indekslerini döner.
export function regrow(state) {
  const grown = [];
  state.board.forEach((tile, i) => {
    if (tile.owner !== state.turn) return;
    tile.held += 1;
    if (tile.held >= CONFIG.regrowAfter && tile.value < tile.base) { tile.value += 1; grown.push(i); }
  });
  state.lastGrown = grown;
  return grown;
}

// Tur başı: gelir eklenir, hamle hakkı yenilenir. Fethedilen kare ancak sonraki turda gelir getirir.
export function startTurn(state) {
  regrow(state);
  state.lastIncome = income(state, state.turn);
  state.players[state.turn].snow += state.lastIncome;
  state.actionsLeft = CONFIG.actionsPerTurn;
}

// Satranç saati: sıradaki oyuncunun süresinden düşer; süre biterse rakip kazanır
export function spendTime(state, ms) {
  if (state.winner) return;
  const p = state.players[state.turn];
  p.clockMs = Math.max(0, p.clockMs - ms);
  if (p.clockMs === 0) state.winner = { player: 1 - state.turn, reason: 'time' };
}

// Sırayı rakibe geçirir; oynayan oyuncunun saatine ek süre eklenir
export function endTurn(state) {
  if (state.winner) return;
  if (state.phase === 'setup') { endSetupTurn(state); return; }
  state.players[state.turn].clockMs += CONFIG.clock.incrementSeconds * 1000;
  state.turn = 1 - state.turn;
  if (state.turn === 0) state.round += 1;
  state.lastAction = null;
  state.winner = checkWinner(state);
  if (!state.winner) startTurn(state);
}

// Kurulum sırası: ilk seçimden sonra sıra rakibe geçer; iki kare seçilince oyun başlar
function endSetupTurn(state) {
  state.lastAction = null;
  if (countTiles(state, 0) + countTiles(state, 1) < 2) {
    state.turn = 1 - state.turn;
    state.actionsLeft = 1;
    return;
  }
  state.phase = 'play';
  // Şu an sıra ikinci seçende; ayara göre ilk hamleyi o ya da ilk seçen yapar
  if (!CONFIG.secondPickerMovesFirst) state.turn = 1 - state.turn;
  startTurn(state);
}

// Kazananı bulur (süre bitimi spendTime'da): { player: 0|1|-1 (berabere), reason } ya da null
export function checkWinner(state) {
  const counts = [countTiles(state, 0), countTiles(state, 1)];
  for (const p of [0, 1]) {
    if (counts[p] >= CONFIG.winTiles) return { player: p, reason: 'tiles' };
  }
  for (const p of [0, 1]) {
    if (counts[p] === 0) return { player: 1 - p, reason: 'wipeout' };
  }
  // Kilitlenme: iki tarafın da alabileceği ya da saldırabileceği kare kalmadı (kar yetmese bile)
  if (state.phase === 'play' && !hasTargets(state, 0) && !hasTargets(state, 1)) {
    if (counts[0] !== counts[1]) return { player: counts[0] > counts[1] ? 0 : 1, reason: 'locked' };
    const values = [totalValue(state, 0), totalValue(state, 1)];
    if (values[0] !== values[1]) return { player: values[0] > values[1] ? 0 : 1, reason: 'lockedValue' };
    return { player: -1, reason: 'draw' };
  }
  return null;
}

export function hasTargets(state, player) {
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) if (actionFor(state, player, r, c)) return true;
  }
  return false;
}
