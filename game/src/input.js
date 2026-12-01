// Glimmergrove — pointer and keyboard input on the garden canvas.
// Converts screen coordinates to canvas coordinates, then to cells.

import { CANVAS_H, CANVAS_W, getLayout, pointToCell } from './render.js';

/** Canvas (CSS) point -> logical canvas point, accounting for CSS scaling. */
export function screenToWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

export function worldToCell(px, py) {
  return pointToCell(getLayout(), px, py);
}

export function bindInput(canvas, handlers) {
  const layout = getLayout();
  let wateringGesture = false;
  let lastWateredCell = null;

  function toCell(event) {
    const p = screenToWorld(canvas, event.clientX, event.clientY);
    return { point: p, cellId: pointToCell(layout, p.x, p.y) };
  }

  canvas.addEventListener('pointermove', (event) => {
    const { point, cellId } = toCell(event);
    handlers.onPointerMove?.(point, cellId);
    // Holding the pointer while watering fills each newly entered bed once.
    if (wateringGesture && cellId != null && cellId !== lastWateredCell) {
      lastWateredCell = cellId;
      handlers.onWaterDrag?.(cellId);
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return; // Secondary buttons never garden.
    event.preventDefault();
    canvas.focus();
    const { point, cellId } = toCell(event);
    handlers.onPointerDown?.(point, cellId);
    if (cellId != null) {
      wateringGesture = true;
      lastWateredCell = cellId;
    }
  });

  canvas.addEventListener('pointerup', () => {
    wateringGesture = false;
    lastWateredCell = null;
    handlers.onPointerUp?.();
  });

  canvas.addEventListener('pointerleave', () => {
    wateringGesture = false;
    lastWateredCell = null;
    handlers.onPointerMove?.(null, null);
  });

  canvas.addEventListener('keydown', (event) => {
    const handled = handlers.onKey?.(event);
    if (handled) event.preventDefault();
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}
