// Fare ve dokunmatik girdiyi kare koordinatına çevirir.
import { pick } from './render.js';

// getContext: () => ({ state, view }); handlers: onHover(tile|null), onSelect(tile, isTouch)
export function setupInput(canvas, getContext, handlers) {
  let lastPointer = 'mouse';
  const toTile = (e) => {
    const rect = canvas.getBoundingClientRect();
    const { state, view } = getContext();
    if (!state) return null;
    return pick(e.clientX - rect.left, e.clientY - rect.top, state, view);
  };
  canvas.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType || 'mouse'; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') handlers.onHover(toTile(e));
  });
  canvas.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') handlers.onHover(null);
  });
  canvas.addEventListener('click', (e) => {
    const tile = toTile(e);
    if (tile) handlers.onSelect(tile, lastPointer === 'touch' || lastPointer === 'pen');
  });
}
