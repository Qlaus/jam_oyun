// Tema süsleri: ışık zinciri, öndeki kar, kare üstleri (kartopu, hediye, kurabiye).
// Sadece canvas'a çizer; oyun durumunu okur, değiştirmez.
import { CONFIG } from './config.js';
import { currentTheme } from './themes.js';
import { rand, time, disc, snowfall } from './scenery.js';
import { fillPoly, shade } from './sprites.js';

const C = CONFIG.colors;
const TAU = Math.PI * 2;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const inset = (p, k) => [p.top, p.right, p.bottom, p.left].map((q) => [p.cx + (q[0] - p.cx) * k, p.cy + (q[1] - p.cy) * k]);


// Önde: ışık zinciri tahtanın ön kenarlarına sarkar, birkaç kar tanesi karelerin önünden geçer
export function drawFront(ctx, view, L, N) {
  const d = currentTheme().decor;
  if (d.lights) {
    const t = time(view);
    const pts = [[L.ox - (N * L.tw) / 2, L.oy + (N * L.th) / 2], [L.ox, L.oy + N * L.th], [L.ox + (N * L.tw) / 2, L.oy + (N * L.th) / 2]];
    const bulbs = ['#FF4D4D', '#FFD23F', '#4CD97B', '#5AB0FF'];
    ctx.strokeStyle = '#1B2A1F';
    ctx.lineWidth = Math.max(1, 1.5 * L.s);
    let k = 0;
    for (let e = 0; e < 2; e++) {
      for (let i = 0; i < N; i++) {
        const a = mix(pts[e], pts[e + 1], i / N), b = mix(pts[e], pts[e + 1], (i + 1) / N);
        const sag = L.th * 0.45;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, b[0], b[1]);
        ctx.stroke();
        const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2 + sag + 4 * L.s;
        const on = 0.55 + 0.45 * Math.sin(t / 380 + k * 1.9);
        const color = bulbs[k % 4];
        ctx.globalAlpha = 0.35 * on;
        disc(ctx, x, y, 9 * L.s, color);
        ctx.globalAlpha = 0.6 + 0.4 * on;
        disc(ctx, x, y, 3.6 * L.s, color);
        ctx.globalAlpha = 1;
        k++;
      }
    }
  }
  if (d.snow) snowfall(ctx, view, Math.round(d.snow / 4), 50, 0.7);
}

// Yan yüzler: kar kalesi tuğlaları
export function drawSides(ctx, p, s) {
  if (currentTheme().decor.sides !== 'brick') return;
  const h = p.gBottom[1] - p.bottom[1];
  const step = CONFIG.iso.heightPerValue * s;
  ctx.strokeStyle = 'rgba(20, 50, 80, 0.18)';
  ctx.lineWidth = Math.max(1, s);
  ctx.beginPath();
  for (const [a, b] of [[p.gLeft, p.gBottom], [p.gBottom, p.gRight]]) {
    for (let k = 1; k * step < h; k++) {
      ctx.moveTo(a[0], a[1] - k * step);
      ctx.lineTo(b[0], b[1] - k * step);
    }
    for (let k = 0; k * step < h; k++) {
      const fracs = k % 2 ? [0.25, 0.75] : [0.5];
      for (const f of fracs) {
        const m = mix(a, b, f), top = Math.min(h, (k + 1) * step);
        ctx.moveTo(m[0], m[1] - k * step);
        ctx.lineTo(m[0], m[1] - top);
      }
    }
  }
  ctx.stroke();
}

// Kare üstü süsü; sayının yerini ve rengini döndürür
export function drawTop(ctx, p, tile, index, pal, s, tw) {
  const d = currentTheme().decor;
  const owned = tile.owner >= 0;
  if (!owned && d.neutralTop === 'cookie') return cookie(ctx, p, index, pal, s);
  if (!owned) return { x: p.cx, y: p.cy, color: pal.text };
  if (d.top === 'snowball') return snowball(ctx, p, tile, pal, s, tw);
  return gift(ctx, p, pal, s, tw);
}

// Kartopu: değeri büyüdükçe top da büyür; üstünde takım renginde bere
function snowball(ctx, p, tile, pal, s, tw) {
  const r = tw * (0.12 + 0.018 * Math.min(tile.value, CONFIG.rollCap));
  const x = p.cx, y = p.cy - r * 0.55;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(x, p.cy + r * 0.25, r * 1.05, r * 0.45, 0, 0, TAU);
  ctx.fillStyle = pal.right;
  ctx.fill();
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(1, '#C7DDEE');
  disc(ctx, x, y, r, g);
  ctx.beginPath();
  ctx.arc(x, y - r * 0.55, r * 0.62, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = pal.top;
  ctx.fill();
  fillPoly(ctx, [[x - r * 0.68, y - r * 0.6], [x + r * 0.68, y - r * 0.6], [x + r * 0.68, y - r * 0.4], [x - r * 0.68, y - r * 0.4]], pal.left);
  disc(ctx, x, y - r * 1.2, r * 0.2, '#FFFFFF');
  return { x, y: y + r * 0.18, color: pal.capText };
}

// Hediye paketi: çapraz kurdele, yanlarda dikey şerit ve ortada fiyonk
function gift(ctx, p, pal, s, tw) {
  const rib = pal.ribbon;
  const w = 0.12;
  const band = (a1, a2, b1, b2) => fillPoly(ctx, [mix(a1, a2, 0.5 - w), mix(a1, a2, 0.5 + w), mix(b1, b2, 0.5 + w), mix(b1, b2, 0.5 - w)], rib);
  band(p.top, p.left, p.right, p.bottom);
  band(p.top, p.right, p.left, p.bottom);
  fillPoly(ctx, [mix(p.left, p.bottom, 0.5 - w), mix(p.left, p.bottom, 0.5 + w), mix(p.gLeft, p.gBottom, 0.5 + w), mix(p.gLeft, p.gBottom, 0.5 - w)], shade(rib, -0.12));
  fillPoly(ctx, [mix(p.bottom, p.right, 0.5 - w), mix(p.bottom, p.right, 0.5 + w), mix(p.gBottom, p.gRight, 0.5 + w), mix(p.gBottom, p.gRight, 0.5 - w)], shade(rib, -0.25));
  const r = tw * 0.1;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(p.cx + dir * r * 0.9, p.cy - r * 0.55, r * 0.85, r * 0.5, dir * 0.5, 0, TAU);
    ctx.fillStyle = shade(rib, -0.08);
    ctx.fill();
  }
  disc(ctx, p.cx, p.cy, r * 0.85, rib);
  return { x: p.cx, y: p.cy + 0.5, color: pal.capText };
}

