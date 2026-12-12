// Düz kare çizim (ilk sürüm görünümü). config.renderMode = 'flat' ile açılır.
import { CONFIG } from './config.js';
import { drawBadge, shade } from './sprites.js';
import { isFrozen } from './rules.js';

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
  return [L.x0 + ((index % N) + 0.5) * L.cell, L.y0 + (Math.floor(index / N) + 0.5) * L.cell];
}

export function drawFlat(ctx, state, view, C) {
  const L = flatLayout(view.width, view.height);
  const accent = shade(COLORS.players[state.turn].top, 0.4);
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const index = row * N + col;
      const tile = state.board[index];
      const pal = tile.owner === -1 ? COLORS.neutral : COLORS.players[tile.owner];
      const x = L.x0 + col * L.cell + FLAT.gap / 2;
      const y = L.y0 + row * L.cell + FLAT.gap / 2;
      const s = L.cell - FLAT.gap;
      const isHover = !!view.hover && view.hover.row === row && view.hover.col === col;
      ctx.fillStyle = pal.top;
      ctx.fillRect(x, y, s, s);
      if (isFrozen(state, index)) {
        ctx.globalAlpha = COLORS.frozenAlpha;
        ctx.fillStyle = COLORS.background;
        ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = 1;
      }
      if (tile.shield) {
        ctx.strokeStyle = COLORS.shield;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76);
      }
      if (C.legal.has(index)) {
        ctx.globalAlpha = isHover ? COLORS.hoverAlpha : COLORS.legalAlpha;
        ctx.fillStyle = COLORS.players[state.turn].top;
        ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = pal.text;
      ctx.font = `bold ${Math.round(L.cell * 0.35)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tile.value), x + s / 2, y + s / 2);
      const action = C.legal.get(index) || (isHover ? C.hoverAction : null);
      if (action && action.type !== 'start') drawBadge(ctx, x + s / 2, y + s * 0.16, L.cell / 70, action.type === 'roll' ? `+${action.amount}` : String(action.cost), accent);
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
