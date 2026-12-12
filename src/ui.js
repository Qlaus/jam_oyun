// Üst çubuk, tur düğmesi, menü ve kazanan ekranı.
import { CONFIG } from './config.js';
import { countTiles } from './rules.js';

const $ = (id) => document.getElementById(id);

const REASONS = {
  tiles: `${CONFIG.winTiles} kareye ulaştı`,
  wipeout: 'rakibin hiç karesi kalmadı',
  rounds: `${CONFIG.roundLimit} tur sonunda daha çok karesi var`,
  value: `${CONFIG.roundLimit} tur sonunda kare sayısı eşit, toplam kar değeri daha yüksek`,
  draw: 'kare sayısı ve toplam değer eşit',
};

function playerColor(p) {
  return CONFIG.colors.players[p].top;
}

// Üst çubuk: sıra, kar, tur, kare sayıları
export function updateBar(state, { aiThinking }) {
  const turnLabel = $('turn-label');
  const name = state.players[state.turn].name;
  turnLabel.textContent = aiThinking ? `${name} düşünüyor…` : `Sıra: ${name}`;
  turnLabel.style.background = playerColor(state.turn);
  turnLabel.style.color = CONFIG.colors.players[state.turn].text;
  $('snow').textContent = state.players[state.turn].snow;
  $('round').textContent = Math.min(state.round, CONFIG.roundLimit);
  $('round-limit').textContent = CONFIG.roundLimit;
  $('tiles-0').textContent = countTiles(state, 0);
  $('tiles-1').textContent = countTiles(state, 1);
}

// Alt bilgi satırı: üzerine gelinen karenin maliyeti ya da son gelir
export function updateInfo(state, hoverAction) {
  const info = $('info');
  if (hoverAction) {
    const verb = hoverAction.type === 'claim' ? 'Al' : 'Saldır';
    const snow = state.players[state.turn].snow;
    const enough = hoverAction.cost <= snow;
    info.textContent = `${verb}: ${hoverAction.cost} kar${enough ? '' : ' (yetmiyor)'}`;
  } else {
    info.textContent = `Bu tur gelir: +${state.lastIncome} kar`;
  }
}

export function setEndTurnEnabled(enabled) {
  $('end-turn').disabled = !enabled;
}

export function onEndTurn(handler) {
  $('end-turn').addEventListener('click', handler);
}

export function showMenu(onSelect) {
  $('result').classList.add('hidden');
  const menu = $('menu');
  menu.classList.remove('hidden');
  $('play-ai').onclick = () => { menu.classList.add('hidden'); onSelect('ai'); };
  $('play-pvp').onclick = () => { menu.classList.add('hidden'); onSelect('pvp'); };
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
  $('menu').classList.add('hidden');
  $('result').classList.add('hidden');
}
