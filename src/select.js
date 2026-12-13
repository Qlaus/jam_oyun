// Tıklamanın anlamı (değer modeli): önce kendi kareni seçersin, sonra komşu kareye tıklarsın;
// boş ya da rakip kareyse kare alırsın, kendi karense kar yuvarlarsın. Kaynak seçmeden hedefe
// tıklarsan en güçlü komşu karen kullanılır. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { actionAt, canPerform, neighbors, moveAt } from './rules.js';

const N = CONFIG.boardSize;
const same = (a, b) => !!a && !!b && a.row === b.row && a.col === b.col;

// Seçili kaynaktan yapılabilecek hamleler
export function movesFrom(state, from) {
  if (!from) return [];
  return neighbors(from.row, from.col)
    .map(([r, c]) => moveAt(state, from.row, from.col, r, c))
    .filter((a) => canPerform(state, a));
}

// Kaynak seçilmemişken her hedef için yapılabilen en iyi eylem (kurulumda başlangıç kareleri)
export function bestActions(state) {
  const list = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (state.board[r * N + c].owner === state.turn) continue;
      const a = actionAt(state, r, c);
      if (canPerform(state, a)) list.push(a);
    }
  }
  return list;
}

// Tıklanan kare için ne olacağı: { action } yapılacak eylem, { from } kaynak seçimi
export function resolveClick(state, tile, from) {
  if (from) {
    const move = moveAt(state, from.row, from.col, tile.row, tile.col);
    if (canPerform(state, move)) return { action: move, from: null };
    if (same(tile, from)) return { action: null, from: null, handled: true }; // seçimi kaldır
  }
  const own = state.phase === 'play' && state.board[tile.row * N + tile.col].owner === state.turn;
  if (own) return movesFrom(state, tile).length > 0 ? { action: null, from: tile, handled: true } : { action: null, from: null };
  return { action: actionAt(state, tile.row, tile.col), from: null };
}

// Fare üzerindeki karenin eylemi: kaynak seçiliyse ondan, değilse en güçlü komşudan
export function hoverActionFor(state, hover, from) {
  if (!hover) return null;
  if (from) return moveAt(state, from.row, from.col, hover.row, hover.col);
  return actionAt(state, hover.row, hover.col);
}
