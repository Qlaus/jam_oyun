// Kar sayacı, bilgi satırı, düğmeler, menü ve kazanan ekranı.
import { CONFIG } from './config.js';
import { countTiles, totalValue } from './rules.js';
import { isMuted } from './audio.js';
import { THEMES, applyTheme, currentThemeKey } from './themes.js';

const $ = (id) => document.getElementById(id);

const REASONS = {
  tiles: `${CONFIG.winTiles} kareye ulaştı`,
  wipeout: 'rakibin hiç karesi kalmadı',
  time: 'rakibin süresi bitti',
};

const playerColor = (p) => CONFIG.colors.players[p].top;

// Saat biçimi: 2:05; son 10 saniyede ondalık gösterilir (9.4)
function formatClock(ms) {
  if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);
  const total = Math.ceil(ms / 1000);
  const sec = total % 60;
  return `${Math.floor(total / 60)}:${sec < 10 ? '0' : ''}${sec}`;
}

// Sadece saatleri günceller (saniyede birkaç kez çağrılır)
export function updateClocks(state, running) {
  for (const p of [0, 1]) {
    const el = $(`clock-${p}`);
    const ms = state.players[p].clockMs;
    el.textContent = formatClock(ms);
    el.classList.toggle('active', running && state.turn === p);
    el.classList.toggle('low', ms <= CONFIG.clock.lowSeconds * 1000);
  }
}

// Üst çubuk: sıra, kar, kare sayıları
export function updateBar(state, { aiThinking }) {
  const label = $('turn-label');
  const name = state.players[state.turn].name;
  const setup = state.phase === 'setup';
  label.textContent = aiThinking ? `${name} düşünüyor…` : (setup ? `${name} yer seçiyor` : `Sıra: ${name}`);
  label.style.background = playerColor(state.turn);
  label.style.color = CONFIG.colors.players[state.turn].text;
  $('snow').textContent = totalValue(state, state.turn); // karelerindeki toplam kar
  $('actions').textContent = state.actionsLeft;
  $('tiles-0').textContent = countTiles(state, 0);
  $('tiles-1').textContent = countTiles(state, 1);
}

// Alt bilgi satırı: üzerine gelinen karenin fiyatı ya da bu turun geliri
export function updateInfo(state, hoverAction, { confirmHint = false, notice = '', rollFrom = null } = {}) {
  const info = $('info');
  if (notice) {
    info.textContent = notice;
  } else if (state.phase === 'setup') {
    info.textContent = setupHint(state, hoverAction);
  } else if (hoverAction && state.actionsLeft <= 0) {
    info.textContent = 'Sıra rakibe geçiyor…';
  } else if (hoverAction && hoverAction.type === 'roll') {
    const to = state.board[hoverAction.row * CONFIG.boardSize + hoverAction.col].value;
    info.textContent = hoverAction.amount > 0
      ? `Kar yuvarla: ${hoverAction.amount} kar taşınır, değer ${to} → ${to + hoverAction.amount}`
      : 'Kar yuvarla: taşınacak kar yok (kaynakta 1 kalmalı, en fazla ' + CONFIG.rollCap + ')';
  } else if (hoverAction) {
    info.textContent = captureText(state, hoverAction, confirmHint);
  } else if (rollFrom) {
    info.textContent = 'Seçili karen: komşu boş ya da rakip kareye tıkla (kare al), kendi karene tıkla (kar yuvarla); iptal için tekrar tıkla';
  } else if (state.lastIncome > 0) {
    info.textContent = `Bu tur ${state.lastIncome} karen 1 kar doldu (asıl değerine kadar)`;
  } else {
    info.textContent = 'Kendi kareni seç, sonra komşu kareye tıkla; ya da doğrudan hedefe tıkla';
  }
}

// Kare alma bilgisi: hangi kareden ne kadar ödenir, yeni kare kaç olur
function captureText(state, a, confirmHint) {
  const from = state.board[a.fromRow * CONFIG.boardSize + a.fromCol].value;
  const verb = a.type === 'claim' ? 'Boş kareyi al' : 'Rakibe saldır';
  let text = `${verb}: ${from} karlık kareden ${a.cost} öde`;
  if (a.discount > 0) text += ` (kuşatma −${a.discount})`;
  if (a.amount >= CONFIG.minValue) text += ` → yeni kare ${a.amount}, kaynakta ${CONFIG.minValue} kalır`;
  else text += ` · kar yetmiyor (kaynakta en az ${a.cost + 2} kar gerek)`;
  if (a.amount >= CONFIG.minValue && confirmHint) text += ' · onaylamak için tekrar dokun';
  return text;
}

// Kurulumda bilgi satırı: kimin seçtiği ve kural
function setupHint(state, hoverAction) {
  const me = state.players[state.turn].name;
  if (hoverAction) return `Başlangıç karesi: ${Math.max(CONFIG.startValue, state.board[hoverAction.row * CONFIG.boardSize + hoverAction.col].value)} karla başlarsın`;
  const first = state.turn === state.coinWinner;
  if (first) return `Yazı turayı ${me} kazandı: ilk başlangıç karesini seçiyor`;
  return `${me}: rakibe değmeyen, aynı satır ve sütunda olmayan bir kare seç; ilk hamle senin`;
}

// Kar yetmeyince bilgi satırı kısa bir sallanır
export function flashInfo() {
  const info = $('info');
  info.classList.remove('shake');
  void info.offsetWidth; // animasyonu yeniden başlat
  info.classList.add('shake');
}

// "Turu bitir" düğmesi sadece insan sırasında açık
export function setPassState(enabled) {
  $('pass').disabled = !enabled;
}

export function updateMuteButton() {
  const btn = $('mute');
  btn.classList.toggle('muted', isMuted());
  btn.setAttribute('aria-label', isMuted() ? 'Sesi aç' : 'Sesi kapat');
}

export function bindControls({ onPass, onMute }) {
  $('pass').addEventListener('click', onPass);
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

let toastTimer = 0;
export function showToast(text, color, ms) {
  const el = $('toast');
  el.textContent = text;
  el.style.borderColor = color;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

export function hideOverlays() {
  $('menu').hidden = true;
  $('result').hidden = true;
}

// Beklenmeyen hata: ekranın altında kısa bir mesaj
export function showError(err) {
  console.error(err);
  const box = $('error');
  box.textContent = `Hata: ${err && err.message ? err.message : err}`;
  box.hidden = false;
}

export function installErrorHandler() {
  window.addEventListener('error', (e) => showError(e.error || e.message));
  window.addEventListener('unhandledrejection', (e) => showError(e.reason));
}

// Menüdeki tema düğmeleri: seçilen tema hemen uygulanır ve hatırlanır
export function setupThemePicker(onChange) {
  const box = $('themes');
  const mark = () => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === currentThemeKey())));
  for (const [key, theme] of Object.entries(THEMES)) {
    const btn = document.createElement('button');
    btn.className = 'btn small theme';
    btn.dataset.key = key;
    btn.textContent = theme.label;
    btn.onclick = () => { applyTheme(key); mark(); onChange(); };
    box.appendChild(btn);
  }
  mark();
}
