// Oyunun tüm sayıları ve renkleri burada durur; denge ayarı tek yerden yapılır.
export const CONFIG = {
  boardSize: 8,
  minValue: 1,
  maxValue: 5,
  valueNoise: 1,       // harita üretiminde değere eklenen ± rastgelelik
  startSnow: 3,
  secondPlayerBonus: 1, // ikinci oynayana ilk hamle avantajını dengelemek için ek kar
  roundLimit: 30,
  winTiles: 33,        // 64 karenin yarısından fazlası

  // Eylem maliyetleri
  claimExtra: 1,       // boş komşu kare: değer + 1
  attackExtra: 3,      // rakip komşu kare: değer + 3
  homeDefense: 3,      // kaleye saldırı ek maliyeti
  snowmanCost: 2,      // kardan adam dikme
  snowmanMax: 2,       // bir karede en fazla kardan adam
  snowmanDefense: 2,   // her kardan adam saldırı maliyetine eklenir
  rollLaunch: 2,       // kartopu yuvarlama sabit ücreti (+ yol üstündeki kare değerleri)
  rollImpact: 1,       // yuvarlanan her boş kare, sondaki saldırıyı bu kadar ucuzlatır

  // Ekonomi
  interestRate: 0.2,   // harcanmayan kar her tur bu oranda büyür
  interestCap: 8,      // tek turda en fazla faiz
  supplyRequired: true, // kaleye bağlı olmayan kareler gelir getirmez

  playerNames: ['Mavi', 'Turuncu'],
  aiDelayMs: 450,
  ai: {
    easy: { valueWeight: 2, centerWeight: 1.5, attackBonus: 1.15, randomness: 0.5 },
    normal: { income: 3, oppIncome: 2.5, tiles: 0.6, snow: 1, defense: 0.5, homeGuard: 1.5, minGain: 0.3 },
  },

  renderMode: 'iso',   // 'iso' (izometrik) ya da 'flat' (düz kareler)
  iso: {
    tileW: 96,
    tileH: 48,
    heightPerValue: 8,
    hoverLift: 6,
    jitter: 2,         // düşük poligon dokusu için köşe kayması (piksel)
    faceShade: 0.04,   // üst yüz üçgenlerinin ton farkı
    margin: 16,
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
    legalAlpha: 0.38,
    rollAlpha: 0.16,
    hoverAlpha: 0.6,
    cutOffAlpha: 0.45,
  },
};
