// Layout: every pixel rectangle the game draws and clicks, in one place, so
// the renderer and the input handler can never disagree about where a bed,
// the pond, the shop or a panel button sits. The view is a fixed 1280x720
// canvas scaled to fit the window.
import { VIEW_W, VIEW_H, COLS, ROWS } from './config.js';

export const TOP_H = 64;
export const BOTTOM_H = 72;
export const PANEL_X = 896;
export const PANEL_W = VIEW_W - PANEL_X - 16;
export const POND_ROW_H = 48;
export const GARDEN = { x: 16, y: TOP_H + 12, w: PANEL_X - 32, h: VIEW_H - TOP_H - BOTTOM_H - 24 - POND_ROW_H };
export const PLOT_GAP = 6;

export function plotRect(col, row) {
  const w = (GARDEN.w - PLOT_GAP * (COLS - 1)) / COLS;
  const h = (GARDEN.h - PLOT_GAP * (ROWS - 1)) / ROWS;
  return {
    x: GARDEN.x + col * (w + PLOT_GAP),
    y: GARDEN.y + row * (h + PLOT_GAP),
    w, h,
  };
}

export function plotAtPixel(x, y) {
  const w = (GARDEN.w - PLOT_GAP * (COLS - 1)) / COLS;
  const h = (GARDEN.h - PLOT_GAP * (ROWS - 1)) / ROWS;
  const col = Math.floor((x - GARDEN.x) / (w + PLOT_GAP));
  const row = Math.floor((y - GARDEN.y) / (h + PLOT_GAP));
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  const r = plotRect(col, row);
  if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) return null;
  return { col, row };
}

/** The pond sits in its own row under the garden: click it to refill the can. */
export const POND = { x: 16, y: TOP_H + 12 + (VIEW_H - TOP_H - BOTTOM_H - 24 - POND_ROW_H) + 8, w: 320, h: 40 };
/** Day-progress bar beside the pond: how far through the current day. */
export const DAYBAR = { x: 352, y: POND.y, w: PANEL_X - 32 - 336, h: 40 };

/** Shop rows live in the right panel; each row is one buyable tool. */
export function shopRowRect(index) {
  return { x: PANEL_X + 8, y: 448 + index * 24, w: PANEL_W - 16, h: 22 };
}

/** Seed chips in the bottom bar: one per in-season crop. */
export function seedChipRect(index) {
  return { x: 180 + index * 118, y: VIEW_H - BOTTOM_H + 16, w: 112, h: 34 };
}

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function toView(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * VIEW_W,
    y: ((clientY - r.top) / r.height) * VIEW_H,
  };
}
