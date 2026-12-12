// Küçük çizim parçaları: çokgen, ton, kardan adam, bayrak, fiyat etiketi, parçacıklar.
// Sadece canvas'a çizer, durumu değiştirmez.
import { CONFIG } from './config.js';

const COLORS = CONFIG.colors;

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
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// Kardan adam: tabanı (x, y) noktasında, s ölçeğinde
export function drawSnowman(ctx, x, y, s) {
  const shadow = 'rgba(15, 27, 51, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y, 7 * s, 3 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = shadow;
  ctx.fill();
  circle(ctx, x, y - 6 * s, 6.5 * s, '#FFFFFF');
  circle(ctx, x, y - 15 * s, 4.8 * s, '#FFFFFF');
  circle(ctx, x + 1.5 * s, y - 16 * s, 1.6 * s, shadow); // hafif gölge, hacim hissi
  circle(ctx, x - 1.8 * s, y - 16 * s, 0.8 * s, '#0F1B33');
  circle(ctx, x + 1.2 * s, y - 16 * s, 0.8 * s, '#0F1B33');
  fillPoly(ctx, [[x, y - 14.8 * s], [x + 4.5 * s, y - 14 * s], [x, y - 13.4 * s]], COLORS.players[1].top);
  ctx.fillStyle = '#0F1B33';
  ctx.fillRect(x - 4.5 * s, y - 20.5 * s, 9 * s, 1.6 * s); // şapka kenarı
  ctx.fillRect(x - 3 * s, y - 26 * s, 6 * s, 5.6 * s);    // şapka
}

// Kale bayrağı: direk tabanı (x, y)
export function drawFlag(ctx, x, y, s, color) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 0.9 * s, y - 30 * s, 1.8 * s, 30 * s);
  fillPoly(ctx, [[x + 0.9 * s, y - 30 * s], [x + 15 * s, y - 25 * s], [x + 0.9 * s, y - 20 * s]], '#FFFFFF');
  fillPoly(ctx, [[x + 0.9 * s, y - 28.4 * s], [x + 12 * s, y - 25 * s], [x + 0.9 * s, y - 21.6 * s]], color);
}

// Altı kollu küçük kar tanesi
function snowflake(ctx, x, y, r, color) {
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

// Yuvarlak köşeli dikdörtgen yolu (eski tarayıcılarda ctx.roundRect yok)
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
  const ease = 1 - (1 - f.t) ** 3;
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
