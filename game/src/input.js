// Lantern Street Tycoon — keyboard and pointer input. Clicks are matched against the
// rectangles the renderer registered this frame (topmost first); keys are queued as
// plain actions. This module never decides what a click means — main.js does.

import { FIELD } from './config.js';

export const ACTION_CLICK = 'click';
export const ACTION_KEY = 'key';

/** Convert a pointer event's client coordinates into the 1280x720 logical field. */
function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

export function createInput(canvas, ui) {
  const queue = [];

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const point = toLogical(canvas, event.clientX, event.clientY);
    // Buttons registered later draw on top, so search from the end.
    for (let i = ui.buttons.length - 1; i >= 0; i -= 1) {
      const b = ui.buttons[i];
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) {
        queue.push({ type: ACTION_CLICK, id: b.id });
        return;
      }
    }
    queue.push({ type: ACTION_CLICK, id: null, x: point.x, y: point.y });
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key.startsWith('arrow')) event.preventDefault();
    queue.push({ type: ACTION_KEY, key });
  });

  /** Drain the actions queued since the last call, in order. */
  function drain() {
    return queue.splice(0, queue.length);
  }

  return { drain };
}
