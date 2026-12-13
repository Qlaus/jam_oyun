// Oyun kuralları (değer modeli): kar parası yok, kareler kendi karını kullanır. DOM'a dokunmaz.
// Kare alma: kendi karenden komşu kareye geçersin; hedefin değeri kadar kar ödenir, kaynakta 1 kalır,
// kalan kar yeni kareye geçer. Kareler her tur asıl değerlerine kadar 1'er dolar.
import { CONFIG } from './config.js';

const N = CONFIG.boardSize;

export const tileIndex = (row, col) => row * N + col;
const inside = (row, col) => row >= 0 && col >= 0 && row < N && col < N;
const adjacent = (r1, c1, r2, c2) => Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;

export function neighbors(row, col) {
  return [[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]].filter(([r, c]) => inside(r, c));
}

export function countTiles(state, player) {
  return state.board.filter((t) => t.owner === player).length;
}

export function totalValue(state, player) {
  return state.board.reduce((sum, t) => sum + (t.owner === player ? t.value : 0), 0);
}

// Kurulum: ikinci başlangıç karesi ilkine değemez (çapraz dahil), aynı satır ya da sütunda olamaz
export function canPickStart(state, row, col) {
  const first = state.board.findIndex((t) => t.owner !== -1);
  if (first < 0) return true;
  const r = Math.floor(first / N);
  const c = first % N;
  return r !== row && c !== col && (Math.abs(r - row) > 1 || Math.abs(c - col) > 1);
}

// Kare alma ya da saldırı: from kendi karen, hedef komşu boş ya da rakip kare.
// Kar yetmese de eylemi döndürür (amount < 1); yapılabilirliği canPerform söyler.
export function captureAt(state, fromRow, fromCol, row, col) {
  if (state.winner || state.phase !== 'play') return null;
  if (!inside(row, col) || !inside(fromRow, fromCol) || !adjacent(fromRow, fromCol, row, col)) return null;
  const me = state.turn;
  const from = state.board[tileIndex(fromRow, fromCol)];
  const tile = state.board[tileIndex(row, col)];
  if (from.owner !== me || tile.owner === me) return null;
  const isClaim = tile.owner === -1;
  if (!isClaim && tile.shield) return null; // taze kar kalkanı
  // Kuşatma: hedefe birden çok yandan komşuysan her ek komşu bedeli düşürür
  const sides = neighbors(row, col).filter(([r, c]) => state.board[tileIndex(r, c)].owner === me).length;
  const discount = (sides - 1) * CONFIG.siegeDiscount;
  const cost = Math.max(CONFIG.minCost, tile.value - discount);
  const amount = from.value - CONFIG.minValue - cost; // yeni kareye geçen kar
  return { type: isClaim ? 'claim' : 'attack', fromRow, fromCol, row, col, cost, discount, amount };
}

// Kar yuvarla: kendi karenden komşu kendi karene karı taşır (kaynakta 1 kalır, hedef en fazla rollCap).
// Asıl değer taşınmaz: boşalan kare her tur yeniden dolar (oyunun tek büyüme kaynağı).
export function rollAt(state, fromRow, fromCol, row, col) {
  if (!CONFIG.rollEnabled || state.winner || state.phase !== 'play') return null;
  if (!inside(row, col) || !inside(fromRow, fromCol) || !adjacent(fromRow, fromCol, row, col)) return null;
  const from = state.board[tileIndex(fromRow, fromCol)];
  const to = state.board[tileIndex(row, col)];
  if (from.owner !== state.turn || to.owner !== state.turn) return null;
  const amount = Math.min(from.value - CONFIG.minValue, CONFIG.rollCap - to.value);
  return { type: 'roll', fromRow, fromCol, row, col, amount, cost: 0, discount: 0 };
}

// Bir kaynaktan hedefe yapılacak eylem: kendi kareye yuvarlama, diğerine kare alma
export function moveAt(state, fromRow, fromCol, row, col) {
  if (!inside(row, col)) return null;
  const own = state.board[tileIndex(row, col)].owner === state.turn;
  return own ? rollAt(state, fromRow, fromCol, row, col) : captureAt(state, fromRow, fromCol, row, col);
}

