// Oyunun tüm sayıları ve renkleri burada durur; denge ayarı tek yerden yapılır.
export const CONFIG = {
  boardSize: 8,
  minValue: 1,
  maxValue: 5,
  // Değer modeli: kar parası yok. Kare alırken hedefin değeri kadar kar kaynaktan ödenir, kaynakta 1 kalır,
  // kalanı yeni kareye geçer. Kareler her tur asıl değerlerine kadar 1'er dolar.
  actionsPerTurn: 2,  // her tur en fazla 2 hamle; hamleler bitince sıra otomatik geçer
  startValue: 6,      // başlangıç karesinin karı (değeri bundan düşükse yükseltilir)
  secondMoverValue: 0, // ikinci oynayanın başlangıç karesine ek kar (simülasyonda 0 en dengelisi)
  secondMoverExtra: 0, // ikinci oynayanın ilk turundaki fazladan hamle (değer modelinde gerek yok: ilk hamle %50)
  siegeDiscount: 1,   // kuşatma: ilk komşudan sonraki her komşu karen fiyatı bu kadar düşürür
  regrowAfter: 1,     // kar yeniden birikir: kare bu kadar tur aynı sahipte kalınca her tur +1, asıl değerine kadar
  freshShield: true,  // taze kar kalkanı: saldırıyla alınan kareye rakip sonraki turunda saldıramaz
  rollEnabled: true,  // kar yuvarla: kendi karesinden komşu kendi karesine kar taşıma (1 hamle)
  rollCap: 8,         // yuvarlanan karla bir karenin değeri en fazla
  minCost: 1,         // indirimle fiyat bunun altına inmez
  secondPickerMovesFirst: true, // yazı turayı kaybeden (ikinci seçen) ilk hamleyi yapar
  clock: { startSeconds: 180, incrementSeconds: 0, lowSeconds: 20 }, // satranç saati: 3 dk geri sayım; süresi biten kaybeder
  winTiles: 33,       // 64 karenin yarısından fazlası
  valueNoise: 1,      // harita üretiminde değere eklenen ± rastgelelik

  playerNames: ['Mavi', 'Turuncu'],
  aiDelayMs: 600,     // yapay zekânın düşünme süresi (kendi saatinden düşer)
  switchDelayMs: 450, // hamleden sonra sıra geçmeden önce efektin görüneceği süre (saat durur)
  // Yapay zekâ: startRadius başlangıç seçimi; ev*: ileri bakışta konum puanı ağırlıkları
  // (kare farkı, dolan kare farkı, toplam kar farkı, büyüme imkânı, kendi açıkları, rakibin açıkları, gücü yetmeyen açık çarpanı)
  ai: { startRadius: 2, evTile: 15, evIncome: 9.4, evSnow: 1.1, evRoom: 3.3, evWeak: 7.2, evOppWeak: 2.3, evFar: 0.45 },

  renderMode: 'iso',  // 'iso' (izometrik) ya da 'flat' (düz kareler)

  iso: {
    tileW: 96,
    tileH: 48,
    heightPerValue: 8,
    hoverLift: 6,
    shieldInset: 0.62, // kalkan çerçevesinin üst yüze oranı
    jitter: 2,        // düşük poligon dokusu için köşe kayması (piksel)
    faceShade: 0.04,  // üst yüz üçgenlerinin ton farkı
    margin: 8,
    maxScale: 1.4,
  },
  flat: { gap: 3, margin: 16 },

  // Hamle animasyonları: atış, gökten düşüş, yuvarlanma, değer geçişi, çarpma halkası, saldırı sarsıntısı (ms ve piksel)
  effects: {
    riseMs: 420, riseHeight: 14, particleCount: 12, particleMs: 700, floatMs: 1100,
    throwMs: 380, dropMs: 460, rollMs: 480, tweenMs: 420, ringMs: 380, shakeMs: 280, shakePx: 6,
  },
  audio: { volume: 0.18 },

  // Varsayılan renkler; oyun açılınca seçilen tema (src/themes.js) bunların üstüne yazar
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
    shield: '#EAF4FB',  // kalkan çerçevesi ve yuvarlama kaynağı vurgusu
    hoverAlpha: 0.6,
  },
};
