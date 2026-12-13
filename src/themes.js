// Görsel temalar: renkler, arayüz renkleri ve süsler. Oyun kurallarına dokunmaz.
// Seçilen tema CONFIG.colors ve CONFIG.playerNames içine yerinde kopyalanır (çizim modülleri aynı nesneyi okur).
import { CONFIG } from './config.js';

const STORAGE_KEY = 'kartopu-tema';

// decor: sky (day | cozy), snow (yağan kar tanesi sayısı), lights (önde ışık zinciri),
// top (sahipli karenin üstü: snowball | gift), neutralTop (cookie | plain), sides (brick | plain)
export const THEMES = {
  kartopu: {
    label: 'Kartopu',
    names: ['Mavi', 'Kırmızı'],
    font: 'system-ui, sans-serif',
    decor: { sky: 'day', snow: 40, lights: false, top: 'snowball', neutralTop: 'plain', sides: 'brick' },
    colors: {
      background: '#D4ECF8', skyTop: '#9FD3F2', skyBottom: '#EAF6FD', boardShadow: '#9CC3DB',
      neutral: { top: '#FFFFFF', left: '#D3E5F2', right: '#B2CDE1', text: '#4A7598' },
      players: [
        { top: '#3A7BD8', left: '#2C62B0', right: '#1F4A87', text: '#FFFFFF', capText: '#1F4A87' },
        { top: '#E24B40', left: '#BF3830', right: '#932A24', text: '#FFFFFF', capText: '#932A24' },
      ],
      snow: '#FFFFFF', shield: '#FFD23F', badgeBg: 'rgba(31, 59, 87, 0.9)', badgeIcon: '#FFFFFF', ink: 'rgba(31, 59, 87, 0.9)',
    },
    css: { bg: '#D4ECF8', panel: '#FFFFFF', text: '#1F3B57', muted: '#5C7F9C', soft: '#355B7C', accent: '#E24B40', accentText: '#FFFFFF', overlay: 'rgba(160, 205, 232, 0.75)' },
  },
  hediye: {
    label: 'Hediye Paketi',
    names: ['Kırmızı', 'Yeşil'],
    font: 'Georgia, "Times New Roman", serif',
    decor: { sky: 'cozy', snow: 60, lights: true, top: 'gift', neutralTop: 'cookie', sides: 'plain' },
    colors: {
      background: '#2A0E12', skyTop: '#1E080B', skyBottom: '#5A1E1F', boardShadow: '#160507',
      neutral: { top: '#C98A4B', left: '#A86D35', right: '#855226', text: '#4A260C' },
      players: [
        { top: '#C9262D', left: '#A51D23', right: '#7C141A', text: '#FFFFFF', capText: '#7C141A', ribbon: '#F2C14E' },
        { top: '#1F7D4F', left: '#17643E', right: '#104B2E', text: '#FFFFFF', capText: '#104B2E', ribbon: '#F7F1E3' },
      ],
      snow: '#FFF6E6', shield: '#F2C14E', badgeBg: 'rgba(30, 8, 11, 0.9)', badgeIcon: '#FFF3E0', ink: 'rgba(30, 8, 11, 0.9)',
    },
    css: { bg: '#2A0E12', panel: '#43181C', text: '#FFF3E0', muted: '#E3C9A8', soft: '#F1DDC2', accent: '#F2C14E', accentText: '#2A0E12', overlay: 'rgba(30, 8, 11, 0.8)' },
  },
};

export const DEFAULT_THEME = 'kartopu';
let currentKey = DEFAULT_THEME;

export const currentTheme = () => THEMES[currentKey];
export const currentThemeKey = () => currentKey;

// Hareket azaltma tercihi varsa kar yağmaz, ışıklar yanıp sönmez
export const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
export const isAnimated = () => !reducedMotion() && (currentTheme().decor.snow > 0 || currentTheme().decor.lights);

export function loadThemeKey() {
  try {
    const key = localStorage.getItem(STORAGE_KEY);
    return THEMES[key] ? key : DEFAULT_THEME;
  } catch (e) {
    return DEFAULT_THEME;
  }
}

// Temayı uygular: çizim renkleri, oyuncu adları ve CSS değişkenleri
export function applyTheme(key) {
  currentKey = THEMES[key] ? key : DEFAULT_THEME;
  const t = THEMES[currentKey];
  Object.assign(CONFIG.colors, JSON.parse(JSON.stringify(t.colors)));
  CONFIG.playerNames.splice(0, CONFIG.playerNames.length, ...t.names);
  const root = document.documentElement.style;
  for (const [name, value] of Object.entries(t.css)) root.setProperty(`--${name}`, value);
  root.setProperty('--p0', t.colors.players[0].top);
  root.setProperty('--p1', t.colors.players[1].top);
  try { localStorage.setItem(STORAGE_KEY, currentKey); } catch (e) { /* gizli sekmede kaydedilemez */ }
}
