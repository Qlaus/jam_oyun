// Kar sayacı, bilgi satırı, düğmeler, menü ve kazanan ekranı.
import { CONFIG } from './config.js';
import { countTiles } from './rules.js';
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

// Üst çubuk: sıra, kar, tur, kare sayıları
export function updateBar(state, { aiThinking }) {
  const label = $('turn-label');
  const name = state.players[state.turn].name;
  label.textContent = aiThinking ? `${name} düşünüyor…` : `Sıra: ${name}`;
  label.style.background = playerColor(state.turn);
  label.style.color = CONFIG.colors.players[state.turn].text;
  $('snow').textContent = state.players[state.turn].snow;
  $('actions').textContent = state.actionsLeft;
  $('actions-max').textContent = CONFIG.actionsPerTurn;
  $('round').textContent = Math.min(state.round, CONFIG.roundLimit);
  $('round-limit').textContent = CONFIG.roundLimit;
  $('tiles-0').textContent = countTiles(state, 0);
  $('tiles-1').textContent = countTiles(state, 1);
}

// Alt bilgi satırı: üzerine gelinen karenin fiyatı ya da bu turun geliri
export function updateInfo(state, hoverAction, { confirmHint = false } = {}) {
  const info = $('info');
  if (hoverAction && state.actionsLeft <= 0) {
    info.textContent = 'Bu turdaki hamlelerin bitti: “Turu bitir”e bas';
  } else if (hoverAction) {
    const verb = hoverAction.type === 'claim' ? 'Boş kareyi al' : 'Rakibe saldır';
    const enough = hoverAction.cost <= state.players[state.turn].snow;
    let text = `${verb}: ${hoverAction.cost} kar`;
    if (hoverAction.discount > 0) text += ` (kuşatma −${hoverAction.discount})`;
    if (hoverAction.type === 'attack') {
      const tile = state.board[hoverAction.row * CONFIG.boardSize + hoverAction.col];
      const after = Math.max(CONFIG.minValue, tile.value - CONFIG.meltOnAttack);
      if (after < tile.value) text += ` · kar ezilir: değer ${tile.value} → ${after}`;
    }
    if (!enough) text += ' · kar yetmiyor';
    else if (confirmHint) text += ' · onaylamak için tekrar dokun';
    info.textContent = text;
  } else {
    info.textContent = `Bu tur gelir: +${state.lastIncome} kar`;
  }
}

// Kar yetmeyince bilgi satırı kısa bir sallanır
export function flashInfo() {
  const info = $('info');
  info.classList.remove('shake');
  void info.offsetWidth; // animasyonu yeniden başlat
  info.classList.add('shake');
}

// Yapacak hamle kalmadıysa "Turu bitir" düğmesi dikkat çeker
export function setEndTurnState(enabled, ready) {
  const btn = $('end-turn');
  btn.disabled = !enabled;
  btn.classList.toggle('ready', enabled && ready);
}

export function updateMuteButton() {
  const btn = $('mute');
  btn.classList.toggle('muted', isMuted());
  btn.setAttribute('aria-label', isMuted() ? 'Sesi aç' : 'Sesi kapat');
}

export function bindControls({ onEndTurn, onMute }) {
  $('end-turn').addEventListener('click', onEndTurn);
  $('mute').addEventListener('click', onMute);
  updateMuteButton();
}

export function showMenu(onSelect) {
  $('result').hidden = true;
  const menu = $('menu');
  menu.hidden = false;
  $('play-ai').onclick = () => { menu.hidden = true; onSelect('ai'); };
  $('play-pvp').onclick = () => { menu.hidden = true; onSelect('pvp'); };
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
  panel.hidden = false;
  $('restart').onclick = () => { panel.hidden = true; onRestart(); };
  $('to-menu').onclick = () => { panel.hidden = true; onMenu(); };
}

export function hideOverlays() {
  $('menu').hidden = true;
  $('result').hidden = true;
}
