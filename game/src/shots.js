// Staged shots: ?shot=cover|mid|storm|end builds a rich, deterministic game
// state from the same state the live game uses, then the normal renderer
// paints it. A screenshot is therefore a real render of the game's own code,
// never a mockup — the cover is the late game at its densest, not a title.
import { CROPS, PESTS } from './config.js';
import { cropById, seasonOf } from './state.js';
import { spawnPest, startStorm } from './pests.js';

function fillBeds(state, plan) {
  // plan: one entry per plot row-major: [cropId, stage, watered, fertilized?]
  state.plots.forEach((plot, i) => {
    const entry = plan[i % plan.length];
    if (!entry) return;
    const [cropId, stage, watered, fertilized] = entry;
    plot.crop = cropId;
    plot.stage = stage;
    plot.growth = stage * 2;
    plot.watered = Boolean(watered);
    plot.fertilized = Boolean(fertilized);
  });
}

function ownTools(state, ids) {
  for (const tool of state.tools) {
    if (ids.includes(tool.id)) tool.owned = true;
  }
}

function stageCover(state) {
  // Winter Day 6: the garden at its richest — 50 beds, most crops ripe,
  // score near the goal, nearly every tool owned, four pests closing in.
  state.screen = 'play';
  state.day = 27;
  state.dayClock = 15;
  state.coins = 6740;
  state.earned = 7340;
  state.score = 7625;
  state.water = 42;
  state.waterCap = 60;
  state.harvested = 148;
  state.harvestedThisSeason = 11;
  state.seasonGoalsDone = 3;
  state.stormsSurvived = 3;
  state.pestsShooed = 37;
  ownTools(state, ['can2', 'can3', 'hoe', 'fertilizer', 'scarecrow', 'sprinkler']);
  const winter = ['kale', 'garlic', 'leek'];
  const plan = [];
  for (let i = 0; i < 50; i += 1) {
    const crop = winter[i % 3];
    const stage = i % 7 === 0 ? 3 : i % 5 === 0 ? 2 : 4;
    plan.push([crop, stage, i % 3 !== 0, i % 9 === 0]);
  }
  fillBeds(state, plan);
  spawnPest(state, 'crow', 2, 1);
  spawnPest(state, 'mole', 6, 3);
  spawnPest(state, 'blight', 8, 2);
  spawnPest(state, 'locust', 4, 0);
  state.player.col = 5;
  state.player.row = 2;
  state.player.px = 5;
  state.player.py = 2;
  state.player.watering = 1;
  state.message = 'Winter Day 6 — one more harvest to win the year!';
  state.messageTimer = 9;
  return 'play';
}

function stageMid(state) {
  // Summer Day 4: the garden half-grown, first storm survived, can upgraded.
  state.screen = 'play';
  state.day = 11;
  state.dayClock = 9;
  state.coins = 860;
  state.earned = 1840;
  state.score = 1975;
  state.water = 28;
  state.waterCap = 45;
  state.harvested = 41;
  state.harvestedThisSeason = 9;
  state.seasonGoalsDone = 1;
  state.stormsSurvived = 1;
  state.pestsShooed = 12;
  ownTools(state, ['can2', 'hoe']);
  const plan = [];
  for (let i = 0; i < 50; i += 1) {
    if (i % 4 === 3) {
      plan.push(null);
      continue;
    }
    const crop = ['tomato', 'corn', 'sunflower'][i % 3];
    const stage = i % 6 === 0 ? 4 : i % 3 === 0 ? 2 : 1;
    plan.push([crop, stage, i % 2 === 0, false]);
  }
  fillBeds(state, plan);
  spawnPest(state, 'aphid', 3, 1);
  spawnPest(state, 'locust', 7, 2);
  state.player.col = 3;
  state.player.row = 1;
  state.player.px = 3;
  state.player.py = 1;
  state.message = 'Summer Day 4 — tomatoes are coming ripe!';
  state.messageTimer = 9;
  return 'play';
}

function stageStorm(state) {
  // Autumn Day 7: the Locust Swarm boss at phase 3/3, rain falling, beds at risk.
  state.screen = 'play';
  state.day = 21;
  state.dayClock = 20;
  state.coins = 2310;
  state.earned = 3480;
  state.score = 3710;
  state.water = 18;
  state.waterCap = 45;
  state.harvested = 86;
  state.harvestedThisSeason = 12;
  state.seasonGoalsDone = 2;
  state.stormsSurvived = 2;
  state.pestsShooed = 24;
  state.hearts = 2;
  ownTools(state, ['can2', 'hoe', 'fertilizer']);
  const plan = [];
  for (let i = 0; i < 50; i += 1) {
    const crop = ['pumpkin', 'potato', 'cabbage'][i % 3];
    const stage = i % 5 === 0 ? 4 : i % 3 === 0 ? 3 : 2;
    plan.push([crop, stage, i % 2 === 0, i % 8 === 0]);
  }
  fillBeds(state, plan);
  startStorm(state);
  state.storm.phase = 2;
  state.storm.timer = 1;
  spawnPest(state, 'locust', 1, 0);
  spawnPest(state, 'locust', 4, 0);
  spawnPest(state, 'locust', 7, 1);
  spawnPest(state, 'crow', 2, 2);
  spawnPest(state, 'mole', 8, 3);
  spawnPest(state, 'aphid', 5, 4);
  state.player.col = 4;
  state.player.row = 2;
  state.player.px = 4;
  state.player.py = 2;
  state.message = 'AUTUMN LOCUST SWARM — PHASE 3/3: Cloud! Shoo them all!';
  state.messageTimer = 9;
  return 'play';
}

function stageEnd(state) {
  // The win screen: final numbers after a full year.
  state.screen = 'over';
  state.over = 'won';
  state.day = 28;
  state.coins = 7920;
  state.earned = 7880;
  state.score = 8745;
  state.harvested = 212;
  state.harvestedThisSeason = 12;
  state.pestsShooed = 51;
  state.stormsSurvived = 4;
  state.seasonGoalsDone = 4;
  return 'over';
}

export function stageShot(name, state) {
  if (name === 'cover') return stageCover(state);
  if (name === 'mid') return stageMid(state);
  if (name === 'storm') return stageStorm(state);
  if (name === 'end') return stageEnd(state);
  return stageCover(state);
}

export { CROPS, PESTS, cropById, seasonOf };
