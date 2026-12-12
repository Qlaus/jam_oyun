// Her şeyi bağlar: durum, çizim, girdi, yapay zekâ, efektler, ses ve tur akışı.
import { CONFIG } from './config.js';
import { createGame, randomSeed } from './state.js';
import { actionAt, applyAction, endTurn, getLegalActions } from './rules.js';
import { chooseAction } from './ai.js';
import { draw } from './render.js';
import { setupInput } from './input.js';
import { sounds, toggleMute } from './audio.js';
import { addCapture, addFloater, pruneEffects, clearEffects } from './effects.js';
import { startTutorial, stopTutorial, notifyTutorial, isTutorialDone } from './tutorial.js';
import * as ui from './ui.js';

const N = CONFIG.boardSize;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let state = null;
let hover = null;        // { row, col } ya da null
let touchPick = null;    // dokunmatikte ilk dokunuşla seçilen kare (ikinci dokunuş onaylar)
let aiRunning = false;
let gameId = 0;          // yeniden başlatınca eski yapay zekâ zamanlayıcılarını geçersiz kılar
let frameQueued = false;
const view = { width: 0, height: 0, hover: null, showLegal: true, now: 0 };

const isAiTurn = () => !!state && state.mode === 'ai' && state.turn === 1;
const now = () => performance.now();

// Beklenmeyen hata: oyunu durdurmadan ekranın altında kısa bir mesaj göster
function showError(err) {
  console.error(err);
  const box = document.getElementById('error');
  box.textContent = `Hata: ${err && err.message ? err.message : err}`;
  box.hidden = false;
}
window.addEventListener('error', (e) => showError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showError(e.reason));

// Çizim sadece durum, fare ya da efekt değişince yapılır
function requestRender() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    renderNow();
    if (pruneEffects(now())) requestRender();
  });
}

function renderNow() {
  if (!state) return;
  try {
    const humanTurn = !isAiTurn() && !state.winner;
    view.now = now();
    view.hover = hover;
    view.showLegal = humanTurn;
    draw(ctx, state, view);
    ui.updateBar(state, { aiThinking: isAiTurn() && !state.winner });
    const hoverAction = hover && humanTurn ? actionAt(state, hover.row, hover.col) : null;
    ui.updateInfo(state, hoverAction, { confirmHint: !!touchPick });
    ui.setEndTurnState(humanTurn, humanTurn && getLegalActions(state).length === 0);
  } catch (err) {
    showError(err);
  }
}

// Canvas'ı kapsayıcıya ve devicePixelRatio'ya göre boyutlandırır (bulanıklığı önler)
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  view.width = rect.width;
  view.height = rect.height;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderNow();
}

function checkGameOver() {
  if (!state.winner) return false;
  stopTutorial();
  if (state.mode === 'ai' && state.winner.player === 1) sounds.lose(); else sounds.win();
  requestRender();
  setTimeout(() => ui.showWinner(state, () => startGame(state.mode), openMenu), 700);
  return true;
}

// Tur başında geliri, sıradaki oyuncunun başlangıç köşesinin üstünde uçan yazıyla göster
function announceTurn() {
  const corner = state.turn === 0 ? 0 : N * N - 1;
  const anchor = state.board[corner].owner === state.turn
    ? corner : state.board.findIndex((t) => t.owner === state.turn);
  if (anchor >= 0 && state.lastIncome > 0) {
    addFloater(anchor, `+${state.lastIncome} kar`, CONFIG.colors.players[state.turn].top, now());
  }
  sounds.turn();
  requestRender();
}

function startGame(mode) {
  gameId += 1;
  aiRunning = false;
  hover = null;
  touchPick = null;
  clearEffects();
  state = createGame(randomSeed(), mode);
  ui.hideOverlays();
  if (!isTutorialDone()) startTutorial(); else stopTutorial();
  announceTurn();
}

function openMenu() {
  gameId += 1;
  aiRunning = false;
  stopTutorial();
  ui.showMenu((mode) => startGame(mode));
}

// Eylemi uygular, efekt ve sesi tetikler; uygulanamazsa false
function perform(action, byHuman) {
  const player = state.turn;
  if (!applyAction(state, action)) return false;
  const index = action.row * N + action.col;
  addCapture([index], CONFIG.colors.players[player].top, now());
  addFloater(index, `−${action.cost}`, '#EAF4FB', now());
  if (action.type === 'attack') sounds.attack(); else sounds.claim();
  if (byHuman) notifyTutorial('capture');
  if (!checkGameOver()) requestRender();
  return true;
}

function finishTurn() {
  endTurn(state);
  hover = null;
  touchPick = null;
  if (checkGameOver()) return;
  announceTurn();
  if (isAiTurn()) runAi();
  else notifyTutorial('myTurn');
}

// Yapay zekâ eylemlerini aralıklı uygular; eylem kalmayınca turu bitirir
function runAi() {
  if (aiRunning) return;
  aiRunning = true;
  const myGame = gameId;
  const step = () => {
    if (myGame !== gameId || state.winner) { aiRunning = false; return; }
    const action = chooseAction(state);
    if (action && perform(action, false)) {
      if (state.winner) aiRunning = false;
      else setTimeout(step, CONFIG.aiDelayMs);
    } else {
      aiRunning = false;
      finishTurn();
    }
  };
  setTimeout(step, CONFIG.aiDelayMs);
}

const sameTile = (a, b) => (!a && !b) || (!!a && !!b && a.row === b.row && a.col === b.col);

setupInput(canvas, () => ({ state, view }), {
  onHover(tile) {
    if (sameTile(tile, hover)) return;
    hover = tile;
    requestRender();
  },
  onSelect(tile, isTouch) {
    if (!state || state.winner || isAiTurn()) return;
    const action = actionAt(state, tile.row, tile.col);
    // Dokunmatikte ilk dokunuş kareyi seçip fiyatı gösterir, ikinci dokunuş onaylar
    if (isTouch && action && !sameTile(tile, touchPick)) {
      touchPick = tile;
      hover = tile;
      requestRender();
      return;
    }
    touchPick = null;
    if (!action || !perform(action, true)) {
      hover = tile;
      sounds.deny();
      ui.flashInfo();
      requestRender();
    }
  },
});

ui.bindControls({
  onEndTurn() {
    if (!state || state.winner || isAiTurn()) return;
    notifyTutorial('endTurn');
    finishTurn();
  },
  onMute() { toggleMute(); ui.updateMuteButton(); },
});

window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);

// Konsoldan hata ayıklama: __debug.print(), __debug.reset(), __debug.giveSnow(10) ...
window.__debug = {
  get state() { return state; },
  print() { console.log(JSON.parse(JSON.stringify(state))); return state; },
  reset(seed, mode) {
    startGame(mode || (state ? state.mode : 'pvp'));
    if (seed !== undefined) { state = createGame(seed, state.mode); requestRender(); }
  },
  giveSnow(amount = 10, player = state.turn) { state.players[player].snow += amount; requestRender(); },
  setValue(row, col, value) { state.board[row * N + col].value = value; requestRender(); },
  setOwner(row, col, owner) { state.board[row * N + col].owner = owner; requestRender(); },
  setRound(round) { state.round = round; requestRender(); },
  toggleView() { CONFIG.renderMode = CONFIG.renderMode === 'iso' ? 'flat' : 'iso'; requestRender(); },
};

// Menü önce bağlanır; arka planda bir tahta görünsün diye örnek oyun kurulur
openMenu();
state = createGame(randomSeed(), 'pvp');
resize();
