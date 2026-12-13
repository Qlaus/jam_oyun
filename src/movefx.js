// Hamle animasyonlarını kurar: eylemden önceki kareyi okur, eylemden sonra efektleri sıraya koyar.
// Oyun durumunu değiştirmez; sadece effects.js listelerine ekler.
import { CONFIG } from './config.js';
import { neighbors } from './rules.js';
import * as fx from './effects.js';
import { reducedMotion } from './themes.js';

const N = CONFIG.boardSize;
const FX = CONFIG.effects;

// Eylemden önce: hedefin eski sahibi ve değeri, topun çıkacağı kaynak kare
export function prepareMoveFx(state, action) {
  const index = action.row * N + action.col;
  let from = null;
  if (action.type === 'roll') from = action.fromRow * N + action.fromCol;
  else if (action.type !== 'start') {
    const n = neighbors(action.row, action.col).find(([r, c]) => state.board[r * N + c].owner === state.turn);
    if (n) from = n[0] * N + n[1];
  }
  const tile = state.board[index];
  return {
    index, from, type: action.type, player: state.turn, cost: action.cost, amount: action.amount,
    owner: tile.owner, value: tile.value, fromValue: from === null ? 0 : state.board[from].value,
  };
}

// Eylemden sonra: atış, çarpma, değer geçişi; çarpma anını (ms) döndürür
export function playMoveFx(m, state, now) {
  const quick = reducedMotion();
  const color = CONFIG.colors.players[m.player].top;
  const value = state.board[m.index].value;
  if (m.type === 'roll') {
    const ms = quick ? 0 : FX.rollMs;
    if (!quick) fx.addShot({ from: m.from, to: m.index, born: now, ms, kind: 'roll', player: m.player });
    fx.addTween(m.from, m.fromValue, state.board[m.from].value, now, ms);
    fx.addTween(m.index, m.value, value, now, ms);
    fx.addCapture([m.index], color, now + ms);
    fx.addFloater(m.index, `+${m.amount}`, CONFIG.colors.snow, now + ms);
    return ms;
  }
  const kind = m.from === null ? 'drop' : 'throw';
  const ms = quick ? 0 : kind === 'drop' ? FX.dropMs : FX.throwMs;
  if (!quick) fx.addShot({ from: m.from, to: m.index, born: now, ms, kind, player: m.player, big: m.type === 'attack' });
  fx.addGhost(m.index, m.owner, now + ms);
  fx.addTween(m.index, m.value, value, now + ms, quick ? 0 : FX.tweenMs); // saldırıda ezilen kar yavaşça çöker
  fx.addCapture([m.index], color, now + ms);
  if (!quick) fx.addRing(m.index, color, now + ms);
  if (m.type === 'attack' && !quick) fx.addShake(now + ms);
  if (m.cost > 0) fx.addFloater(m.index, `−${m.cost}`, CONFIG.colors.snow, now + ms);
  return ms;
}
