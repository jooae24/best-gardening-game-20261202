// Game state: one plain object the whole game reads and writes. createState
// builds a fresh year, resetState starts a new run, and the day/season helpers
// are the only place that knows what "day 7 of summer" means.
import {
  COLS, ROWS, DAYS_PER_SEASON, TOTAL_DAYS, START_COINS, START_WATER,
  MAX_HEARTS, CROPS, TOOLS, SEASON_GOALS,
} from './config.js';

export function createState(rng) {
  const plots = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      plots.push({
        col: c, row: r, crop: null, stage: 0, growth: 0,
        watered: false, fertilized: false, withered: false, blighted: false,
      });
    }
  }
  return {
    rng,
    screen: 'title',
    day: 1,
    dayClock: 0,
    coins: START_COINS,
    earned: 0,
    water: START_WATER,
    waterCap: 30,
    hearts: MAX_HEARTS,
    score: 0,
    best: 0,
    harvested: 0,
    harvestedThisSeason: 0,
    seasonGoalsDone: 0,
    stormsSurvived: 0,
    pestsShooed: 0,
    plots,
    pests: [],
    tools: TOOLS.map((t) => ({ ...t })),
    selectedTool: 'plant',
    selectedSeed: 0,
    player: { col: 4, row: 2, px: 0, py: 0, facing: 1, walk: 0, moving: false },
    storm: null,
    message: 'Welcome to Sungarden!',
    messageTimer: 0,
    rain: 0,
    over: null,
    playSeconds: 0,
  };
}

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isStormDay(day) {
  return dayInSeason(day) === DAYS_PER_SEASON;
}

export function seasonGoal(state) {
  return SEASON_GOALS[seasonOf(state.day)];
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function canTier(state) {
  const owned = state.tools.filter((t) => t.kind === 'can' && t.owned);
  return owned.reduce((top, t) => Math.max(top, t.tier), 1);
}

export function hasTool(state, id) {
  const tool = state.tools.find((t) => t.id === id);
  return Boolean(tool && tool.owned);
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function plantedCount(state) {
  return state.plots.filter((p) => p.crop && !p.withered).length;
}

export function ripeCount(state) {
  return state.plots.filter((p) => p.crop && p.stage >= 4 && !p.withered).length;
}

export function resetRun(state) {
  const fresh = createState(state.rng);
  fresh.best = state.best;
  fresh.rng = state.rng;
  return fresh;
}
