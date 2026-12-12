// İlk oyun rehberi: oyundaki olaylara göre ilerleyen üç kısa adım.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'kartopu-tutorial-v5'; // kurallar değişince sürüm artar, rehber yeniden gösterilir

// waitFor: adım bu olaya kadar gizli bekler; advanceOn: bu olay adımı geçer; button: elle geçme
const STEPS = [
  {
    text: 'Önce yer seçimi: yazı turayı kazanan ilk başlangıç karesini seçer. Diğeri ona değmeyen, aynı satır ve sütunda olmayan bir kare seçer ve ilk hamleyi o yapar. Merkez değerli ama kavga orada olur.',
    advanceOn: 'pick',
  },
  {
    waitFor: 'myTurn',
    text: 'Şimdi kare al: parlayan karelerden birine tıkla, etiketteki sayı karenin fiyatı (kar).',
    advanceOn: 'capture',
  },
  {
    waitFor: 'myTurn',
    text: 'Satranç gibi: her sırada tek hamle, sonra sıra kendiliğinden geçer. Her sıra başında 2 kar + karelerinin değerinin yarısı kadar kar gelir. Bir kareyi iki yandan sararsan ucuza alırsın; biriktirmek için “Pas geç”.',
    button: 'Devam',
  },
  {
    text: 'Rakibin karesine saldırabilirsin; kavgada kar ezilir, değeri 2 düşer. 33 kareye ulaşan ya da rakibi silen kazanır. Üstteki saat: 3 dakikan var, her hamle +2 saniye, süren biterse kaybedersin!',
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

// Rehber kartı açıkken saat durur
export function isTutorialShowing() { return step >= 0 && visible; }

export function stopTutorial() {
  step = -1;
  visible = false;
  render();
}

// Oyundan gelen olaylar: 'pick', 'capture', 'myTurn'
export function notifyTutorial(event) {
  const s = STEPS[step];
  if (!s) return;
  if (!visible && s.waitFor === event) { visible = true; render(); return; }
  if (visible && s.advanceOn === event) goTo(step + 1);
}

$('coach-next').addEventListener('click', () => goTo(step + 1));
$('coach-skip').addEventListener('click', finish);
