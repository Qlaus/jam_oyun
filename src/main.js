// Her şeyi bağlar: durum, çizim, girdi, yapay zekâ ve tur akışı.
import { CONFIG } from './config.js';
import { createGame, randomSeed } from './state.js';
import { actionAt, applyAction, endTurn } from './rules.js';
import { chooseAction } from './ai.js';
import { draw } from './render.js';
import { setupInput } from './input.js';
import * as ui from './ui.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let state = null;
let hover = null;      // { row, col } ya da null
let aiRunning = false;
let gameId = 0;        // yeniden başlatınca eski yapay zekâ zamanlayıcılarını geçersiz kılar
const view = { width: 0, height: 0, hover: null, showLegal: true };

const isAiTurn = () => state && state.mode === 'ai' && state.turn === 1;

function render() {
  if (!state) return;
  view.hover = hover;
  view.showLegal = !isAiTurn();
  draw(ctx, state, view);
  ui.updateBar(state, { aiThinking: isAiTurn() && !state.winner });
  ui.updateInfo(state, hover && !isAiTurn() ? actionAt(state, hover.row, hover.col) : null);
  ui.setEndTurnEnabled(!isAiTurn() && !state.winner);
}

// Canvas'ı kapsayıcıya ve devicePixelRatio'ya göre boyutlandırır (bulanıklığı önler)
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  view.width = rect.width;
  view.height = rect.height;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  render();
}

function checkGameOver() {
  if (!state.winner) return false;
  render();
  ui.showWinner(state, () => startGame(state.mode), openMenu);
  return true;
}

function startGame(mode, seed = randomSeed()) {
  gameId += 1;
  aiRunning = false;
  hover = null;
  state = createGame(seed, mode);
  ui.hideOverlays();
  render();
}

function openMenu() {
  gameId += 1;
  aiRunning = false;
  ui.showMenu((mode) => startGame(mode));
}

function finishTurn() {
  endTurn(state);
  hover = null;
  if (checkGameOver()) return;
  render();
  if (isAiTurn()) runAi();
}

// Yapay zekâ eylemlerini aralıklı uygular; eylem kalmayınca turu bitirir
function runAi() {
  if (aiRunning) return;
  aiRunning = true;
  const myGame = gameId;
  const step = () => {
    if (myGame !== gameId) return;
    const action = chooseAction(state);
    if (action && applyAction(state, action)) {
      render();
      if (checkGameOver()) { aiRunning = false; return; }
      setTimeout(step, CONFIG.aiDelayMs);
    } else {
      aiRunning = false;
      finishTurn();
    }
  };
  setTimeout(step, CONFIG.aiDelayMs);
}

setupInput(canvas, () => ({ state, view }), {
  onHover(tile) {
    const same = (tile && hover && tile.row === hover.row && tile.col === hover.col) || (!tile && !hover);
    if (same) return;
    hover = tile;
    render();
  },
  onSelect(tile) {
    if (!state || state.winner || isAiTurn()) return;
    const action = actionAt(state, tile.row, tile.col);
    if (action && applyAction(state, action)) {
      if (checkGameOver()) return;
      render();
    }
  },
});

ui.onEndTurn(() => {
  if (!state || state.winner || isAiTurn()) return;
  finishTurn();
});

window.addEventListener('resize', resize);

// Konsoldan hata ayıklama: __debug.print(), __debug.reset(), __debug.giveSnow(10) ...
window.__debug = {
  get state() { return state; },
  print() { console.log(JSON.parse(JSON.stringify(state))); return state; },
  reset(seed, mode = state ? state.mode : 'pvp') { startGame(mode, seed ?? randomSeed()); },
  giveSnow(amount = 10, player = state.turn) { state.players[player].snow += amount; render(); },
  setValue(row, col, value) { state.board[row * CONFIG.boardSize + col].value = value; render(); },
  setOwner(row, col, owner) { state.board[row * CONFIG.boardSize + col].owner = owner; render(); },
  setRound(round) { state.round = round; render(); },
  toggleView() { CONFIG.renderMode = CONFIG.renderMode === 'iso' ? 'flat' : 'iso'; render(); },
};

// Arka planda bir tahta görünsün diye menünün arkasına örnek oyun kur
state = createGame(randomSeed(), 'pvp');
resize();
openMenu();
