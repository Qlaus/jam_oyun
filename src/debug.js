// Konsoldan hata ayıklama: __debug.print(), __debug.reset(), __debug.giveSnow(10), __debug.setClock(5) ...
import { CONFIG } from './config.js';
import { createGame } from './state.js';

const N = CONFIG.boardSize;

export function installDebug({ getState, setState, startGame, requestRender }) {
  window.__debug = {
    get state() { return getState(); },
    print() { console.log(JSON.parse(JSON.stringify(getState()))); return getState(); },
    reset(seed, mode) {
      const current = getState();
      startGame(mode || (current ? current.mode : 'pvp'));
      if (seed !== undefined) {
        const s = getState();
        const next = createGame(seed, s.mode);
        setState(next);
        requestRender();
      }
    },
    // Kar ver: oyuncunun en karlı karesine eklenir (değer modelinde kar karelerde durur)
    giveSnow(amount = 10, player = getState().turn) {
      const own = getState().board.filter((t) => t.owner === player);
      if (own.length) own.reduce((a, b) => (b.value > a.value ? b : a)).value += amount;
      requestRender();
    },
    setValue(row, col, value) { getState().board[row * N + col].value = value; requestRender(); },
    setOwner(row, col, owner) { getState().board[row * N + col].owner = owner; requestRender(); },
    setClock(seconds, player = getState().turn) { getState().players[player].clockMs = seconds * 1000; requestRender(); },
    toggleView() { CONFIG.renderMode = CONFIG.renderMode === 'iso' ? 'flat' : 'iso'; requestRender(); },
  };
}
