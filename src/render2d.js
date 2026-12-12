// Düz kare çizim (ilk sürüm görünümü). config.renderMode = 'flat' ile açılır.
import { CONFIG } from './config.js';

const N = CONFIG.boardSize;
const COLORS = CONFIG.colors;
const FLAT = CONFIG.flat;

function flatLayout(width, height) {
  const size = Math.max(1, Math.min(width, height) - 2 * FLAT.margin);
  const cell = size / N;
  return { cell, x0: (width - size) / 2, y0: (height - size) / 2 };
}

export function drawFlat(ctx, state, view, legal) {
  const L = flatLayout(view.width, view.height);
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const tile = state.board[row * N + col];
      const pal = tile.owner === -1 ? COLORS.neutral : COLORS.players[tile.owner];
      const x = L.x0 + col * L.cell + FLAT.gap / 2;
      const y = L.y0 + row * L.cell + FLAT.gap / 2;
      const s = L.cell - FLAT.gap;
      ctx.fillStyle = pal.top;
      ctx.fillRect(x, y, s, s);
      if (legal.has(row * N + col)) {
        const isHover = view.hover && view.hover.row === row && view.hover.col === col;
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
