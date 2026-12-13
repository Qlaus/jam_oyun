// Hamle animasyonlarını kurar: eylemden önceki kareyi okur, eylemden sonra efektleri sıraya koyar.
// Oyun durumunu değiştirmez; sadece effects.js listelerine ekler.
import { CONFIG } from './config.js';
import * as fx from './effects.js';
import { reducedMotion } from './themes.js';

const N = CONFIG.boardSize;
const FX = CONFIG.effects;

// Eylemden önce: hedefin eski sahibi ve değeri, topun çıkacağı kaynak kare
export function prepareMoveFx(state, action) {
  const index = action.row * N + action.col;
  const from = action.type === 'start' ? null : action.fromRow * N + action.fromCol;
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
  if (m.from !== null) fx.addTween(m.from, m.fromValue, state.board[m.from].value, now, quick ? 0 : FX.throwMs); // kaynağın karı atışla gider
  fx.addTween(m.index, m.value, value, now + ms, quick ? 0 : FX.tweenMs); // saldırıda ezilen kar yavaşça çöker
  fx.addCapture([m.index], color, now + ms);
  if (!quick) fx.addRing(m.index, color, now + ms);
  if (m.type === 'attack' && !quick) fx.addShake(now + ms);
  if (m.cost > 0) fx.addFloater(m.from === null ? m.index : m.from, `−${m.cost}`, CONFIG.colors.snow, now); // bedel kaynaktan düşer
  return ms;
}
