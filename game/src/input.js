// Input: keyboard and mouse, nothing else. WASD/arrows walk the gardener one
// bed at a time, number keys pick a tool, Q/E cycle the seed, Space uses the
// tool on the bed the gardener stands on, and a mouse click does the same on
// the bed, pest, pond, seed chip or shop row it lands on.
import { COLS, ROWS } from './config.js';
import { plotAtPixel, seedChipRect, shopRowRect, inside, toView, POND, plotRect } from './layout.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_USE = 4;

export function createInput(canvas, onClick) {
  const keys = new Set();
  const actions = { bits: 0 };
  let mouse = { x: 0, y: 0, down: false };

  function keyName(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'Enter') actions.bits |= ACTION_CONFIRM;
    if (k === 'p' || k === 'Escape') actions.bits |= ACTION_PAUSE;
    if (k === ' ') actions.bits |= ACTION_USE;
  });
  window.addEventListener('keyup', (e) => keys.delete(keyName(e)));
  canvas.addEventListener('mousemove', (e) => {
    const p = toView(canvas, e.clientX, e.clientY);
    mouse = { x: p.x, y: p.y, down: mouse.down };
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toView(canvas, e.clientX, e.clientY);
    mouse = { x: p.x, y: p.y, down: true };
    onClick(p.x, p.y);
  });
  window.addEventListener('mouseup', () => {
    mouse = { x: mouse.x, y: mouse.y, down: false };
  });

  return {
    keys,
    mouse,
    takeActions() {
      const bits = actions.bits;
      actions.bits = 0;
      return bits;
    },
    /** One grid step per key press, held keys repeat through the move cooldown. */
    moveDirection() {
      if (keys.has('a') || keys.has('ArrowLeft')) return [-1, 0];
      if (keys.has('d') || keys.has('ArrowRight')) return [1, 0];
      if (keys.has('w') || keys.has('ArrowUp')) return [0, -1];
      if (keys.has('s') || keys.has('ArrowDown')) return [0, 1];
      return [0, 0];
    },
  };
}

/** Resolve a click into a game command: plot, pest, pond, seed chip or shop row. */
export function resolveClick(state, x, y) {
  const plot = plotAtPixel(x, y);
  if (plot) return { kind: 'plot', ...plot };
  if (inside(POND, x, y)) return { kind: 'pond' };
  for (let i = 0; i < 3; i += 1) {
    if (inside(seedChipRect(i), x, y)) return { kind: 'seed', index: i };
  }
  for (let i = 0; i < state.tools.length; i += 1) {
    if (inside(shopRowRect(i), x, y)) return { kind: 'shop', index: i };
  }
  // A pest is hit when the click lands near its garden position: pests walk
  // between beds, so test a generous box around their floating position.
  for (const pest of state.pests) {
    const r = plotRect(Math.round(pest.x), Math.round(pest.y));
    const hit = { x: r.x - 10, y: r.y - 10, w: r.w + 20, h: r.h + 20 };
    if (inside(hit, x, y)) return { kind: 'pest', pest };
  }
  return { kind: 'none' };
}

export { COLS, ROWS };
