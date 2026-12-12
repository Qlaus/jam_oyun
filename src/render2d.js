// Düz kare çizim (ilk sürüm görünümü). config.renderMode = 'flat' ile açılır.
import { CONFIG } from './config.js';
import { homeOwnerOf } from './board.js';
import { drawSnowman, drawFlag, drawBadge } from './sprites.js';

const N = CONFIG.boardSize;
const COLORS = CONFIG.colors;
const FLAT = CONFIG.flat;

function flatLayout(width, height) {
  const size = Math.max(1, Math.min(width, height) - 2 * FLAT.margin);
  const cell = size / N;
  return { cell, x0: (width - size) / 2, y0: (height - size) / 2 };
}

export function flatCenter(view, index) {
  const L = flatLayout(view.width, view.height);
  return [L.x0 + (index % N + 0.5) * L.cell, L.y0 + (Math.floor(index / N) + 0.5) * L.cell];
}

export function drawFlat(ctx, state, view, C) {
  const L = flatLayout(view.width, view.height);
  const s = L.cell / 70;
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const index = row * N + col;
      const tile = state.board[index];
      const pal = tile.owner === -1 ? COLORS.neutral : COLORS.players[tile.owner];
      const x = L.x0 + col * L.cell + FLAT.gap / 2;
      const y = L.y0 + row * L.cell + FLAT.gap / 2;
      const size = L.cell - FLAT.gap;
      ctx.fillStyle = pal.top;
      ctx.fillRect(x, y, size, size);
      if (tile.owner !== -1 && !C.supplied[tile.owner].has(index)) {
        ctx.globalAlpha = COLORS.cutOffAlpha;
        ctx.fillStyle = COLORS.background;
        ctx.fillRect(x, y, size, size);
        ctx.globalAlpha = 1;
      }
      const a = C.legal.get(index);
      const isHover = view.hover && view.hover.row === row && view.hover.col === col;
      let alpha = 0;
      if (C.preview.has(index) || (a && a.type !== 'build' && isHover)) alpha = COLORS.hoverAlpha;
      else if (a && a.type !== 'build') alpha = a.type === 'roll' ? COLORS.rollAlpha : COLORS.legalAlpha;
      if (alpha > 0) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = COLORS.players[state.turn].top;
        ctx.fillRect(x, y, size, size);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = pal.text;
      ctx.font = `bold ${Math.round(L.cell * 0.32)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tile.value), x + size / 2, y + size / 2);
      const home = homeOwnerOf(index);
      if (home !== -1) drawFlag(ctx, x + size * 0.2, y + size * 0.85, s, COLORS.players[home].top);
      if (tile.snowman >= 1) drawSnowman(ctx, x + size * 0.78, y + size * 0.9, s);
      if (tile.snowman >= 2) drawSnowman(ctx, x + size * 0.58, y + size * 0.9, s);
      const show = a && (a.type === 'claim' || a.type === 'attack');
      const hovered = C.hoverAction && C.hoverAction.row === row && C.hoverAction.col === col;
      if (show || hovered) {
        const action = hovered ? C.hoverAction : a;
        drawBadge(ctx, x + size / 2, y + size * 0.18, s * 1.2, String(action.cost), '#EAF4FB');
      }
    }
  }
}

export function pickFlat(x, y, view) {
  const L = flatLayout(view.width, view.height);
  const col = Math.floor((x - L.x0) / L.cell);
  const row = Math.floor((y - L.y0) / L.cell);
  if (row < 0 || col < 0 || row >= N || col >= N) return null;
  return { row, col };
}
