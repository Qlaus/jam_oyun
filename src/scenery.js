// Tema sahnesi: gökyüzü, ay, tepeler, ağaçlar, kardan adam, Noel topları ve yağan kar.
// Sadece canvas'a çizer, oyun durumuna dokunmaz.
import { CONFIG } from './config.js';
import { currentTheme, isAnimated } from './themes.js';
import { fillPoly } from './sprites.js';

const C = CONFIG.colors;
const TAU = Math.PI * 2;
export const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const time = (view) => (isAnimated() ? view.now : 0);

export function disc(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

// Yağan kar: her tane sabit bir yoldan düşer, sağa sola salınır
export function snowfall(ctx, view, count, seed, alpha) {
  const t = time(view) / 1000;
  const W = view.width, H = view.height + 20;
  ctx.fillStyle = C.snow;
  for (let i = 0; i < count; i++) {
    const speed = 18 + rand(i, seed) * 30;
    const y = ((rand(i, seed + 1) * H + t * speed) % H) - 10;
    const x = (rand(i, seed + 2) * W + Math.sin(t * 0.8 + i) * 12 + W) % W;
    ctx.globalAlpha = alpha * (0.5 + rand(i, seed + 3) * 0.5);
    disc(ctx, x, y, 1 + rand(i, seed + 4) * 2.2, C.snow);
  }
  ctx.globalAlpha = 1;
}

// Karlı çam ağacı
function tree(ctx, x, y, s, dark) {
  fillPoly(ctx, [[x - 3 * s, y], [x + 3 * s, y], [x + 3 * s, y - 10 * s], [x - 3 * s, y - 10 * s]], '#5B4030');
  for (let k = 0; k < 3; k++) {
    const top = y - 46 * s + k * 13 * s, w = (14 + k * 6) * s;
    fillPoly(ctx, [[x, top], [x + w, top + 22 * s], [x - w, top + 22 * s]], dark ? '#1C3B33' : '#2E6B4F');
    fillPoly(ctx, [[x, top], [x + w * 0.45, top + 9 * s], [x - w * 0.45, top + 9 * s]], C.snow);
  }
}

function snowman(ctx, x, y, s) {
  disc(ctx, x, y - 16 * s, 16 * s, '#FFFFFF');
  disc(ctx, x, y - 40 * s, 11 * s, '#FFFFFF');
  fillPoly(ctx, [[x, y - 41 * s], [x + 12 * s, y - 39 * s], [x, y - 37 * s]], '#F08A24');
  disc(ctx, x - 4 * s, y - 44 * s, 1.6 * s, '#1F2A36');
  disc(ctx, x + 3 * s, y - 44 * s, 1.6 * s, '#1F2A36');
  fillPoly(ctx, [[x - 11 * s, y - 32 * s], [x + 11 * s, y - 32 * s], [x + 10 * s, y - 28 * s], [x - 10 * s, y - 28 * s]], C.players[1].top);
  fillPoly(ctx, [[x + 4 * s, y - 30 * s], [x + 9 * s, y - 30 * s], [x + 11 * s, y - 18 * s], [x + 6 * s, y - 18 * s]], C.players[1].left);
}

// Arka plan: gökyüzü ve temaya göre ay, tepeler, ağaçlar ya da sıcak ışık topları
export function drawBackdrop(ctx, view) {
  const d = currentTheme().decor;
  const W = view.width, H = view.height, s = Math.max(0.6, Math.min(W, H) / 700);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(1, C.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const t = time(view) / 1000;
  if (d.sky === 'night') {
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.7 + i * 2.3)) * rand(i, 9);
      disc(ctx, rand(i, 7) * W, rand(i, 8) * H * 0.7, 0.6 + rand(i, 10), '#FFFFFF');
    }
    ctx.globalAlpha = 1;
    disc(ctx, W - 70 * s, 70 * s, 28 * s, '#FFF6D8');
    disc(ctx, W - 58 * s, 62 * s, 25 * s, C.skyTop);
    [[0.05, 1.1], [0.12, 0.8], [0.9, 1.2], [0.96, 0.85]].forEach(([fx, k]) => tree(ctx, fx * W, H - 6 * s, k * s * 1.4, true));
  } else if (d.sky === 'day') {
    disc(ctx, W * 0.15, H * 0.14, 34 * s, 'rgba(255, 250, 225, 0.9)');
    ctx.fillStyle = '#F4FAFE';
    ctx.beginPath();
    ctx.ellipse(W * 0.15, H * 1.02, W * 0.45, H * 0.32, 0, 0, TAU);
    ctx.ellipse(W * 0.88, H * 1.05, W * 0.4, H * 0.36, 0, 0, TAU);
    ctx.fill();
    [[0.04, 1.2], [0.11, 0.9], [0.92, 1.3], [0.97, 0.9]].forEach(([fx, k]) => tree(ctx, fx * W, H - 30 * s, k * s * 1.4, false));
    snowman(ctx, W * 0.2, H - 14 * s, s * 1.3);
  } else if (d.sky === 'cozy') {
    const glow = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W, H) * 0.7);
    glow.addColorStop(0, 'rgba(255, 150, 70, 0.28)');
    glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    const bokeh = ['#F2C14E', '#E0463C', '#3FA36B', '#FFE7B0'];
    for (let i = 0; i < 22; i++) {
      ctx.globalAlpha = 0.08 + 0.07 * Math.sin(t * 0.6 + i);
      disc(ctx, rand(i, 3) * W, rand(i, 4) * H, (14 + rand(i, 5) * 34) * s, bokeh[i % 4]);
    }
    ctx.globalAlpha = 1;
    ornaments(ctx, W, s, t);
  }
  if (d.snow) snowfall(ctx, view, d.snow, 1, 0.85);
}

// Üstten iple sarkan Noel topları (hafifçe sallanır)
function ornaments(ctx, W, s, t) {
  const colors = [C.players[0].top, '#F2C14E', C.players[1].top, '#D9D9E6'];
  for (let i = 0; i < 7; i++) {
    const x = W * (0.06 + i * 0.148) + Math.sin(t * 1.2 + i) * 3 * s;
    const len = (30 + rand(i, 2) * 60) * s;
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W * (0.06 + i * 0.148), 0);
    ctx.lineTo(x, len);
    ctx.stroke();
    disc(ctx, x, len + 9 * s, 9 * s, colors[i % 4]);
    disc(ctx, x - 3 * s, len + 6 * s, 2.5 * s, 'rgba(255, 255, 255, 0.7)');
  }
}
