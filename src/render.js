// İzometrik düşük poligon çizim. Durumu sadece okur, değiştirmez.
import { CONFIG } from './config.js';
import { getLegalActions } from './rules.js';
import { drawFlat, pickFlat } from './render2d.js';

const N = CONFIG.boardSize;
const ISO = CONFIG.iso;
const COLORS = CONFIG.colors;

// Tahtayı verilen alana sığdıran ölçek ve orijin
export function isoLayout(width, height) {
  const maxH = CONFIG.maxValue * ISO.heightPerValue + ISO.hoverLift;
  const natW = N * ISO.tileW;
  const natH = N * ISO.tileH + maxH;
  const s = Math.max(0.1, Math.min(
    (width - 2 * ISO.margin) / natW,
    (height - 2 * ISO.margin) / natH,
    ISO.maxScale,
  ));
  return { s, tw: ISO.tileW * s, th: ISO.tileH * s, ox: width / 2, oy: (height - natH * s) / 2 + maxH * s };
}

// (seed, satır, sütun, k) için sabit sözde rastgele sayı [-1, 1]; kare titremez
function hash(seed, row, col, k) {
  let h = (seed ^ Math.imul(row + 1, 73856093) ^ Math.imul(col + 1, 19349663) ^ Math.imul(k + 1, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

// Rengi aydınlatır (amount > 0) ya da koyulaştırır (amount < 0)
function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// Bir karenin prizma köşeleri (ekran koordinatı)
function prism(L, state, row, col, lifted) {
  const tile = state.board[row * N + col];
  const h = (tile.value * ISO.heightPerValue + (lifted ? ISO.hoverLift : 0)) * L.s;
  const x = L.ox + ((col - row) * L.tw) / 2;
  const y = L.oy + ((col + row) * L.th) / 2;
  const j = (k) => hash(state.seed, row, col, k) * ISO.jitter * L.s;
  return {
    tile, x, y, h,
    top: [x + j(0), y - h + j(1)],
    right: [x + L.tw / 2 + j(2), y + L.th / 2 - h + j(3)],
    bottom: [x + j(4), y + L.th - h + j(5)],
    left: [x - L.tw / 2 + j(6), y + L.th / 2 - h + j(7)],
    gRight: [x + L.tw / 2, y + L.th / 2],
    gBottom: [x, y + L.th],
    gLeft: [x - L.tw / 2, y + L.th / 2],
  };
}

function fillPoly(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function paletteFor(owner) {
  return owner === -1 ? COLORS.neutral : COLORS.players[owner];
}

function drawTile(ctx, L, state, row, col, view, legal) {
  const isHover = view.hover && view.hover.row === row && view.hover.col === col;
  const action = legal.get(row * N + col);
  const p = prism(L, state, row, col, isHover);
  const pal = paletteFor(p.tile.owner);
  // Yan yüzler: sol orta ton, sağ koyu ton
  fillPoly(ctx, [p.left, p.bottom, p.gBottom, p.gLeft], pal.left);
  fillPoly(ctx, [p.bottom, p.right, p.gRight, p.gBottom], pal.right);
  // Üst yüz: iki üçgen, biri biraz açık biri biraz koyu (düşük poligon hissi)
  fillPoly(ctx, [p.top, p.right, p.bottom, p.left], pal.top);
  fillPoly(ctx, [p.top, p.bottom, p.left], shade(pal.top, ISO.faceShade));
  fillPoly(ctx, [p.top, p.right, p.bottom], shade(pal.top, -ISO.faceShade));
  // Yasal hamle vurgusu: sıradaki oyuncunun rengiyle hafif boya
  if (action) {
    ctx.globalAlpha = isHover ? COLORS.hoverAlpha : COLORS.legalAlpha;
    fillPoly(ctx, [p.top, p.right, p.bottom, p.left], COLORS.players[state.turn].top);
    ctx.globalAlpha = 1;
  }
  // Kar değeri üst yüzün ortasında
  const cx = (p.top[0] + p.right[0] + p.bottom[0] + p.left[0]) / 4;
  const cy = (p.top[1] + p.right[1] + p.bottom[1] + p.left[1]) / 4;
  ctx.fillStyle = action && p.tile.owner === -1 ? COLORS.players[state.turn].left : pal.text;
  ctx.font = `bold ${Math.round(16 * L.s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.tile.value), cx, cy);
}

// Yasal eylemleri kare indeksine göre eşler (vurgu için)
function legalMap(state, view) {
  const map = new Map();
  if (!view.showLegal || state.winner) return map;
  for (const a of getLegalActions(state)) map.set(a.row * N + a.col, a);
  return map;
}

function drawIso(ctx, state, view) {
  const L = isoLayout(view.width, view.height);
  const legal = legalMap(state, view);
  // Tahtanın altına koyu bir gölge elması
  const pad = 6 * L.s;
  fillPoly(ctx, [
    [L.ox, L.oy - pad],
    [L.ox + (N * L.tw) / 2 + pad * 2, L.oy + (N * L.th) / 2],
    [L.ox, L.oy + N * L.th + pad],
    [L.ox - (N * L.tw) / 2 - pad * 2, L.oy + (N * L.th) / 2],
  ], COLORS.boardShadow);
  // Arkadan öne: row + col artan
  for (let sum = 0; sum <= 2 * (N - 1); sum++) {
    for (let row = 0; row < N; row++) {
      const col = sum - row;
      if (col >= 0 && col < N) drawTile(ctx, L, state, row, col, view, legal);
    }
  }
}

// Noktanın dışbükey çokgenin içinde olup olmadığı
function insideConvex(points, x, y) {
  let sign = 0;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (cross !== 0) {
      if (sign === 0) sign = Math.sign(cross);
      else if (Math.sign(cross) !== sign) return false;
    }
  }
  return true;
}

// Ekran noktasından kareyi bulur: önden arkaya prizmalara çarpma testi
function pickIso(x, y, state, view) {
  const L = isoLayout(view.width, view.height);
  for (let sum = 2 * (N - 1); sum >= 0; sum--) {
    for (let row = 0; row < N; row++) {
      const col = sum - row;
      if (col < 0 || col >= N) continue;
      const lifted = view.hover && view.hover.row === row && view.hover.col === col;
      const tile = state.board[row * N + col];
      const h = (tile.value * ISO.heightPerValue + (lifted ? ISO.hoverLift : 0)) * L.s;
      const px = L.ox + ((col - row) * L.tw) / 2;
      const py = L.oy + ((col + row) * L.th) / 2;
      const outline = [
        [px, py - h], [px + L.tw / 2, py + L.th / 2 - h], [px + L.tw / 2, py + L.th / 2],
        [px, py + L.th], [px - L.tw / 2, py + L.th / 2], [px - L.tw / 2, py + L.th / 2 - h],
      ];
      if (insideConvex(outline, x, y)) return { row, col };
    }
  }
  return null;
}

// Dışarıya açık arayüz: config'teki renderMode'a göre çizer ve kare bulur
export function draw(ctx, state, view) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, view.width, view.height);
  if (CONFIG.renderMode === 'flat') drawFlat(ctx, state, view, legalMap(state, view));
  else drawIso(ctx, state, view);
}

export function pick(x, y, state, view) {
  return CONFIG.renderMode === 'flat' ? pickFlat(x, y, view) : pickIso(x, y, state, view);
}