// Bir kare için kaynak seçilmeden yapılacak eylem: kurulumda başlangıç, oyunda en güçlü komşudan kare alma
export function actionAt(state, row, col) {
  if (state.winner || !inside(row, col)) return null;
  const tile = state.board[tileIndex(row, col)];
  if (state.phase === 'setup') {
    if (tile.owner !== -1 || !canPickStart(state, row, col)) return null;
    return { type: 'start', row, col, cost: 0, discount: 0, amount: 0 };
  }
  let best = null;
  for (const [r, c] of neighbors(row, col)) {
    const a = captureAt(state, r, c, row, col);
    if (a && (!best || a.amount > best.amount)) best = a;
  }
  return best;
}

// Eylem şu an yapılabilir mi: hamle hakkı var ve taşınan kar en az 1
export function canPerform(state, action) {
  if (!action || state.actionsLeft <= 0) return false;
  return action.type === 'start' || action.amount >= CONFIG.minValue;
}

// Sıradaki oyuncunun şu an yapabildiği tüm eylemler
export function getLegalActions(state) {
  const actions = [];
  if (state.actionsLeft <= 0 || state.winner) return actions;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (state.phase === 'setup') {
        const a = actionAt(state, r, c);
        if (canPerform(state, a)) actions.push(a);
        continue;
      }
      if (state.board[tileIndex(r, c)].owner !== state.turn) continue;
      for (const [r2, c2] of neighbors(r, c)) {
        const a = moveAt(state, r, c, r2, c2);
        if (canPerform(state, a)) actions.push(a);
      }
    }
  }
  return actions;
}

// Eylemi uygular; yasal değilse hiçbir şey değiştirmeden false döner
export function applyAction(state, action) {
  const a = action.type === 'start'
    ? actionAt(state, action.row, action.col)
    : moveAt(state, action.fromRow, action.fromCol, action.row, action.col);
  if (!a || a.type !== action.type || !canPerform(state, a)) return false;
  const tile = state.board[tileIndex(a.row, a.col)];
  state.actionsLeft -= 1;
  state.lastAction = { ...a, player: state.turn };
  if (a.type === 'start') {
    tile.owner = state.turn;
    tile.value = Math.max(tile.value, CONFIG.startValue);
    return true;
  }
  const from = state.board[tileIndex(a.fromRow, a.fromCol)];
  from.value -= a.type === 'roll' ? a.amount : a.amount + a.cost;
  if (a.type === 'roll') {
    tile.value += a.amount;
    return true;
  }
  tile.owner = state.turn;
  tile.value = a.amount;
  tile.held = 0;
  tile.shield = a.type === 'attack' && CONFIG.freshShield;
  state.winner = checkWinner(state);
  return true;
}

// Kar yeniden birikir: sıradaki oyuncunun asıl değerinin altındaki kareleri her tur +1 dolar
// (yeni alınan kare regrowAfter tur bekler). Artan karelerin indekslerini döner.
export function regrow(state) {
  const grown = [];
  state.board.forEach((tile, i) => {
    if (tile.owner !== state.turn) return;
    tile.held += 1;
    tile.shield = false; // kalkan sahibinin sırası gelince kalkar
    if (tile.held >= CONFIG.regrowAfter && tile.value < tile.base) { tile.value += 1; grown.push(i); }
  });
  state.lastGrown = grown;
  return grown;
}

// Tur başı: kareler dolar, hamle hakkı yenilenir
export function startTurn(state) {
  state.lastIncome = regrow(state).length;
  // İkinci oynayanın ilk turu (oyundaki 2. tur): fazladan hamle
  state.actionsLeft = CONFIG.actionsPerTurn + (state.turnsPlayed === 1 ? CONFIG.secondMoverExtra : 0);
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
  state.turnsPlayed += 1;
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
  state.turnsPlayed = 0;
  // İkinci oynayanın başlangıç karesi biraz daha karlı (fazladan hamlesini kullanabilsin)
  const second = state.board.find((t) => t.owner === 1 - state.turn);
  second.value += CONFIG.secondMoverValue;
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
  return null;
}
