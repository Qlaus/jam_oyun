// Her şeyi bağlar: durum, çizim, girdi, yapay zekâ, efektler, ses ve tur akışı.
import { CONFIG } from './config.js';
import { createGame, randomSeed } from './state.js';
import { applyAction, endTurn, getLegalActions, spendTime } from './rules.js';
import { resolveClick, hoverActionFor } from './select.js';
import { chooseAction } from './ai.js';
import { draw } from './render.js';
import { setupInput } from './input.js';
import { sounds, toggleMute } from './audio.js';
import { addCapture, addFloater, pruneEffects, clearEffects } from './effects.js';
import { startTutorial, stopTutorial, notifyTutorial, isTutorialDone } from './tutorial.js';
import { installDebug } from './debug.js';
import * as ui from './ui.js';
import { applyTheme, loadThemeKey, isAnimated } from './themes.js';

const N = CONFIG.boardSize;
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let state = null;
let hover = null;        // { row, col } ya da null
let touchPick = null;    // dokunmatikte ilk dokunuşla seçilen kare (ikinci dokunuş onaylar)
let rollFrom = null;     // kar yuvarlamak için seçilen kendi karen
let aiRunning = false;
let switching = false;   // hamle yapıldı, sıra birazdan geçecek (girdi kapalı, saat durur)
let playing = false;     // menüdeki arka plan tahtasında saat çalışmaz
let notice = '';         // bilgi satırında geçici duyuru
let lastTick = 0;
let gameId = 0;          // yeniden başlatınca eski yapay zekâ zamanlayıcılarını geçersiz kılar
let frameQueued = false;
const view = { width: 0, height: 0, hover: null, showLegal: true, now: 0 };

const isAiTurn = () => !!state && state.mode === 'ai' && state.turn === 1;
const now = () => performance.now();

ui.installErrorHandler();

// Çizim sadece durum, fare ya da efekt değişince yapılır
function requestRender() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    renderNow();
    if (pruneEffects(now()) || isAnimated()) requestRender(); // kar yağarken ve ışıklar yanarken sürekli çizilir
  });
}