// Zencefilli kurabiye: dalgalı beyaz krema kenarı ve renkli şekerler
function cookie(ctx, p, index, pal, s) {
  const q = inset(p, 0.82);
  ctx.strokeStyle = '#FFF7EC';
  ctx.lineWidth = Math.max(1.2, 2.2 * s);
  ctx.beginPath();
  for (let e = 0; e < 4; e++) {
    for (let i = 0; i <= 8; i++) {
      const m = mix(q[e], q[(e + 1) % 4], i / 8);
      const wave = (i % 2 ? 1.6 : -1.6) * s;
      if (e === 0 && i === 0) ctx.moveTo(m[0], m[1] + wave); else ctx.lineTo(m[0], m[1] + wave);
    }
  }
  ctx.closePath();
  ctx.stroke();
  const sprinkles = ['#E0463C', '#3FA36B', '#F2C14E'];
  for (let i = 0; i < 3; i++) {
    const m = mix(q[(index + i) % 4], [p.cx, p.cy], 0.45 + rand(index, i) * 0.15);
    disc(ctx, m[0], m[1], 1.6 * s, sprinkles[i]);
  }
  return { x: p.cx, y: p.cy, color: pal.text };
}

// Atışın t anındaki yeri: komşudan kavisli atış, gökten düşüş ya da yerde yuvarlanma
function shotPos(shot, t, a, b, tw, s) {
  if (shot.kind === 'drop') return [b[0], b[1] - (1 - t * t) * 320 * s];
  const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
  return shot.kind === 'roll' ? [x, y] : [x, y - Math.sin(t * Math.PI) * tw * 0.7];
}

function ballShape(ctx, x, y, r, spin) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(1, '#BFD6EA');
  disc(ctx, x, y, r, g);
  ctx.strokeStyle = 'rgba(90, 130, 170, 0.45)';
  ctx.lineWidth = Math.max(1, r * 0.15);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, spin, spin + 1.6);
  ctx.stroke();
}

function giftShape(ctx, x, y, r, spin, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = pal.top;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.fillStyle = pal.ribbon || '#F2C14E';
  ctx.fillRect(-r * 0.2, -r, r * 0.4, 2 * r);
  ctx.fillRect(-r, -r * 0.2, 2 * r, r * 0.4);
  ctx.restore();
}

// Uçan top: Kartopu temasında kartopu, Hediye temasında dönen paket; yuvarlanan top yolda büyür
export function drawShot(ctx, shot, a, b, s, tw) {
  const t = shot.t;
  const r = tw * (shot.big ? 0.2 : 0.15) * (shot.kind === 'roll' ? 0.8 + 0.6 * t : 1);
  const ground = shot.kind === 'drop' ? b : mix(a, b, t);
  ctx.globalAlpha = 0.25 * (shot.kind === 'drop' ? t : 1);
  ctx.beginPath();
  ctx.ellipse(ground[0], ground[1], r, r * 0.45, 0, 0, TAU);
  ctx.fillStyle = '#000000';
  ctx.fill();
  // İz: arkada sönen küçük kar topakları
  for (let k = 3; k >= 1; k--) {
    const tt = t - k * 0.07;
    if (tt <= 0 || shot.kind === 'roll') continue;
    const [px, py] = shotPos(shot, tt, a, b, tw, s);
    ctx.globalAlpha = 0.5 - k * 0.12;
    disc(ctx, px, py - r * 0.5, r * (1 - k * 0.2), C.snow);
  }
  ctx.globalAlpha = 1;
  const [x, y] = shotPos(shot, t, a, b, tw, s);
  const spin = t * (shot.kind === 'roll' ? 9 : 5);
  if (currentTheme().decor.top === 'gift' && shot.kind !== 'roll') giftShape(ctx, x, y - r * 0.5, r * 0.85, spin, C.players[shot.player]);
  else ballShape(ctx, x, y - r * 0.6, r, spin);
}

// Çarpma halkası: karenin üstünde genişleyip sönen elips
export function drawRing(ctx, ring, c, tw) {
  const rx = tw * (0.12 + 0.42 * ring.t);
  ctx.globalAlpha = 1 - ring.t;
  ctx.strokeStyle = ring.color;
  ctx.lineWidth = Math.max(1.5, tw * 0.035 * (1 - ring.t));
  ctx.beginPath();
  ctx.ellipse(c[0], c[1], rx, rx * 0.5, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = C.snow;
  ctx.beginPath();
  ctx.ellipse(c[0], c[1], rx * 0.7, rx * 0.35, 0, 0, TAU);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
