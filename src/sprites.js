// Küçük çizim parçaları: çokgen, ton, fiyat etiketi, buz, parçacıklar, uçan yazılar.
// Sadece canvas'a çizer, durumu değiştirmez. Eski tarayıcılarda olmayan API kullanılmaz.
import { CONFIG } from './config.js';

export function fillPoly(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// Rengi aydınlatır (amount > 0) ya da koyulaştırır (amount < 0)
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Yuvarlak köşeli dikdörtgen yolu (ctx.roundRect her tarayıcıda yok)
function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Altı kollu küçük kar tanesi
export function snowflake(ctx, x, y, r, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.28);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.stroke();
}

// Buz: kare üst yüzüne cila, beyaz kenar ve kar tanesi. Buzlanmamışsa el değiştirme sayısı kadar küçük nokta
export function drawIce(ctx, face, cx, cy, s, flips, iced) {
  const C = CONFIG.colors;
  if (iced) {
    ctx.globalAlpha = C.iceAlpha;
    fillPoly(ctx, face, C.ice);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.snow;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    face.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    snowflake(ctx, cx, cy - 15 * s, 4 * s, C.snow);
    return;
  }
  for (let i = 0; i < flips; i++) {
    circle(ctx, cx + (i - (flips - 1) / 2) * 7 * s, cy + 13 * s, 2 * s, C.snow);
  }
}

// Fiyat etiketi: koyu hap içinde "3 ❄"
export function drawBadge(ctx, x, y, s, text, accent) {
  const fontSize = Math.max(10, 12 * s);
  ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
  const textW = ctx.measureText(text).width;
  const flake = fontSize * 0.42;
  const w = textW + flake * 2 + fontSize * 0.9;
  const h = fontSize * 1.5;
  ctx.fillStyle = 'rgba(15, 27, 51, 0.88)';
  roundedRect(ctx, x - w / 2, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const left = x - w / 2 + fontSize * 0.45;
  ctx.fillText(text, left, y + 0.5);
  snowflake(ctx, left + textW + flake + fontSize * 0.15, y, flake, '#EAF4FB');
}

export function drawParticle(ctx, x, y, s, p) {
  const t = p.t;
  const px = x + p.vx * 40 * s * t;
  const py = y + (p.vy * 40 * t + 60 * t * t) * s;
  ctx.globalAlpha = 1 - t;
  circle(ctx, px, py, (2.6 - t * 1.4) * s, p.color);
  ctx.globalAlpha = 1;
}

export function drawFloater(ctx, x, y, s, f) {
  const ease = 1 - Math.pow(1 - f.t, 3);
  ctx.globalAlpha = f.t < 0.7 ? 1 : 1 - (f.t - 0.7) / 0.3;
  ctx.font = `800 ${Math.round(18 * Math.max(s, 0.7))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(15, 27, 51, 0.9)';
  const yy = y - 30 * s * ease - 10 * s;
  ctx.strokeText(f.text, x, yy);
  ctx.fillStyle = f.color;
  ctx.fillText(f.text, x, yy);
  ctx.globalAlpha = 1;
}
