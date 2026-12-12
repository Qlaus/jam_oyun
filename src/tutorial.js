// İlk oyun rehberi: oyundaki olaylara göre ilerleyen kısa adımlar.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'kartopu-tutorial-done';

// waitFor: adım bu olaya kadar gizli bekler; advanceOn: bu olaylardan biri adımı geçer
const STEPS = [
  {
    text: 'Bayraklı köşe senin kalen. Etiketli parlayan karelerden birine tıkla: etiketteki sayı karenin fiyatı (kar).',
    advanceOn: ['claim', 'attack', 'roll'],
  },
  {
    text: 'Güzel! Karın yettikçe kare almaya devam edebilirsin. Bitince sağ alttaki “Turu bitir”e bas.',
    advanceOn: ['endTurn'],
  },
  {
    waitFor: 'myTurn',
    text: 'Tur başında kalene bağlı karelerinin değeri kadar kar geldi. Harcamadığın kar da her tur %20 faizle büyür: kar toplayan büyür!',
    button: 'Anladım',
  },
  {
    text: 'Uzaktaki soluk parlayan kareler kartopu hedefi. Kartopu karenden düz bir hatta yuvarlanır ve yolundaki tüm boş kareleri alır. Üzerine gel, yolu gör.',
    button: 'Anladım',
    advanceOn: ['roll'],
  },
  {
    text: 'Kendi karene tıklarsan 2 kara kardan adam dikersin: o kareye saldırmak 2 kar pahalılaşır. Sınırını koru.',
    button: 'Anladım',
    advanceOn: ['build'],
  },
  {
    text: 'Kalene bağlı olmayan kareler soluklaşır ve gelir getirmez. Rakibin yolunu kes, kendininkini koru. 33 kareye ilk ulaşan kazanır!',
    button: 'Başlayalım',
  },
];

let step = -1;
let visible = false;

function render() {
  const card = $('coach');
  const s = STEPS[step];
  if (!s || !visible) { card.classList.add('hidden'); return; }
  const text = $('coach-text');
  text.textContent = '';
  const num = document.createElement('span');
  num.className = 'coach-step';
  num.textContent = `${step + 1}/${STEPS.length}`;
  text.append(num, s.text);
  const next = $('coach-next');
  next.hidden = !s.button;
  next.textContent = s.button || '';
  card.classList.remove('hidden');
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
  try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* yoksay */ }
}

export function isTutorialDone() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}

export function startTutorial() {
  goTo(0);
}

export function stopTutorial() {
  step = -1;
  visible = false;
  render();
}

// Oyundan gelen olaylar: 'claim', 'attack', 'roll', 'build', 'endTurn', 'myTurn'
export function notifyTutorial(event) {
  const s = STEPS[step];
  if (!s) return;
  if (!visible && s.waitFor === event) { visible = true; render(); return; }
  if (visible && s.advanceOn && s.advanceOn.includes(event)) goTo(step + 1);
}

$('coach-next').addEventListener('click', () => goTo(step + 1));
$('coach-skip').addEventListener('click', finish);
