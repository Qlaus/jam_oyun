// Konsoldan hata ayıklama: __debug.print(), __debug.reset(), __debug.giveSnow(10) ...
import { CONFIG } from './config.js';

// game: { getState(), restart(seed), refresh() }
export function installDebug(game) {
  const N = CONFIG.boardSize;
  const tile = (row, col) => game.getState().board[row * N + col];
  window.__debug = {
    get state() { return game.getState(); },
    print() { console.log(JSON.parse(JSON.stringify(game.getState()))); return game.getState(); },
    reset(seed) { game.restart(seed); },
    giveSnow(amount = 10, player = game.getState().turn) {
      game.getState().players[player].snow += amount;
      game.refresh();
    },
    setValue(row, col, value) { tile(row, col).value = value; game.refresh(); },
    setOwner(row, col, owner) { tile(row, col).owner = owner; game.refresh(); },
    setSnowman(row, col, count) { tile(row, col).snowman = count; game.refresh(); },
    setRound(round) { game.getState().round = round; game.refresh(); },
    toggleView() { CONFIG.renderMode = CONFIG.renderMode === 'iso' ? 'flat' : 'iso'; game.refresh(); },
  };
}
