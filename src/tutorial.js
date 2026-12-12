// İlk oyun rehberi: oyundaki olaylara göre ilerleyen üç kısa adım.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'kartopu-tutorial-done';

// waitFor: adım bu olaya kadar gizli bekler; advanceOn: bu olay adımı geçer; button: elle geçme
const STEPS = [
  {
    text: 'Sol üstteki mavi kare senin. Parlayan karelerden birine tıkla: etiketteki sayı karenin fiyatı (kar).',
    advanceOn: 'capture',
  },
  {
    text: 'Güzel! Karın yettikçe almaya devam et. Bitince sağ alttaki “Turu bitir”e bas.',
    advanceOn: 'endTurn',
  },
  {
    waitFor: 'myTurn',
    text: 'Tur başında karelerinin değeri kadar kar geldi. Karen çoğaldıkça karın da çoğalır: kar toplayan büyür! 33 kareye ilk ulaşan kazanır.',
    button: 'Başlayalım',
  },
];

let step = -1;
let visible = false;

function render() {
  const card = $('coach');
  const s = STEPS[step];
  if (!s || !visible) { card.hidden = true; return; }
  const text = $('coach-text');
  text.textContent = '';
  const num = document.createElement('span');
  num.className = 'coach-step';
  num.textContent = `${step + 1}/${STEPS.length}`;
  text.appendChild(num);
  text.appendChild(document.createTextNode(s.text));
  const next = $('coach-next');
  next.hidden = !s.button;
  next.textContent = s.button || '';
  card.hidden = false;
}

function goTo(index) {
  step = index;
  if (step >= STEPS.length) { finish(); return; }
  visible = !STEPS[step].waitFor;
  render();
}

function finish() {
  step = -1;
  visible = false;
  render();
  try { localStorage.setItem(STORAGE_KEY, '1'); } catch (e) { /* depolama yoksa yoksay */ }
}

export function isTutorialDone() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
}

export function startTutorial() { goTo(0); }

export function stopTutorial() {
  step = -1;
  visible = false;
  render();
}

// Oyundan gelen olaylar: 'capture', 'endTurn', 'myTurn'
export function notifyTutorial(event) {
  const s = STEPS[step];
  if (!s) return;
  if (!visible && s.waitFor === event) { visible = true; render(); return; }
  if (visible && s.advanceOn === event) goTo(step + 1);
}

$('coach-next').addEventListener('click', () => goTo(step + 1));
$('coach-skip').addEventListener('click', finish);
