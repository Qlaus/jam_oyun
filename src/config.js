// Oyunun tüm sayıları ve renkleri burada durur; denge ayarı tek yerden yapılır.
export const CONFIG = {
  boardSize: 8,
  minValue: 1,
  maxValue: 5,
  claimExtra: 1,      // boş kare alma: değer + 1
  attackExtra: 10,    // rakip karesine saldırı: değer + 10 (ucuz saldırı bitmeyen kavgaya yol açıyordu)
  actionsPerTurn: 2,  // her tur en fazla 2 hamle; hamleler bitince sıra otomatik geçer, harcanmayan kar birikir
  secondMoverSnow: 5,  // ikinci oynayana ek başlangıç karı (fazladan hamleyi karşılar; simülasyonda 5 en dengelisi)
  secondMoverExtra: 1, // ikinci oynayan ilk turunda bu kadar fazladan hamle yapar (ilk hamle avantajını dengeler)
  siegeDiscount: 1,   // kuşatma: ilk komşudan sonraki her komşu karen fiyatı bu kadar düşürür
  baseIncome: 2,      // her tur gelen taban kar
  tileIncome: 0.2,    // sahip olunan her kare başına gelir, aşağı yuvarlanır (5 kare = +1)
  meltOnAttack: 2,    // ezilen kar: saldırılan karenin değeri bu kadar düşer (en az minValue); döngüyü kırar
  regrowAfter: 2,     // kar yeniden birikir: kare bu kadar tur aynı sahipte kalınca her tur +1, asıl değerine kadar
  freshShield: false, // taze kar kalkanı: saldırıyla alınan kareye rakip sonraki turunda saldıramaz
  rollEnabled: false, // kar yuvarla: kendi karesinden komşu kendi karesine kar taşıma (1 hamle)
  rollCap: 8,         // yuvarlanan karla bir karenin değeri en fazla
  minCost: 1,         // indirimle fiyat bunun altına inmez
  frozenFrontier: false, // açıksa rakibe komşu kareler gelir getirmez; simülasyonda Mavi'yi kayırdı (%88)
  startSnow: 5,
  secondPickerMovesFirst: true, // yazı turayı kaybeden (ikinci seçen) ilk hamleyi yapar
  secondPlayerBonus: 0, // ikinci oynayana ek başlangıç karı (simülasyonda 0 en dengelisi)
  clock: { startSeconds: 180, incrementSeconds: 0, lowSeconds: 20 }, // satranç saati: 3 dk geri sayım; süresi biten kaybeder
  winTiles: 33,       // 64 karenin yarısından fazlası
  valueNoise: 1,      // harita üretiminde değere eklenen ± rastgelelik

  playerNames: ['Mavi', 'Turuncu'],
  aiDelayMs: 600,     // yapay zekânın düşünme süresi (kendi saatinden düşer)
  switchDelayMs: 450, // hamleden sonra sıra geçmeden önce efektin görüneceği süre (saat durur)
  // tileWeight: kare sayısının kendisi de değerli (33 kare kazandırır); urgentLead: rakip 33'e bu kadar yaklaşınca saldırı önceliği
  ai: { valueWeight: 0, centerWeight: 1.5, attackValue: 1, costWeight: 1, startRadius: 2, tileWeight: 4, urgentGap: 16, urgentBonus: 6, rollWeight: 1.5 },

  renderMode: 'iso',  // 'iso' (izometrik) ya da 'flat' (düz kareler)

  iso: {
    tileW: 96,
    tileH: 48,
    heightPerValue: 8,
    hoverLift: 6,
    jitter: 2,        // düşük poligon dokusu için köşe kayması (piksel)
    faceShade: 0.04,  // üst yüz üçgenlerinin ton farkı
    margin: 8,
    maxScale: 1.4,
  },
  flat: { gap: 3, margin: 16 },

  effects: { riseMs: 420, riseHeight: 14, particleCount: 12, particleMs: 700, floatMs: 1100 },
  audio: { volume: 0.18 },

  colors: {
    background: '#0F1B33',
    boardShadow: '#0A1326',
    neutral: { top: '#EAF4FB', left: '#C5DCEB', right: '#A3C2D6', text: '#2F5A96' },
    players: [
      { top: '#3B6FB6', left: '#2F5A96', right: '#234577', text: '#EAF4FB' },
      { top: '#F59A3C', left: '#D97F26', right: '#B8661A', text: '#0F1B33' },
    ],
    snow: '#FFFFFF',
    legalAlpha: 0.35,
    hoverAlpha: 0.6,
    frozenAlpha: 0.45,
  },
};
