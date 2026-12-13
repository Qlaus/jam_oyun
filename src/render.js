// İzometrik düşük poligon çizim. Durumu sadece okur, değiştirmez.
import { CONFIG } from './config.js';
import { getLegalActions, isFrozen } from './rules.js';
import { rollsFrom, hoverActionFor } from './select.js';
import { riseAmount, activeParticles, activeFloaters, activeShots, activeRings, displayValue, ghostOwner, shakeOffset } from './effects.js';
import { fillPoly, shade, drawBadge, drawParticle, drawFloater } from './sprites.js';
import { drawFlat, pickFlat, flatCenter } from './render2d.js';
import { drawBackdrop } from './scenery.js';
import { drawSides, drawTop, drawFront, drawShot, drawRing } from './decor.js';
import { currentTheme } from './themes.js';

const N = CONFIG.boardSize;
const ISO = CONFIG.iso;
const COLORS = CONFIG.colors;

// Tahtayı verilen alana sığdıran ölçek ve orijin
export function isoLayout(width, height) {
  const top = CONFIG.rollEnabled ? Math.max(CONFIG.maxValue, CONFIG.rollCap) : CONFIG.maxValue; // yuvarlanan kar kareyi yükseltir
  const maxH = top * ISO.heightPerValue + ISO.hoverLift + 20; // +20: etiketler için pay
  const natW = N * ISO.tileW;
  const below = currentTheme().decor.lights ? ISO.tileH * 0.8 : 0; // ışık zinciri için alt pay
  const natH = N * ISO.tileH + maxH + below;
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

const isHovered = (view, row, col) => !!view.hover && view.hover.row === row && view.hover.col === col;

// Karenin yüksekliği: değer + fare üstündeyse kalkma + alınma animasyonu
function tileHeight(L, state, row, col, view) {
  const index = row * N + col;
  const lift = isHovered(view, row, col) ? ISO.hoverLift : 0;
  const rise = riseAmount(index, view.now) * CONFIG.effects.riseHeight;
  return (displayValue(index, state.board[index].value, view.now) * ISO.heightPerValue + lift + rise) * L.s;
}

// Bir karenin prizma köşeleri (ekran koordinatı)
function prism(L, state, row, col, view) {
  const h = tileHeight(L, state, row, col, view);
  const x = L.ox + ((col - row) * L.tw) / 2;
  const y = L.oy + ((col + row) * L.th) / 2;
  const j = (k) => hash(state.seed, row, col, k) * ISO.jitter * L.s;
  const top = [x + j(0), y - h + j(1)];
  const right = [x + L.tw / 2 + j(2), y + L.th / 2 - h + j(3)];
  const bottom = [x + j(4), y + L.th - h + j(5)];
  const left = [x - L.tw / 2 + j(6), y + L.th / 2 - h + j(7)];
  return {
    top, right, bottom, left,
    cx: (top[0] + right[0] + bottom[0] + left[0]) / 4,
    cy: (top[1] + right[1] + bottom[1] + left[1]) / 4,
    gRight: [x + L.tw / 2, y + L.th / 2],
    gBottom: [x, y + L.th],
    gLeft: [x - L.tw / 2, y + L.th / 2],
  };
}

// Çizimde gereken türetilmiş bilgiler: yasal eylemler ve üzerine gelinen eylem
function buildContext(state, view) {
  const legal = new Map();
  let hoverAction = null;
  if (view.showLegal && !state.winner) {
    // Yuvarlama kaynağı seçiliyse sadece hedefler, değilse kare alma/saldırı vurgulanır
    const actions = view.rollFrom ? rollsFrom(state, view.rollFrom) : getLegalActions(state).filter((a) => a.type !== 'roll');
    for (const a of actions) legal.set(a.row * N + a.col, a);
    hoverAction = hoverActionFor(state, view.hover, view.rollFrom);
  }
  return { legal, hoverAction };
}

// Etiket rengi: kar yetiyorsa sıradaki oyuncunun açık tonu, yetmiyorsa soluk
export function badgeColor(state, action) {
  const affordable = action.cost <= state.players[state.turn].snow;
  return affordable ? shade(COLORS.players[state.turn].top, 0.4) : '#7F98AD';
}

function drawTile(ctx, L, state, row, col, view, C) {
  const index = row * N + col;
  const real = state.board[index];
  const owner = ghostOwner(index, real.owner, view.now); // top çarpana kadar eski sahibi
  const tile = owner === real.owner ? real : { ...real, owner, shield: false };
  const isHover = isHovered(view, row, col);
  const legal = C.legal.has(index);
  const p = prism(L, state, row, col, view);
  const pal = tile.owner === -1 ? COLORS.neutral : COLORS.players[tile.owner];
  const topFace = [p.top, p.right, p.bottom, p.left];
  // Yan yüzler: sol orta ton, sağ koyu ton
  fillPoly(ctx, [p.left, p.bottom, p.gBottom, p.gLeft], pal.left);
  fillPoly(ctx, [p.bottom, p.right, p.gRight, p.gBottom], pal.right);
  drawSides(ctx, p, L.s);
  // Üst yüz: iki üçgen, biri biraz açık biri biraz koyu (düşük poligon hissi)
  fillPoly(ctx, topFace, pal.top);
  fillPoly(ctx, [p.top, p.bottom, p.left], shade(pal.top, ISO.faceShade));
  fillPoly(ctx, [p.top, p.right, p.bottom], shade(pal.top, -ISO.faceShade));
  // Donmuş sınır (ayar açıksa): gelir getirmeyen kare soluk görünür
  if (isFrozen(state, index)) {
    ctx.globalAlpha = COLORS.frozenAlpha;
    fillPoly(ctx, [p.top, p.right, p.gRight, p.gBottom, p.gLeft, p.left], COLORS.background);
    ctx.globalAlpha = 1;
  }
  // Tema süsü (kar kapağı, kartopu, hediye...); sayının yerini ve rengini verir
  const label = drawTop(ctx, p, tile, index, pal, L.s, L.tw);
  // Taze kar kalkanı: saldırıyla yeni alınmış, rakip bu tur dokunamaz (iç çerçeve)
  if (tile.shield) strokeInset(ctx, p, L.s);
  // Yuvarlama kaynağı: seçilen kendi karen açık renkle boyanır
  if (view.rollFrom && view.rollFrom.row === row && view.rollFrom.col === col) {
    ctx.globalAlpha = COLORS.hoverAlpha;
    fillPoly(ctx, topFace, COLORS.shield);
    ctx.globalAlpha = 1;
  }
  // Yasal hamle vurgusu: sıradaki oyuncunun rengiyle hafif boya
  if (legal) {
    ctx.globalAlpha = isHover ? COLORS.hoverAlpha : COLORS.legalAlpha;
    fillPoly(ctx, topFace, COLORS.players[state.turn].top);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = legal && tile.owner === -1 ? COLORS.players[state.turn].left : label.color;
  ctx.font = `bold ${Math.round(16 * L.s)}px ${currentTheme().font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.round(displayValue(index, tile.value, view.now))), label.x, label.y);
  return p;
}

// Üst yüzün içine küçültülmüş elmas çerçeve (kalkan işareti)
function strokeInset(ctx, p, s) {
  const k = ISO.shieldInset;
  const pts = [p.top, p.right, p.bottom, p.left].map(([x, y]) => [p.cx + (x - p.cx) * k, p.cy + (y - p.cy) * k]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.strokeStyle = COLORS.shield;
  ctx.lineWidth = 2 * s;
  ctx.stroke();
}

// Etiket yazısı: yuvarlamada taşınan kar, diğerlerinde fiyat
export const badgeText = (action) => (action.type === 'roll' ? `+${action.amount}` : String(action.cost));

function drawIso(ctx, state, view, C) {
  const L = isoLayout(view.width, view.height);
  const pad = 6 * L.s;
  fillPoly(ctx, [
    [L.ox, L.oy - pad],
    [L.ox + (N * L.tw) / 2 + pad * 2, L.oy + (N * L.th) / 2],
    [L.ox, L.oy + N * L.th + pad],
    [L.ox - (N * L.tw) / 2 - pad * 2, L.oy + (N * L.th) / 2],
  ], COLORS.boardShadow);
  const centers = new Array(N * N);
  // Arkadan öne: row + col artan
  for (let sum = 0; sum <= 2 * (N - 1); sum++) {
    for (let row = 0; row < N; row++) {
      const col = sum - row;
      if (col >= 0 && col < N) centers[row * N + col] = drawTile(ctx, L, state, row, col, view, C);
    }
  }
  drawFront(ctx, view, L, N);
  // Fiyat etiketleri en üstte: yasal kareler ve üzerine gelinen kare (kar yetmese de)
  const badgeAt = (index, action) => {
    const p = centers[index];
    if (action.type === 'start') return; // başlangıç seçimi bedava, etiket yok
    drawBadge(ctx, p.cx, p.cy - L.th * 0.62, L.s, badgeText(action), badgeColor(state, action));
  };
  C.legal.forEach((a, index) => badgeAt(index, a));
  if (C.hoverAction) badgeAt(C.hoverAction.row * N + C.hoverAction.col, C.hoverAction);
  drawEffects(ctx, view, L.s, (i) => [centers[i].cx, centers[i].cy], L.tw);
}

function drawEffects(ctx, view, s, centerOf, tw) {
  for (const r of activeRings(view.now)) drawRing(ctx, r, centerOf(r.index), tw);
  for (const sh of activeShots(view.now)) drawShot(ctx, sh, sh.from === null ? null : centerOf(sh.from), centerOf(sh.to), s, tw);
  for (const p of activeParticles(view.now)) {
    const [x, y] = centerOf(p.index);
    drawParticle(ctx, x, y, s, p);
  }
  for (const f of activeFloaters(view.now)) {
    const [x, y] = centerOf(f.index);
    drawFloater(ctx, x, y, s, f);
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
      const h = tileHeight(L, state, row, col, view);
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
  drawBackdrop(ctx, view);
  const [dx, dy] = shakeOffset(view.now); // saldırıda tahta sarsılır
  ctx.save();
  ctx.translate(dx, dy);
  const C = buildContext(state, view);
  if (CONFIG.renderMode === 'flat') {
    drawFlat(ctx, state, view, C);
    drawEffects(ctx, view, 1, (i) => flatCenter(view, i), 60);
  } else {
    drawIso(ctx, state, view, C);
  }
  ctx.restore();
}

export function pick(x, y, state, view) {
  return CONFIG.renderMode === 'flat' ? pickFlat(x, y, view) : pickIso(x, y, state, view);
}
