// Tıklamanın anlamı: kar yuvarlamak için önce kendi kareni seçersin, sonra komşu kendi karene tıklarsın.
// Diğer tıklamalar kare alma/saldırıdır. DOM'a dokunmaz.
import { CONFIG } from './config.js';
import { actionAt, canPerform, neighbors, rollAt } from './rules.js';

const same = (a, b) => !!a && !!b && a.row === b.row && a.col === b.col;

// Bu kareden yapılabilecek kar yuvarlamaları (komşu kendi karelere)
export function rollsFrom(state, from) {
  if (!from) return [];
  return neighbors(from.row, from.col)
    .map(([r, c]) => rollAt(state, from.row, from.col, r, c))
    .filter((roll) => canPerform(state, roll));
}

// Tıklanan kare için ne olacağı: { action } yapılacak eylem, { from } yuvarlama kaynağı seçimi
export function resolveClick(state, tile, from) {
  if (from) {
    const roll = rollAt(state, from.row, from.col, tile.row, tile.col);
    if (canPerform(state, roll)) return { action: roll, from: null };
    if (same(tile, from)) return { action: null, from: null, handled: true }; // seçimi kaldır
  }
  const own = state.phase === 'play' && state.board[tile.row * CONFIG.boardSize + tile.col].owner === state.turn;
  if (own && rollsFrom(state, tile).length > 0) return { action: null, from: tile, handled: true };
  return { action: actionAt(state, tile.row, tile.col), from: null };
}

// Fare üzerindeki karenin eylemi: kaynak seçiliyse yuvarlama, değilse kare alma/saldırı
export function hoverActionFor(state, hover, from) {
  if (!hover) return null;
  if (from) return rollAt(state, from.row, from.col, hover.row, hover.col);
  return actionAt(state, hover.row, hover.col);
}
