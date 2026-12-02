// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and over (win or lose).
//
// ?seed=N fixes the garden's randomness. ?shot=cover|mid|storm|end stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot. ?demo=win|lose plays itself with the
// autopilot (and &daylen=N shortens the day) for the playtest.
import {
  BEST_KEY, STEP, DAY_LENGTH_S, TOTAL_DAYS, COIN_GOAL, DAYS_PER_SEASON,
  SCORE_PER_SEASON_GOAL, SCORE_PER_STORM_SURVIVED,
} from './config.js';
import { createRandom } from './random.js';
import { createState, seasonOf, dayInSeason, isStormDay, seasonGoal, plotAt, hasTool } from './state.js';
import { plantSeed, waterSplash, harvestPlot, fertilizePlot, clearPlot, growAtDawn, selectedCrop, reachedGoal } from './crops.js';
import { spawnDailyPests, updatePests, startStorm, updateStorm, endStorm, hitPest } from './pests.js';
import { createInput, resolveClick, ACTION_CONFIRM, ACTION_PAUSE, ACTION_USE } from './input.js';
import { drawGarden } from './render-garden.js';
import { drawTopBar, drawSidePanel, drawBottomBar, drawTitle, drawPaused, drawOver } from './render-hud.js';
import { stageShot } from './shots.js';
import { autopilot, idleAutopilot } from './demo.js';

const MAX_FRAME = 0.25;
const MOVE_COOLDOWN = 0.14;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo');
const dayLenParam = Number.parseFloat(params.get('daylen') ?? '');
const DAY_LEN = Number.isFinite(dayLenParam) && dayLenParam > 0 ? dayLenParam : DAY_LENGTH_S;
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const state = createState(createRandom(seed));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

function setMessage(text, seconds = 3) {
  state.message = text;
  state.messageTimer = seconds;
}

/** The one tool-use entry point: mouse clicks, Space and the autopilot agree here. */
function applyTool(tool, plot) {
  if (!plot) return;
  if (tool === 'plant') setMessage(plantSeed(state, plot, selectedCrop(state)));
  else if (tool === 'water') {
    const n = waterSplash(state, plot);
    setMessage(n > 0 ? `Watered ${n} bed${n > 1 ? 's' : ''}.` : 'Nothing to water there.');
    state.player.watering = 0.4;
  } else if (tool === 'harvest') setMessage(harvestPlot(state, plot));
  else if (tool === 'fertilize') setMessage(fertilizePlot(state, plot));
  else if (tool === 'clear') {
    if (!plot.withered) {
      setMessage('That bed is fine — clear only withered beds.');
      return;
    }
    const cost = hasTool(state, 'hoe') ? 0 : 2;
    if (state.coins < cost) {
      setMessage('Need 2 coins to clear (free with the Sturdy Hoe).');
      return;
    }
    state.coins -= cost;
    clearPlot(plot);
    setMessage('Bed cleared — ready to plant.');
  } else if (tool === 'spray') {
    const pest = state.pests.find((p) => Math.round(p.x) === plot.col && Math.round(p.y) === plot.row);
    if (pest) hitPest(state, pest);
    else setMessage('No pest on that bed.');
  }
}

function refillWater() {
  state.water = state.waterCap;
  setMessage('Tank refilled at the pond!');
}

function buyTool(tool) {
  if (!tool || tool.owned) return;
  if (state.coins < tool.cost) {
    setMessage(`Need ${tool.cost} coins for ${tool.name}.`);
    return;
  }
  state.coins -= tool.cost;
  tool.owned = true;
  if (tool.kind === 'can') {
    state.waterCap = tool.capacity;
    state.water = Math.min(state.waterCap, state.water + 15);
  }
  setMessage(`Bought ${tool.name}!`);
}

function endYear() {
  if (reachedGoal(state)) endGame('won');
  else endGame('lost');
}

function endGame(result) {
  state.screen = 'over';
  state.over = result;
  state.storm = null;
  state.rain = 0;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  announce(result === 'won'
    ? `You won! Final score ${state.score}.`
    : `Game over. Final score ${state.score}.`);
}

function rolloverDay() {
  // Season goal settles at the season's end, before the counter resets.
  if (dayInSeason(state.day) === DAYS_PER_SEASON) {
    const goal = seasonGoal(state);
    if (state.harvestedThisSeason >= goal.need) {
      state.coins += goal.bonus;
      state.earned += goal.bonus;
      state.score += SCORE_PER_SEASON_GOAL;
      state.seasonGoalsDone += 1;
      setMessage(`Season goal met! +${goal.bonus} coins.`, 4);
    }
    state.harvestedThisSeason = 0;
  }
  if (state.storm) endStorm(state);
  growAtDawn(state);
  // The sprinkler waters four random beds every dawn.
  if (hasTool(state, 'sprinkler')) {
    const planted = state.plots.filter((p) => p.crop && !p.withered && !p.watered);
    for (let i = 0; i < 4 && planted.length > 0; i += 1) {
      const pick = planted.splice(state.rng.int(0, planted.length - 1), 1)[0];
      pick.watered = true;
    }
  }
  state.day += 1;
  state.dayClock = 0;
  state.water = Math.min(state.waterCap, state.water + 10);
  if (state.day > TOTAL_DAYS) {
    endYear();
    return;
  }
  spawnDailyPests(state);
  if (state.day % DAYS_PER_SEASON === 0) setMessage(`Day ${state.day} — storm day! Guard the beds.`, 4);
  else setMessage(`Day ${state.day} — a new dawn in the garden.`, 3);
}

