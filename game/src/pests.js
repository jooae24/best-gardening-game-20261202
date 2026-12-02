// Pests: the garden's enemies. Six kinds, each with its own appetite, speed
// and season, plus the three-phase season storm that floods the beds on day 7
// of every season. Pests walk to a plot, chew for a while, and destroy it;
// a click (or a spray) shoos one away before it finishes.
import { PESTS, STORMS, COLS, ROWS } from './config.js';
import { seasonOf, isStormDay, plotAt } from './state.js';
import { clearPlot } from './crops.js';

export function spawnPest(state, kindId, col, row) {
  const kind = PESTS.find((p) => p.id === kindId);
  if (!kind) return null;
  const pest = {
    kind: kind.id, name: kind.name, icon: kind.icon, color: kind.color,
    hp: kind.hp, maxHp: kind.hp, speed: kind.speed,
    x: col, y: row, tx: col, ty: row, chew: 0, target: null, wobble: state.rng.next() * 6.28,
  };
  state.pests.push(pest);
  return pest;
}

/** One pest a day, more in summer and autumn; storms bring their own waves. */
export function spawnDailyPests(state) {
  const season = seasonOf(state.day);
  const pool = PESTS.filter((p) => p.seasons.includes(season));
  const count = 1 + (season >= 1 ? 1 : 0) + (state.day > 14 ? 1 : 0);
  for (let i = 0; i < count; i += 1) {
    const kind = state.rng.pick(pool);
    if (kind.id === 'crow' && state.tools.find((t) => t.id === 'scarecrow')?.owned) continue;
    const edge = state.rng.int(0, 3);
    const col = edge === 0 ? 0 : edge === 1 ? COLS - 1 : state.rng.int(0, COLS - 1);
    const row = edge === 2 ? 0 : edge === 3 ? ROWS - 1 : state.rng.int(0, ROWS - 1);
    spawnPest(state, kind.id, col, row);
  }
}

/** Pick the tastiest plot for this pest: ripe first for eaters, any for moles. */
export function pickTarget(state, pest) {
  const kind = PESTS.find((p) => p.id === pest.kind);
  const plots = state.plots.filter((p) => p.crop && !p.withered);
  if (plots.length === 0) return null;
  const ripe = plots.filter((p) => p.stage >= 4);
  const sprouts = plots.filter((p) => p.stage <= 1);
  let pool = plots;
  if (kind.eats === 'ripe' && ripe.length > 0) pool = ripe;
  else if (kind.eats === 'sprout' && sprouts.length > 0) pool = sprouts;
  const pick = pool[state.rng.int(0, pool.length - 1)];
  return pick;
}

export function updatePests(state, dt) {
  const doomed = [];
  for (const pest of state.pests) {
    if (!pest.target || pest.target.withered || !pest.target.crop) {
      pest.target = pickTarget(state, pest);
      pest.chew = 0;
      if (!pest.target) {
        pest.tx = state.rng.int(0, COLS - 1);
        pest.ty = state.rng.int(0, ROWS - 1);
      } else {
        pest.tx = pest.target.col;
        pest.ty = pest.target.row;
      }
    }
    const dx = pest.tx - pest.x;
    const dy = pest.ty - pest.y;
    const dist = Math.hypot(dx, dy);
    const step = (pest.speed / 60) * dt * 60 * 0.016;
    if (dist > 0.15) {
      pest.x += (dx / dist) * Math.min(step, dist);
      pest.y += (dy / dist) * Math.min(step, dist);
    } else if (pest.target) {
      pest.chew += dt;
      const chewTime = pest.kind === 'blight' ? 6 : pest.kind === 'mole' ? 5 : 4;
      if (pest.chew >= chewTime) {
        destroyPlot(state, pest.target, pest);
        pest.target = null;
        pest.chew = 0;
      }
    }
    pest.wobble += dt * 3;
  }
  for (const pest of state.pests) {
    if (pest.hp <= 0) doomed.push(pest);
  }
  state.pests = state.pests.filter((p) => p.hp > 0);
  return doomed.length;
}

function destroyPlot(state, plot, pest) {
  const wasRipe = plot.stage >= 4;
  if (pest.kind === 'blight') {
    plot.blighted = true;
    for (const n of neighbours(state, plot)) {
      if (n.crop && !n.withered) n.blighted = true;
    }
    state.message = 'Blight spreads to neighbouring beds!';
  } else {
    clearPlot(plot);
    plot.withered = true;
    state.message = `${pest.name} destroyed a crop!`;
  }
  if (wasRipe && pest.kind !== 'blight') {
    state.hearts -= 1;
    state.message = `${pest.name} ate a RIPE crop! -1 heart!`;
  }
  state.messageTimer = 3;
}

function neighbours(state, plot) {
  const out = [];
  for (const [dc, dr] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const n = plotAt(state, plot.col + dc, plot.row + dr);
    if (n) out.push(n);
  }
  return out;
}

/** A click on a pest: one spray of damage; a shooed pest is gone for good. */
export function hitPest(state, pest) {
  pest.hp -= 1;
  if (pest.hp <= 0) {
    state.pestsShooed += 1;
    state.score += 10;
    state.message = `${pest.name} shooed away! +10`;
    state.messageTimer = 2;
    return true;
  }
  return false;
}

export function startStorm(state) {
  const storm = STORMS[seasonOf(state.day)];
  state.storm = { name: storm.name, phases: storm.phases, phase: 0, timer: 0, wave: 0 };
  state.rain = 1;
  state.message = `${storm.name} — PHASE 1/3: ${storm.phases[0]}!`;
  state.messageTimer = 4;
}

export function updateStorm(state, dt) {
  if (!state.storm) return;
  const storm = state.storm;
  storm.timer += dt;
  // A phase every 2 seconds: the storm reaches phase 3/3 inside one storm day.
  if (storm.timer > 2 && storm.phase < 2) {
    storm.phase += 1;
    storm.timer = 0;
    storm.wave += 1;
    state.message = `${storm.name} — PHASE ${storm.phase + 1}/3: ${storm.phases[storm.phase]}!`;
    state.messageTimer = 4;
    spawnStormWave(state, storm.phase);
  }
}

function spawnStormWave(state, phase) {
  const season = seasonOf(state.day);
  const pool = PESTS.filter((p) => p.seasons.includes(season));
  const count = 2 + phase * 2;
  for (let i = 0; i < count; i += 1) {
    const kind = state.rng.pick(pool);
    spawnPest(state, kind.id, state.rng.int(0, COLS - 1), 0);
  }
}

export function endStorm(state) {
  if (!state.storm) return;
  state.storm = null;
  state.rain = 0;
  state.stormsSurvived += 1;
  state.score += 150;
  state.message = 'Storm weathered! +150 — a new season begins.';
  state.messageTimer = 4;
}

export function isStormActive(state) {
  return Boolean(state.storm);
}
