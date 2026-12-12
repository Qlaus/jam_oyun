// İzometrik düşük poligon çizim. Durumu sadece okur, değiştirmez.
import { CONFIG } from './config.js';
import { getLegalActions, actionAt } from './rules.js';
import { N, suppliedSet, homeOwnerOf } from './board.js';
import { riseAmount, activeParticles, activeFloaters } from './effects.js';
import {
  fillPoly, shade, drawSnowman, drawFlag, drawBadge, drawParticle, drawFloater,
} from './sprites.js';
import { drawFlat, pickFlat, flatCenter } from './render2d.js';

const ISO = CONFIG.iso;
const COLORS = CONFIG.colors;

// Tahtayı verilen alana sığdıran ölçek ve orijin
export function isoLayout(width, height) {
  const maxH = CONFIG.maxValue * ISO.heightPerValue + ISO.hoverLift;
  const natW = N * ISO.tileW;
  const natH = N * ISO.tileH + maxH + 30; // +30: bayrak ve kardan adamlar için pay
  const s = Math.max(0.1, Math.min(
    (width - 2 * ISO.margin) / natW,
    (height - 2 * ISO.margin) / natH,
    ISO.maxScale,
  ));
  return { s, tw: ISO.tileW * s, th: ISO.tileH * s, ox: width / 2, oy: (height - natH * s) / 2 + (maxH + 30) * s };
}

// (seed, satır, sütun, k) için sabit sözde rastgele sayı [-1, 1]; kare titremez
function hash(seed, row, col, k) {
  let h = (seed ^ Math.imul(row + 1, 73856093) ^ Math.imul(col + 1, 19349663) ^ Math.imul(k + 1, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

const isHovered = (view, row, col) => view.hover && view.hover.row === row && view.hover.col === col;

function tileHeight(L, state, row, col, view) {
  const index = row * N + col;
  const lift = isHovered(view, row, col) ? ISO.hoverLift : 0;
  const rise = riseAmount(index, view.now) * CONFIG.effects.riseHeight;
  return (state.board[index].value * ISO.heightPerValue + lift + rise) * L.s;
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

// Çizimde gereken türetilmiş bilgiler: yasal eylemler, üzerine gelinen eylem, ikmal hatları
export function buildContext(state, view) {
  const legal = new Map();
  const preview = new Set();
  let hoverAction = null;
  if (view.showLegal && !state.winner) {
    for (const a of getLegalActions(state)) legal.set(a.row * N + a.col, a);
    if (view.hover) hoverAction = actionAt(state, view.hover.row, view.hover.col);
    if (hoverAction && hoverAction.type === 'roll') hoverAction.path.forEach((i) => preview.add(i));
  }
  return { legal, preview, hoverAction, supplied: [suppliedSet(state, 0), suppliedSet(state, 1)] };
}

function highlightAlpha(index, isHover, C) {
  if (C.preview.has(index)) return COLORS.hoverAlpha;
  const a = C.legal.get(index);
  if (!a || a.type === 'build') return 0;
  if (isHover) return COLORS.hoverAlpha;
  return a.type === 'roll' ? COLORS.rollAlpha : COLORS.legalAlpha;
}

function drawTile(ctx, L, state, row, col, view, C) {
  const index = row * N + col;
  const tile = state.board[index];
  const p = prism(L, state, row, col, view);
  const pal = tile.owner === -1 ? COLORS.neutral : COLORS.players[tile.owner];
  const topFace = [p.top, p.right, p.bottom, p.left];
  // Yan yüzler: sol orta ton, sağ koyu ton
  fillPoly(ctx, [p.left, p.bottom, p.gBottom, p.gLeft], pal.left);
  fillPoly(ctx, [p.bottom, p.right, p.gRight, p.gBottom], pal.right);
  // Üst yüz: iki üçgen, biri biraz açık biri biraz koyu (düşük poligon hissi)
  fillPoly(ctx, topFace, pal.top);
  fillPoly(ctx, [p.top, p.bottom, p.left], shade(pal.top, ISO.faceShade));
  fillPoly(ctx, [p.top, p.right, p.bottom], shade(pal.top, -ISO.faceShade));
  // Kaleye bağlı olmayan kareler soluk görünür (gelir getirmez)
  if (tile.owner !== -1 && !C.supplied[tile.owner].has(index)) {
    ctx.globalAlpha = COLORS.cutOffAlpha;
    fillPoly(ctx, [p.top, p.right, p.gRight, p.gBottom, p.gLeft, p.left], COLORS.background);
    ctx.globalAlpha = 1;
  }
  const alpha = highlightAlpha(index, isHovered(view, row, col), C);
  if (alpha > 0) {
    ctx.globalAlpha = alpha;
    fillPoly(ctx, topFace, COLORS.players[state.turn].top);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = alpha > 0 && tile.owner === -1 ? COLORS.players[state.turn].left : pal.text;
  ctx.font = `bold ${Math.round(16 * L.s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(tile.value), p.cx, p.cy);
  const home = homeOwnerOf(index);
  if (home !== -1) drawFlag(ctx, p.cx - L.tw * 0.2, p.cy + L.th * 0.02, L.s, COLORS.players[home].top);
  if (tile.snowman >= 1) drawSnowman(ctx, p.cx + L.tw * 0.2, p.cy + L.th * 0.08, L.s);
  if (tile.snowman >= 2) drawSnowman(ctx, p.cx, p.cy - L.th * 0.18, L.s);
  return p;
}

function badgeColor(state, action) {
  const affordable = action.cost <= state.players[state.turn].snow;
  return affordable ? shade(COLORS.players[state.turn].top, 0.35) : '#A3C2D6';
}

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
  // Fiyat etiketleri en üstte: komşu alma/saldırı her zaman, diğerleri sadece üzerine gelince
  const badgeAt = (index, action) => {
    const p = centers[index];
    drawBadge(ctx, p.cx, p.cy - L.th * 0.62, L.s, String(action.cost), badgeColor(state, action));
  };
  for (const [index, a] of C.legal) if (a.type === 'claim' || a.type === 'attack') badgeAt(index, a);
  if (C.hoverAction) badgeAt(C.hoverAction.row * N + C.hoverAction.col, C.hoverAction);
  drawEffects(ctx, view, L.s, (i) => [centers[i].cx, centers[i].cy]);
}

function drawEffects(ctx, view, s, centerOf) {
  for (const p of activeParticles(view.now)) drawParticle(ctx, ...centerOf(p.index), s, p);
  for (const f of activeFloaters(view.now)) drawFloater(ctx, ...centerOf(f.index), s, f);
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
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, view.width, view.height);
  const C = buildContext(state, view);
  if (CONFIG.renderMode === 'flat') {
    drawFlat(ctx, state, view, C);
    drawEffects(ctx, view, 1, (i) => flatCenter(view, i));
  } else {
    drawIso(ctx, state, view, C);
  }
}

export function pick(x, y, state, view) {
  return CONFIG.renderMode === 'flat' ? pickFlat(x, y, view) : pickIso(x, y, state, view);
}