function step(dt) {
  if (state.screen !== 'play') return;
  state.playSeconds += dt;
  state.dayClock += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.player.watering > 0) state.player.watering -= dt;
  // Storm starts three quarters through day 7 of a season, phases 1-3.
  if (isStormDay(state.day) && !state.storm && state.dayClock > DAY_LEN * 0.75) {
    startStorm(state);
  }
  if (state.storm) updateStorm(state, dt);
  updatePests(state, dt);
  if (state.hearts <= 0) {
    endGame('lost');
    return;
  }
  if (reachedGoal(state)) {
    endGame('won');
    return;
  }
  if (state.dayClock >= DAY_LEN) rolloverDay();
}

function movePlayer(dt, input) {
  const [dx, dy] = input.moveDirection();
  state.player.moveTimer = (state.player.moveTimer ?? 0) - dt;
  if ((dx !== 0 || dy !== 0) && state.player.moveTimer <= 0) {
    const nc = Math.max(0, Math.min(9, state.player.col + dx));
    const nr = Math.max(0, Math.min(4, state.player.row + dy));
    if (nc !== state.player.col || nr !== state.player.row) {
      state.player.col = nc;
      state.player.row = nr;
      if (dx !== 0) state.player.facing = dx;
      state.player.moveTimer = MOVE_COOLDOWN;
    }
  }
  // Smooth glide toward the grid cell the gardener stands on.
  const speed = 10;
  state.player.px += (state.player.col - state.player.px) * Math.min(1, speed * dt);
  state.player.py += (state.player.row - state.player.py) * Math.min(1, speed * dt);
  state.player.moving = Math.abs(state.player.col - state.player.px) > 0.02
    || Math.abs(state.player.row - state.player.py) > 0.02;
}

function draw(time) {
  const W = 1280;
  const H = 720;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'over') {
    drawGarden(ctx, state, time);
    drawTopBar(ctx, state);
    drawSidePanel(ctx, state, time);
    drawBottomBar(ctx, state);
    drawOver(ctx, state);
    return;
  }
  drawGarden(ctx, state, time);
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state, time);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  else if (state.screen === 'paused') drawPaused(ctx, state);
}

function runShot(name) {
  const screen = stageShot(name, state);
  state.screen = screen;
  let painted = 0;
  function paint() {
    draw(performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => {
    if (state.screen === 'title' || state.screen === 'over') {
      startGame();
      return;
    }
    if (state.screen !== 'play') return;
    const hit = resolveClick(state, x, y);
    if (hit.kind === 'plot') applyTool(state.selectedTool, plotAt(state, hit.col, hit.row));
    else if (hit.kind === 'pest') hitPest(state, hit.pest);
    else if (hit.kind === 'pond') refillWater();
    else if (hit.kind === 'seed') state.selectedSeed = hit.index;
    else if (hit.kind === 'shop') buyTool(state.tools[hit.index]);
  });
  let best = readBest();
  state.best = best;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    const fresh = createState(state.rng);
    fresh.best = state.best;
    Object.assign(state, fresh);
    state.screen = 'play';
    announce(`Playing. Earn ${COIN_GOAL} coins by Winter Day 7.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (state.screen === 'title' || state.screen === 'over')) startGame();
    else if (actions & ACTION_PAUSE && state.screen === 'play') {
      state.screen = 'paused';
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && state.screen === 'paused') {
      state.screen = 'play';
      announce('Playing.');
    }
    if (state.screen !== 'play') return;
    const keys = input.keys;
    const tools = ['plant', 'water', 'harvest', 'fertilize', 'clear', 'spray'];
    for (let i = 0; i < 6; i += 1) {
      if (keys.has(String(i + 1))) state.selectedTool = tools[i];
    }
    if (keys.has('q')) {
      state.selectedSeed = (state.selectedSeed + 2) % 3;
      keys.delete('q');
    }
    if (keys.has('e')) {
      state.selectedSeed = (state.selectedSeed + 1) % 3;
      keys.delete('e');
    }
    if (keys.has('r')) {
      refillWater();
      keys.delete('r');
    }
    if (actions & ACTION_USE) {
      applyTool(state.selectedTool, plotAt(state, state.player.col, state.player.row));
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (state.screen === 'play') {
      movePlayer(accumulator, input);
      if (demo === 'win') autopilot(state, { clearPlot: (p) => applyTool('clear', p), refillWater, buyTool });
      else if (demo === 'lose') idleAutopilot(state);
      while (accumulator >= STEP && state.screen === 'play') {
        step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    draw(now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === 'play') {
      state.screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Sungarden. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

// The playtest reads the live state through this handle, never through the DOM.
window.__sungarden = {
  state,
  get snapshot() {
    return {
      screen: state.screen,
      over: state.over,
      day: state.day,
      season: seasonOf(state.day),
      coins: state.coins,
      earned: state.earned,
      score: state.score,
      best: state.best,
      hearts: state.hearts,
      water: state.water,
      harvested: state.harvested,
      pests: state.pests.length,
      pestsShooed: state.pestsShooed,
      planted: state.plots.filter((p) => p.crop).length,
      ripe: state.plots.filter((p) => p.crop && p.stage >= 4).length,
      storm: state.storm ? `${state.storm.name} PHASE ${state.storm.phase + 1}/3` : null,
      playSeconds: Math.round(state.playSeconds),
    };
  },
};

if (shot) runShot(shot);
else runGame();
