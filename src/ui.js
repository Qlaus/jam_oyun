// Üst çubuk, alt bilgi, düğmeler, menü, kurallar ve kazanan ekranı.
import { CONFIG } from './config.js';
import { countTiles, income } from './board.js';
import { isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);

const REASONS = {
  tiles: `${CONFIG.winTiles} kareye ulaştı`,
  wipeout: 'rakibin hiç karesi kalmadı',
  rounds: `${CONFIG.roundLimit} tur sonunda daha çok karesi var`,
  value: `${CONFIG.roundLimit} tur sonunda kare sayısı eşit, toplam kar değeri daha yüksek`,
  draw: 'kare sayısı ve toplam değer eşit',
};

const playerColor = (p) => CONFIG.colors.players[p].top;

// Üst çubuk: sıra, kar, gelir, tur, kare sayıları
export function updateBar(state, { aiThinking }) {
  const label = $('turn-label');
  const name = state.players[state.turn].name;
  label.textContent = aiThinking ? `${name} düşünüyor…` : `Sıra: ${name}`;
  label.style.background = playerColor(state.turn);
  label.style.color = CONFIG.colors.players[state.turn].text;
  $('snow').textContent = state.players[state.turn].snow;
  $('income').textContent = `+${income(state, state.turn)}`;
  $('round').textContent = Math.min(state.round, CONFIG.roundLimit);
  $('round-limit').textContent = CONFIG.roundLimit;
  $('tiles-0').textContent = countTiles(state, 0);
  $('tiles-1').textContent = countTiles(state, 1);
}

function describe(action, state) {
  switch (action.type) {
    case 'claim': return `Boş kareyi al: ${action.cost} kar`;
    case 'attack': {
      const tile = state.board[action.row * CONFIG.boardSize + action.col];
      const extra = tile.snowman ? ` (kardan adam +${tile.snowman * CONFIG.snowmanDefense})` : '';
      return `Saldır: ${action.cost} kar${extra}`;
    }
    case 'roll': return `Kartopu yuvarla: ${action.path.length} kare, ${action.cost} kar`;
    case 'build': return `Kardan adam dik: ${action.cost} kar (savunma +${CONFIG.snowmanDefense})`;
    default: return '';
  }
}

// Alt bilgi satırı: üzerine gelinen eylemin açıklaması ya da bu turun geliri
export function updateInfo(state, hoverAction) {
  const info = $('info');
  if (hoverAction) {
    const enough = hoverAction.cost <= state.players[state.turn].snow;
    info.textContent = describe(hoverAction, state) + (enough ? '' : ' (yetmiyor)');
  } else if (state.lastInterest > 0) {
    info.textContent = `Bu tur: +${state.lastIncome} gelir, +${state.lastInterest} faiz`;
  } else {
    info.textContent = `Bu tur: +${state.lastIncome} gelir`;
  }
}

// Yetersiz kar uyarısı: bilgi satırı kısa bir sallanır
export function flashInfo() {
  const info = $('info');
  info.classList.remove('shake');
  void info.offsetWidth; // animasyonu yeniden başlat
  info.classList.add('shake');
}

export function setEndTurnEnabled(enabled) {
  $('end-turn').disabled = !enabled;
}

export function updateMuteButton() {
  const btn = $('mute');
  btn.classList.toggle('muted', isMuted());
  btn.setAttribute('aria-label', isMuted() ? 'Sesi aç' : 'Sesi kapat');
}

export function bindControls({ onEndTurn, onMute, onHelp }) {
  $('end-turn').addEventListener('click', onEndTurn);
  $('mute').addEventListener('click', onMute);
  $('help').addEventListener('click', onHelp);
  $('menu-help').addEventListener('click', onHelp);
  updateMuteButton();
}

function setDifficulty(value) {
  for (const btn of document.querySelectorAll('[data-difficulty]')) {
    btn.setAttribute('aria-checked', String(btn.dataset.difficulty === value));
  }
}

export function showMenu(difficulty, onSelect) {
  $('result').classList.add('hidden');
  const menu = $('menu');
  menu.classList.remove('hidden');
  let chosen = difficulty;
  setDifficulty(chosen);
  for (const btn of document.querySelectorAll('[data-difficulty]')) {
    btn.onclick = () => { chosen = btn.dataset.difficulty; setDifficulty(chosen); };
  }
  $('play-ai').onclick = () => { menu.classList.add('hidden'); onSelect('ai', chosen); };
  $('play-pvp').onclick = () => { menu.classList.add('hidden'); onSelect('pvp', chosen); };
}

export function showRules(onTutorial) {
  const panel = $('rules');
  panel.classList.remove('hidden');
  $('rules-close').onclick = () => panel.classList.add('hidden');
  $('rules-tutorial').onclick = () => { panel.classList.add('hidden'); onTutorial(); };
}

export function showWinner(state, onRestart, onMenu) {
  const { player, reason } = state.winner;
  const title = $('result-title');
  if (player === -1) {
    title.textContent = 'Berabere';
    title.style.color = CONFIG.colors.neutral.top;
  } else {
    title.textContent = `${state.players[player].name} kazandı`;
    title.style.color = playerColor(player);
  }
  $('result-reason').textContent = REASONS[reason];
  const panel = $('result');
  panel.classList.remove('hidden');
  $('restart').onclick = () => { panel.classList.add('hidden'); onRestart(); };
  $('to-menu').onclick = () => { panel.classList.add('hidden'); onMenu(); };
}

export function hideOverlays() {
  for (const id of ['menu', 'result', 'rules']) $(id).classList.add('hidden');
}
