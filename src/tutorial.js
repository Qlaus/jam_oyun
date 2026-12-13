// İlk oyun rehberi: oyundaki olaylara göre ilerleyen kısa adımlar.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'kartopu-tutorial-v12'; // kurallar değişince sürüm artar, rehber yeniden gösterilir

// waitFor: adım bu olaya kadar gizli bekler; advanceOn: bu olay adımı geçer; button: elle geçme
const STEPS = [
  {
    text: 'Önce yer seçimi: yazı turayı kazanan ilk başlangıç karesini seçer. Diğeri ona değmeyen, aynı satır ve sütunda olmayan bir kare seçer ve ilk turu o oynar. Başlangıç karende 6 kar olur.',
    advanceOn: 'pick',
  },
  {
    waitFor: 'myTurn',
    text: 'Kar karelerde durur. Kare al: parlayan bir kareye tıkla. Hedefin değeri kadar kar en güçlü komşu karenden ödenir; orada 1 kalır, kalan kar yeni kareye geçer.',
    advanceOn: 'capture',
  },
  {
    waitFor: 'myTurn',
    text: 'Her tur 2 hamle yaparsın; hamlelerin bitince sıra kendiliğinden geçer. Asıl değerinin altındaki karelerin her tur 1 dolar: çok karen = çok kar. Bir kareyi iki yandan sararsan ucuza alırsın.',
    button: 'Devam',
  },
  {
    text: 'Kar yuvarla: kendi karene tıkla, sonra komşu kendi karene tıkla; kar oraya taşınır (en fazla 8). Uzaktaki karını sınıra böyle getirirsin; yuvarlamadan kazanmak zor.',
    button: 'Devam',
  },
  {
    text: 'Rakibin karesine de aynı kuralla saldırırsın. Saldırıyla aldığın kare çerçeveli görünür: rakip onu bir sonraki turunda geri alamaz. 33 kareye ulaşan ya da rakibi silen kazanır. Üstteki saat: 3 dakikan var!',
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

// Oyundan gelen olaylar: 'pick', 'capture', 'myTurn'
export function notifyTutorial(event) {
  const s = STEPS[step];
  if (!s) return;
  if (!visible && s.waitFor === event) { visible = true; render(); return; }
  if (visible && s.advanceOn === event) goTo(step + 1);
}

$('coach-next').addEventListener('click', () => goTo(step + 1));
$('coach-skip').addEventListener('click', finish);
