// Fare ve dokunmatik girdiyi kare koordinatına çevirir.
import { pick } from './render.js';

// getContext: () => ({ state, view }); handlers: onHover(tile|null), onSelect(tile)
export function setupInput(canvas, getContext, handlers) {
  const toTile = (e) => {
    const rect = canvas.getBoundingClientRect();
    const { state, view } = getContext();
    if (!state) return null;
    return pick(e.clientX - rect.left, e.clientY - rect.top, state, view);
  };
  canvas.addEventListener('pointermove', (e) => handlers.onHover(toTile(e)));
  canvas.addEventListener('pointerleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (e) => {
    const tile = toTile(e);
    if (tile) handlers.onSelect(tile);
  });
}
