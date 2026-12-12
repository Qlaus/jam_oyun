// Her şeyi bağlar: durum, çizim, girdi, yapay zekâ, efektler, ses ve tur akışı.
import { CONFIG } from './config.js';
import { createGame, randomSeed } from './state.js';
import { actionAt, applyAction, endTurn, capturedTiles } from './rules.js';
import { homeIndex } from './board.js';
import { chooseAction } from './ai.js';
import { draw } from './render.js';
import { setupInput } from './input.js';
import { sounds, toggleMute } from './audio.js';
import { addCapture, addFloater, pruneEffects, clearEffects } from './effects.js';
import { startTutorial, stopTutorial, notifyTutorial, isTutorialDone } from './tutorial.js';
import { installDebug } from './debug.js';
import * as ui from './ui.js';

const N = CONFIG.boardSize;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let state = null;
let hover = null;        // { row, col } ya da null
let aiRunning = false;
let gameId = 0;          // yeniden başlatınca eski yapay zekâ zamanlayıcılarını geçersiz kılar
let difficulty = 'normal';
let frameQueued = false;
const view = { width: 0, height: 0, hover: null, showLegal: true, now: 0 };

const isAiTurn = () => state && state.mode === 'ai' && state.turn === 1;

// Çizim sadece durum, fare ya da efekt değişince yapılır
function requestRender() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    const now = performance.now();
    renderNow(now);
    if (pruneEffects(now)) requestRender();
  });
}

function renderNow(now) {
  if (!state) return;
  try {
    paint(now);
  } catch (err) {
    showError(err);
  }
}

function paint(now) {
  const humanTurn = !isAiTurn() && !state.winner;
  view.now = now;
  view.hover = hover;
  view.showLegal = humanTurn;
  draw(ctx, state, view);
  ui.updateBar(state, { aiThinking: isAiTurn() && !state.winner });
  ui.updateInfo(state, hover && humanTurn ? actionAt(state, hover.row, hover.col) : null);
  ui.setEndTurnEnabled(humanTurn);
}

// Beklenmeyen hata: oyunu durdurmadan ekranın altında kısa bir mesaj göster
function showError(err) {
  console.error(err);
  const box = document.getElementById('error');
  if (!box) return;
  box.textContent = `Hata: ${err && err.message ? err.message : err}`;
  box.hidden = false;
}
window.addEventListener('error', (e) => showError(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => showError(e.reason));

// Canvas'ı kapsayıcıya ve devicePixelRatio'ya göre boyutlandırır (bulanıklığı önler)
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  view.width = rect.width;
  view.height = rect.height;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderNow(performance.now());
}

function checkGameOver() {
  if (!state.winner) return false;
  stopTutorial();
  const humanLost = state.mode === 'ai' && state.winner.player === 1;
  if (humanLost) sounds.lose(); else sounds.win();
  requestRender();
  setTimeout(() => ui.showWinner(state, () => startGame(state.mode, difficulty), openMenu), 700);
  return true;
}

// Tur başında gelir ve faizi kalenin üstünde uçan yazıyla göster
function announceTurn() {
  const now = performance.now();
  const home = homeIndex(state.turn);
  const anchor = state.board[home].owner === state.turn
    ? home : state.board.findIndex((t) => t.owner === state.turn);
  if (anchor < 0) return;
  const color = CONFIG.colors.players[state.turn].top;
  if (state.lastIncome > 0) addFloater(anchor, `+${state.lastIncome} kar`, color, now);
  if (state.lastInterest > 0) addFloater(anchor, `+${state.lastInterest} faiz`, '#EAF4FB', now + 450);
  sounds.turn();
  requestRender();
}

function startGame(mode, diff, { tutorial = false } = {}) {
  gameId += 1;
  aiRunning = false;
  hover = null;
  difficulty = diff;
  clearEffects();
  state = createGame(randomSeed(), mode, diff);
  ui.hideOverlays();
  if (tutorial || !isTutorialDone()) startTutorial(); else stopTutorial();
  announceTurn();
}

function openMenu() {
  gameId += 1;
  aiRunning = false;
  stopTutorial();
  ui.showMenu(difficulty, (mode, diff) => startGame(mode, diff));
}

// Eylemi uygular, efekt ve sesi tetikler; uygulanamazsa false
function perform(action, byHuman) {
  const applied = applyAction(state, action);
  if (!applied) return false;
  const now = performance.now();
  const target = applied.row * N + applied.col;
  const color = CONFIG.colors.players[applied.player].top;
  addCapture(applied.type === 'build' ? [target] : capturedTiles(applied), color, now);
  addFloater(target, `−${applied.cost}`, '#EAF4FB', now);
  sounds[applied.type](applied.path ? applied.path.length : 1);
  if (byHuman) notifyTutorial(applied.type);
  if (!checkGameOver()) requestRender();
  return true;
}

function finishTurn() {
  endTurn(state);
  hover = null;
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
      if (!state.winner) setTimeout(step, CONFIG.aiDelayMs);
      else aiRunning = false;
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
    requestRender();
  },
  onSelect(tile) {
    if (!state || state.winner || isAiTurn()) return;
    hover = tile; // dokunmatikte seçilen kare vurgulansın
    const action = actionAt(state, tile.row, tile.col);
    if (!action || !perform(action, true)) {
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
  onHelp() { ui.showRules(() => startGame('ai', 'easy', { tutorial: true })); },
});

window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);

installDebug({
  getState: () => state,
  restart: (seed) => {
    startGame(state.mode, difficulty);
    if (seed !== undefined) { state = createGame(seed, state.mode, difficulty); requestRender(); }
  },
  refresh: requestRender,
});

// Arka planda bir tahta görünsün diye menünün arkasına örnek oyun kur
state = createGame(randomSeed(), 'pvp', difficulty);
openMenu();
resize();