function renderNow() {
  if (!state) return;
  try {
    const humanTurn = !isAiTurn() && !state.winner && !switching;
    view.now = now();
    view.hover = hover;
    view.rollFrom = humanTurn ? rollFrom : null;
    view.showLegal = humanTurn;
    draw(ctx, state, view);
    ui.updateBar(state, { aiThinking: isAiTurn() && !state.winner });
    const hoverAction = humanTurn ? hoverActionFor(state, hover, rollFrom) : null;
    ui.updateInfo(state, hoverAction, { confirmHint: !!touchPick, notice, rollFrom });
    ui.setPassState(humanTurn && playing && state.phase === 'play');
    ui.updateClocks(state, clockRunning());
  } catch (err) {
    ui.showError(err);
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

// Satranç saati: sadece oyun sürerken ve sıra geçişinde değilken işler (sekme gizliyse durur)
function clockRunning() {
  return playing && !!state && state.phase === 'play' && !state.winner && !switching && !document.hidden;
}

function tickClock() {
  const t = now();
  const dt = t - lastTick;
  lastTick = t;
  if (clockRunning()) spendTime(state, dt); else return;
  if (!checkGameOver()) ui.updateClocks(state, true);
}

function checkGameOver() {
  if (!state.winner) return false;
  playing = false;
  stopTutorial();
  if (state.mode === 'ai' && state.winner.player === 1) sounds.lose(); else sounds.win();
  requestRender();
  setTimeout(() => ui.showWinner(state, () => startGame(state.mode), openMenu), 700);
  return true;
}

// Tur başı: gelir ve yeniden biriken kar uçan yazıyla gösterilir
function announceTurn() {
  const anchor = state.board.findIndex((t) => t.owner === state.turn);
  for (const i of state.lastGrown || []) addFloater(i, '+1', CONFIG.colors.snow, now());
  if (anchor >= 0 && state.lastIncome > 0) {
    addFloater(anchor, `+${state.lastIncome} kar`, CONFIG.colors.players[state.turn].top, now());
  }
  sounds.turn();
  requestRender();
}

function startGame(mode) {
  gameId += 1;
  aiRunning = false;
  switching = false;
  notice = '';
  clearPick();
  clearEffects();
  state = createGame(randomSeed(), mode);
  playing = true;
  ui.hideOverlays();
  if (!isTutorialDone()) startTutorial(); else stopTutorial();
  const coin = state.coinWinner;
  ui.showToast(`Yazı tura: ${state.players[coin].name} kazandı, ilk yeri o seçer`, CONFIG.colors.players[coin].top, 2600);
  announceTurn();
  if (isAiTurn()) runAi();
}

function openMenu() {
  gameId += 1;
  aiRunning = false;
  switching = false;
  playing = false;
  stopTutorial();
  ui.showMenu((mode) => startGame(mode));
}

// Eylemi uygular, efekt ve sesi tetikler; hamle kalmadıysa sıra geçer, yapay zekâ kalanı oynar
function perform(action, byHuman) {
  const player = state.turn;
  if (!applyAction(state, action)) return false;
  const index = action.row * N + action.col;
  addCapture([index], CONFIG.colors.players[player].top, now());
  const tag = action.type === 'roll' ? `+${action.amount}` : action.cost > 0 ? `−${action.cost}` : '';
  if (tag) addFloater(index, tag, CONFIG.colors.snow, now());
  if (action.type === 'attack') sounds.attack(); else sounds.claim();
  if (byHuman) notifyTutorial(action.type === 'start' ? 'pick' : 'capture');
  if (checkGameOver()) return true;
  if (state.actionsLeft <= 0 || getLegalActions(state).length === 0) scheduleSwitch(); else if (isAiTurn()) runAi();
  requestRender();
  return true;
}

// Satranç gibi: hamleden kısa süre sonra sıra kendiliğinden rakibe geçer
function scheduleSwitch() {
  switching = true;
  clearPick();
  const myGame = gameId;
  setTimeout(() => { if (myGame === gameId) finishTurn(); }, CONFIG.switchDelayMs);
}

function finishTurn() {
  switching = false;
  notice = '';
  endTurn(state);
  clearPick();
  if (checkGameOver()) return;
  announceTurn();
  if (isAiTurn()) { runAi(); return; }
  // Alınabilecek kare yoksa sıra kendiliğinden geçer
  if (getLegalActions(state).length === 0) {
    notice = 'Alınabilecek kare yok, sıra rakibe geçiyor';
    scheduleSwitch();
    return;
  }
  if (state.phase === 'play') notifyTutorial('myTurn');
}

// Yapay zekâ düşünür, bir hamle yapar (kalan hamle varsa perform yeniden çağırır); hamle yoksa turu bitirir
function runAi() {
  if (aiRunning) return;
  aiRunning = true;
  const myGame = gameId;
  setTimeout(() => {
    aiRunning = false;
    if (myGame !== gameId || state.winner) return;
    const action = chooseAction(state);
    if (!action || !perform(action, false)) finishTurn();
  }, CONFIG.aiDelayMs);
}

function clearPick() { hover = null; touchPick = null; rollFrom = null; }

const sameTile = (a, b) => (!a && !b) || (!!a && !!b && a.row === b.row && a.col === b.col);
setupInput(canvas, () => ({ state, view }), {
  onHover(tile) {
    if (sameTile(tile, hover)) return;
    hover = tile;
    requestRender();
  },
  onSelect(tile, isTouch) {
    if (!state || !playing || state.winner || isAiTurn() || switching) return;
    const click = resolveClick(state, tile, rollFrom);
    rollFrom = click.from;
    if (click.handled) { hover = tile; touchPick = null; requestRender(); return; }
    const action = click.action;
    // Dokunmatikte ilk dokunuş kareyi seçip fiyatı gösterir, ikinci dokunuş onaylar (yuvarlamada seçim zaten onay)
    if (isTouch && action && action.type !== 'roll' && !sameTile(tile, touchPick)) {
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
  onPass() {
    if (!state || !playing || state.phase !== 'play' || state.winner || isAiTurn() || switching) return;
    finishTurn();
  },
  onMute() { toggleMute(); ui.updateMuteButton(); },
});

lastTick = now();
setInterval(tickClock, 100);
window.addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas.parentElement);

installDebug({ getState: () => state, setState: (next) => { state = next; }, startGame, requestRender });

// Tema uygulanır, menü bağlanır; arka planda bir tahta görünsün diye örnek oyun kurulur
applyTheme(loadThemeKey());
ui.setupThemePicker(() => { state.players.forEach((p, i) => { p.name = CONFIG.playerNames[i]; }); requestRender(); });
openMenu();
state = createGame(randomSeed(), 'pvp');
resize();
